import { NARRATION_LINES } from '../data/narration-lines.js';
import { narrationAudioFor } from '../data/audio-manifest.js';
import { findCue, poolFor } from '../data/narration-landmarks.js';

const AMBIENT_FLOOR = 2.5;
const SUBTITLE_SECONDS_MIN = 2;
const SUBTITLE_SECONDS_MAX = 5.2;
const SUBTITLE_WORDS_PER_SECOND = 2.5;
const SUBTITLE_LEAD_IN = 1.2;
const QUEUE_GAP_SECONDS = 4;
const QUEUE_EXPIRY_SECONDS = 12;
const AUDIO_START_WATCHDOG_SECONDS = 4;
const AUDIO_END_WATCHDOG_MARGIN_SECONDS = 1.25;
const MAX_DISPOSABLE_QUEUE_ITEMS = 8;

// Scripted dialogue is intentionally conversational. The old 0.8 second gap
// added several seconds of dead air to every multi-line cinematic.
export const SCRIPT_GAP_SECONDS = 0.35;

export function readingSeconds(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  const estimate = SUBTITLE_LEAD_IN + (words / SUBTITLE_WORDS_PER_SECOND);
  return Math.min(SUBTITLE_SECONDS_MAX, Math.max(SUBTITLE_SECONDS_MIN, estimate));
}

export class NarrationDirector {
  constructor({ onLine, onPreload = null, indexes = null }) {
    this.onLine = onLine;
    this.onPreload = onPreload;
    // Unit/source probes do not wire the browser audio lifecycle. In that
    // environment recorded cues retain deterministic duration-based timing.
    this.audioLifecycle = Boolean(onPreload);
    this.seen = new Set();
    this.lastLineAt = -99;
    this.lastGroupAt = new Map();
    this.indexes = new Map(Object.entries(indexes ?? {}).filter(([, value]) => Number.isFinite(Number(value))));
    this.queue = [];
    this.speaking = null;
    this.clock = 0;
    this.context = null;
  }

  variantSnapshot() { return Object.fromEntries(this.indexes); }

  selectCue(group, once) {
    const cues = poolFor(group);
    if (!cues.length) return null;
    const index = this.indexes.get(group) ?? 0;
    const cue = cues[index % cues.length];
    const onceKey = cue.once || once ? cue.id : null;
    if (onceKey && this.seen.has(onceKey)) return null;
    return { cue, index, onceKey, commitCursor: true };
  }

  sequenceSelections(group, once) {
    return (NARRATION_LINES[group] ?? []).flatMap((cue, index) => {
      const onceKey = cue.once || once ? cue.id : null;
      if (onceKey && this.seen.has(onceKey)) return [];
      return [{ cue, index, onceKey, commitCursor: false }];
    });
  }

  emit(selection, group, now, metadata = {}) {
    const { cue, index, onceKey, commitCursor = true } = selection;
    if (commitCursor) this.indexes.set(group, index + 1);
    if (onceKey) this.seen.add(onceKey);
    this.lastGroupAt.set(group, now);
    this.lastLineAt = now;
    const audio = narrationAudioFor(cue.id);
    const seconds = audio?.seconds ?? readingSeconds(cue.text);
    const common = {
      cue,
      group,
      context: metadata.context ?? null,
      scope: metadata.scope ?? null,
      kind: metadata.kind ?? 'line',
      critical: Boolean(metadata.critical),
    };
    this.speaking = audio && this.audioLifecycle
      ? {
        ...common,
        phase: 'awaiting-audio',
        endsAt: Infinity,
        fallbackAt: now + Math.max(AUDIO_START_WATCHDOG_SECONDS, seconds + 1),
      }
      : {
        ...common,
        phase: audio ? 'timed-recording' : 'subtitle',
        endsAt: now + seconds,
        fallbackAt: now + seconds,
      };
    this.onLine({ id: cue.id, text: cue.text, group, audio, seconds, priority: cue.priority });
    return true;
  }

  settleWatchdog(now) {
    if (!this.speaking || !['awaiting-audio', 'playing'].includes(this.speaking.phase)
      || now < this.speaking.fallbackAt) return;
    // Never deadlock the queue because a browser suspended an audio event or a
    // recording failed to decode. This is recovery only; normal advancement is
    // driven by the real audio end event.
    this.speaking.phase = 'watchdog-ended';
    this.speaking.endsAt = now;
  }

  isSpeaking(now) {
    this.settleWatchdog(now);
    return Boolean(this.speaking) && now < this.speaking.endsAt;
  }

  audioStarted(cueId, seconds, now = this.clock) {
    if (this.speaking?.cue?.id !== cueId) return false;
    const duration = Math.max(0.05, Number(seconds) || narrationAudioFor(cueId)?.seconds || 0.05);
    this.speaking.phase = 'playing';
    this.speaking.endsAt = Infinity;
    this.speaking.fallbackAt = now + duration + AUDIO_END_WATCHDOG_MARGIN_SECONDS;
    return true;
  }

  audioEnded(cueId, now = this.clock) {
    if (this.speaking?.cue?.id !== cueId) return false;
    this.speaking.phase = 'ended';
    this.speaking.endsAt = now;
    this.speaking.fallbackAt = now;
    return true;
  }

  audioFailed(cueId, now = this.clock) {
    if (this.speaking?.cue?.id !== cueId) return false;
    // Keep a readable subtitle fallback, but do not reserve the recording's old
    // guessed timeline after the audio path has explicitly failed.
    const seconds = readingSeconds(this.speaking.cue.text);
    this.speaking.phase = 'subtitle-fallback';
    this.speaking.endsAt = now + seconds;
    this.speaking.fallbackAt = this.speaking.endsAt;
    return true;
  }

  makeQueueEntry(group, options = {}, selection = null) {
    const keep = Boolean(options.keep);
    return {
      group,
      selection,
      once: Boolean(options.once),
      keep,
      critical: Boolean(options.critical),
      context: options.context ?? null,
      scope: options.scope ?? null,
      kind: options.kind ?? 'line',
      replaceKey: options.replaceKey ?? null,
      gap: options.gap,
      expiresIn: keep ? Infinity : Math.max(0, Number(options.expiresIn ?? QUEUE_EXPIRY_SECONDS)),
      queuedAt: Number.isFinite(Number(options.queuedAt)) ? Number(options.queuedAt) : this.clock,
    };
  }

  addQueueEntry(entry, { front = false } = {}) {
    if (entry.replaceKey) this.queue = this.queue.filter((item) => item.replaceKey !== entry.replaceKey);
    if (front) this.queue.unshift(entry);
    else this.queue.push(entry);

    // A cinematic may intentionally carry more than eight critical lines. The
    // bounded part is the disposable/reactive queue that caused Stage 1 to turn
    // into a delayed monologue. Oldest noncritical entries are discarded first.
    while (this.queue.filter((item) => !item.critical && !item.keep).length > MAX_DISPOSABLE_QUEUE_ITEMS) {
      const index = front
        ? this.queue.map((item) => !item.critical && !item.keep).lastIndexOf(true)
        : this.queue.findIndex((item) => !item.critical && !item.keep);
      if (index < 0) break;
      this.queue.splice(index, 1);
    }
    return true;
  }

  play(group, {
    once = false,
    now = 0,
    priority = false,
    keep = false,
    critical = false,
    context = null,
    scope = null,
    kind = 'reaction',
    expiresIn = QUEUE_EXPIRY_SECONDS,
    replaceKey = null,
    gap = SCRIPT_GAP_SECONDS,
  } = {}) {
    this.clock = Math.max(this.clock, Number(now) || 0);
    const selection = this.selectCue(group, once);
    if (!selection) return false;
    const cooldown = Math.max(0, Number(selection.cue.cooldown) || 0);
    if (now - (this.lastGroupAt.get(group) ?? -Infinity) < cooldown) return false;
    if (!priority && now - this.lastLineAt < AMBIENT_FLOOR) return false;

    const metadata = { keep, critical, context, scope, kind, expiresIn, replaceKey, gap, queuedAt: now };
    // Important reactive lines wait instead of cutting off the current take.
    // Ambient lines are disposable and simply decline to stack.
    if (this.isSpeaking(now)) {
      if (!priority) return false;
      return this.addQueueEntry(this.makeQueueEntry(group, metadata, selection), { front: true });
    }
    return this.emit(selection, group, now, metadata);
  }

  enqueue(group, options = {}) {
    return this.addQueueEntry(this.makeQueueEntry(group, options));
  }

  /**
   * Queues one named line, for a joke about one particular thing. It never cuts
   * anyone off, and it gives up quickly: a remark about a platform is only funny
   * while the player is still near it.
   */
  playMoment(cueId, { context = null, expiresIn = 4.5, replaceKey = 'moment', kind = 'moment' } = {}) {
    const found = findCue(cueId);
    if (!found || this.seen.has(cueId)) return false;
    const selection = { cue: found.cue, index: found.index, onceKey: cueId, commitCursor: false };
    return this.addQueueEntry(this.makeQueueEntry(found.group, {
      context, expiresIn, replaceKey, kind, scope: 'climb', gap: SCRIPT_GAP_SECONDS,
    }, selection));
  }

  // Scripted groups are not variant pools: every line belongs to this scene and
  // must play now, in author order, exactly once. The prior code called play()
  // once and then reserved scene time for lines that never fired.
  playSequence(group, {
    once = false,
    gap = SCRIPT_GAP_SECONDS,
    keep = true,
    critical = true,
    context = null,
    scope = 'scripted',
    kind = 'sequence',
  } = {}) {
    const selections = this.sequenceSelections(group, once);
    if (!selections.length) return false;
    this.onPreload?.(selections.map((selection) => selection.cue.id));
    for (const selection of selections) {
      this.addQueueEntry(this.makeQueueEntry(group, {
        keep, critical, context, scope, kind, gap,
      }, selection));
    }
    // Start immediately when the channel is free instead of waiting for the next
    // simulation frame. This also makes direct unit probes deterministic.
    this.update(this.clock);
    return true;
  }

  setContext(context, { interruptStale = false } = {}) {
    this.context = context ?? null;
    this.queue = this.queue.filter((entry) => (
      entry.critical || !entry.context || entry.context === this.context
    ));
    if (!interruptStale || !this.speaking || this.speaking.critical
      || !this.speaking.context || this.speaking.context === this.context) return null;
    const id = this.speaking.cue?.id ?? null;
    this.speaking = null;
    return id;
  }

  clearQueue(predicate = () => true) {
    const before = this.queue.length;
    this.queue = this.queue.filter((entry) => !predicate(entry));
    return before - this.queue.length;
  }

  cancelCurrent(predicate = () => true) {
    if (!this.speaking || !predicate(this.speaking)) return null;
    const id = this.speaking.cue?.id ?? null;
    this.speaking = null;
    return id;
  }

  pendingCount({ disposableOnly = false } = {}) {
    return disposableOnly ? this.queue.filter((entry) => !entry.critical && !entry.keep).length : this.queue.length;
  }

  update(now) {
    this.clock = now;
    if (this.isSpeaking(now)) return false;
    while (this.queue.length) {
      const next = this.queue[0];
      const gap = Number.isFinite(Number(next.gap)) ? Number(next.gap) : QUEUE_GAP_SECONDS;
      if (this.speaking && now < this.speaking.endsAt + gap) return false;
      this.queue.shift();
      if (!next.critical && next.context && this.context && next.context !== this.context) continue;
      if (!next.keep && now - next.queuedAt > next.expiresIn) continue;
      const selection = next.selection ?? this.selectCue(next.group, next.once);
      if (selection) return this.emit(selection, next.group, now, next);
    }
    return false;
  }

  reset() {
    this.queue.length = 0;
    this.speaking = null;
  }

  // "Once" means once a run. The set used to outlive a restart, so after a few
  // retries the opening line and every zone intro had gone quiet for good.
  beginRun() {
    this.reset();
    this.seen.clear();
    this.lastGroupAt.clear();
    this.lastLineAt = -99;
  }

  resetGroup(group) { this.indexes.set(group, 0); }
}
