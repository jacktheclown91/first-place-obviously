import { NARRATION_LINES } from '../data/narration-lines.js';
import { narrationAudioFor } from '../data/audio-manifest.js';

// Shortest gap allowed between an ambient reactive line and any preceding line,
// so low-stakes chatter never lands on top of a scripted story beat.
const AMBIENT_FLOOR = 2.5;
// A cue with no recording holds the subtitle for roughly as long as it takes to
// read. A flat timer made the finale's short payoff beats ("Inside this game.")
// sit on screen as long as a full sentence, which kills their timing.
const SUBTITLE_SECONDS_MIN = 2;
const SUBTITLE_SECONDS_MAX = 5.2;
const SUBTITLE_WORDS_PER_SECOND = 2.5;
const SUBTITLE_LEAD_IN = 1.2;

export function readingSeconds(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  const estimate = SUBTITLE_LEAD_IN + (words / SUBTITLE_WORDS_PER_SECOND);
  return Math.min(SUBTITLE_SECONDS_MAX, Math.max(SUBTITLE_SECONDS_MIN, estimate));
}
// Breath between consecutive queued lines. A short gap turned the opening into
// an unbroken monologue, because each queued line began the instant the last
// one stopped.
const QUEUE_GAP_SECONDS = 4;
// A queued line that has waited this long is dropped rather than spoken late.
// Without this, a reaction to something that happened twenty seconds ago still
// gets its turn, which is both confusing and what stacks lines into a monologue.
const QUEUE_EXPIRY_SECONDS = 12;
// A scripted sequence flows like dialogue rather than spaced-out commentary.
export const SCRIPT_GAP_SECONDS = 0.8;

export class NarrationDirector {
  // Most groups are pools of alternatives for a single moment rather than a
  // sequence: a run hears one of them. The rotation cursor therefore has to
  // survive the run, or every playthrough opens on the same variant and the
  // rest are never heard. Callers pass the stored cursors back in here.
  constructor({ onLine, indexes = null }) {
    this.onLine = onLine;
    this.seen = new Set();
    this.lastLineAt = -99;
    this.lastGroupAt = new Map();
    this.indexes = new Map(Object.entries(indexes ?? {}).filter(([, value]) => Number.isFinite(Number(value))));
    this.queue = [];
    this.speaking = null;
    // Last clock value seen, used to age queued lines.
    this.clock = 0;
  }

  // Cursors to persist so the next run continues the rotation.
  variantSnapshot() {
    return Object.fromEntries(this.indexes);
  }

  // Picks the next unheard cue for a group without committing to playing it.
  selectCue(group, once) {
    const cues = NARRATION_LINES[group] ?? [];
    if (!cues.length) return null;
    const index = this.indexes.get(group) ?? 0;
    const cue = cues[index % cues.length];
    const onceKey = cue.once || once ? cue.id : null;
    if (onceKey && this.seen.has(onceKey)) return null;
    return { cue, index, onceKey };
  }

  emit({ cue, index, onceKey }, group, now) {
    this.indexes.set(group, index + 1);
    if (onceKey) this.seen.add(onceKey);
    this.lastGroupAt.set(group, now);
    this.lastLineAt = now;
    const audio = narrationAudioFor(cue.id);
    const seconds = audio?.seconds ?? readingSeconds(cue.text);
    this.speaking = { cue, endsAt: now + seconds };
    // Subtitle length follows the recording when one exists, so the text is
    // never cleared out from under a line that is still being spoken.
    this.onLine({ id: cue.id, text: cue.text, group, audio, seconds, priority: cue.priority });
    return true;
  }

  isSpeaking(now) {
    return Boolean(this.speaking) && now < this.speaking.endsAt;
  }

  play(group, { once = false, now = 0, priority = false } = {}) {
    const selection = this.selectCue(group, once);
    if (!selection) return false;
    // A cue's cooldown throttles repeats of its own group. Each zone is its own
    // group, so this cannot suppress a zone intro behind an unrelated line.
    const cooldown = Math.max(0, Number(selection.cue.cooldown) || 0);
    if (now - (this.lastGroupAt.get(group) ?? -Infinity) < cooldown) return false;
    // Ambient chatter also waits out a floor after any other line.
    if (!priority && now - this.lastLineAt < AMBIENT_FLOOR) return false;
    // Never talk over a line that is still being spoken unless this cue
    // genuinely outranks it. Equal-ranked lines wait their turn.
    if (this.isSpeaking(now) && Number(selection.cue.priority) <= Number(this.speaking.cue.priority)) {
      return false;
    }
    return this.emit(selection, group, now);
  }

  // Scripted beats that must all be heard are queued rather than played, so a
  // later line cannot discard an earlier one that has not finished yet.
  // Pass keep:true for a scripted sequence that must survive however long the
  // player takes to reach its next beat.
  enqueue(group, options = {}) {
    this.queue.push({
      group,
      once: Boolean(options.once),
      keep: Boolean(options.keep),
      gap: options.gap,
      queuedAt: this.clock,
    });
    return true;
  }

  update(now) {
    this.clock = now;
    if (this.isSpeaking(now)) return false;
    while (this.queue.length) {
      // The gap belongs to the line about to speak, so a scripted sequence can
      // flow like dialogue while ordinary lines stay spaced out.
      const next = this.queue[0];
      const gap = Number.isFinite(Number(next.gap)) ? Number(next.gap) : QUEUE_GAP_SECONDS;
      if (this.speaking && now < this.speaking.endsAt + gap) return false;
      this.queue.shift();
      if (!next.keep && now - next.queuedAt > QUEUE_EXPIRY_SECONDS) continue;
      const selection = this.selectCue(next.group, next.once);
      if (selection) return this.emit(selection, next.group, now);
    }
    return false;
  }

  // Leaving a run must not let a queued line surface in the menu or next run.
  reset() {
    this.queue.length = 0;
    this.speaking = null;
  }

  // Sequence groups must restart from their first line every run. Without this
  // the persisted pool cursor would open the finale partway through its script.
  resetGroup(group) {
    this.indexes.set(group, 0);
  }
}
