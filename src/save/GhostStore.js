const VERSION = 2;
const LEGACY_VERSION = 1;
// 'voting' records the descent and 'feed' records the Trending Feed. Neither is
// a competitive climb mode, but each trace is the only measurement of how a real
// player handles that act — and each act needs a ghost to race, or its only
// visible goal is finishing.
// 'climb' is the one canonical Act 1 ghost. It replaced a per-mode pair: Clean
// and Rated each kept their own ghost, and each was only ever shown back in its
// own mode — so a Practice, Judge or Season 2 run raced nothing, and a player
// who favoured one mode never saw the other's trace at all. Now any serious
// climb writes the same key, fastest wins, and every mode plays it back.
const CLIMB = 'climb';
const MODES = new Set([CLIMB, 'clean', 'rated', 'voting', 'feed', 'boss']);
// The pair `climb` replaced. Read once to adopt whichever was faster, so an
// existing best run survives the change instead of being silently dropped.
const RETIRED_CLIMB_MODES = ['clean', 'rated'];

// Bounds are per act because the acts do not share a coordinate space. The climb
// and descent are one screen wide and nearly eight thousand tall; the feed is
// the opposite. Validating a feed trace against the vertical world's limits
// rejected every sample past the first screen, which would have silently thrown
// away every Act 3 ghost.
const BOUNDS = {
  feed: { minX: -100, maxX: 10200, minY: -500, maxY: 1600 },
  // Act 4's arena is a single fixed screen, so a boss ghost that strays outside
  // it is corrupt rather than merely unusual.
  boss: { minX: -100, maxX: 1380, minY: -500, maxY: 900 },
  default: { minX: -100, maxX: 1380, minY: -500, maxY: 9000 },
};

export const CLIMB_GHOST = CLIMB;

export class GhostStore {
  constructor({ windowRef, config }) {
    this.window = windowRef;
    this.projectId = config.projectId;
  }

  key(mode) { return `${this.projectId}:ghost:${mode}:v${VERSION}`; }
  legacyKey(mode) { return `${this.projectId}:ghost:${mode}:v${LEGACY_VERSION}`; }

  validate(candidate, mode) {
    if (!MODES.has(mode)) return null;
    if (!candidate || candidate.schemaVersion !== VERSION || candidate.mode !== mode) return null;
    const time = Number(candidate.time);
    if (!Number.isFinite(time) || time <= 0) return null;
    if (!Array.isArray(candidate.samples) || candidate.samples.length < 2 || candidate.samples.length > 12000) return null;
    const samples = [];
    let lastT = -1;
    for (const item of candidate.samples) {
      const t = Number(item?.t); const x = Number(item?.x); const y = Number(item?.y);
      const limit = BOUNDS[mode] ?? BOUNDS.default;
      if (![t, x, y].every(Number.isFinite) || t < lastT || t < 0
        || x < limit.minX || x > limit.maxX || y < limit.minY || y > limit.maxY) return null;
      lastT = t;
      samples.push({ t, x, y, state: String(item?.state ?? 'idle'), facing: Number(item?.facing) < 0 ? -1 : 1 });
    }
    return { schemaVersion: VERSION, mode, time, samples, recordedAt: String(candidate.recordedAt ?? '') };
  }

  load(mode) {
    try {
      const parsed = JSON.parse(this.window.localStorage.getItem(this.key(mode)) ?? 'null');
      const valid = this.validate(parsed, mode);
      if (!valid && parsed) this.window.localStorage.removeItem(this.key(mode));
      if (!valid && mode === CLIMB) return this.adoptRetiredClimbGhost();
      return valid;
    } catch {
      this.window.localStorage.removeItem(this.key(mode));
      return null;
    }
  }

  /**
   * One-time migration: promote the faster of the old Clean/Rated ghosts into
   * the single climb ghost. Runs only when no climb ghost exists yet, and
   * rewrites the trace under the new mode name so it validates.
   */
  adoptRetiredClimbGhost() {
    let best = null;
    for (const retired of RETIRED_CLIMB_MODES) {
      let candidate = null;
      try {
        candidate = this.validate(
          JSON.parse(this.window.localStorage.getItem(this.key(retired)) ?? 'null'), retired,
        );
      } catch { candidate = null; }
      if (candidate && (!best || candidate.time < best.time)) best = candidate;
    }
    if (!best) return null;
    this.save(CLIMB, best.time, best.samples);
    return this.validate({ ...best, mode: CLIMB }, CLIMB);
  }

  save(mode, time, samples) {
    const candidate = { schemaVersion: VERSION, mode, time, samples, recordedAt: new Date().toISOString() };
    const valid = this.validate(candidate, mode);
    if (!valid) return false;
    // Writing can throw: private browsing refuses storage outright in some
    // browsers, and a full quota throws QuotaExceededError. This runs inside run
    // completion, so an unguarded write turned "your ghost was not saved" into
    // "the results screen never appeared".
    try {
      this.window.localStorage.setItem(this.key(mode), JSON.stringify(valid));
      return true;
    } catch {
      return false;
    }
  }

  status() {
    const climb = this.load(CLIMB);
    return {
      climb: Boolean(climb),
      climbTime: climb ? climb.time : null,
      // A route change invalidates an old trace rather than deleting it, so the
      // scoreboard can say "needs a new route" instead of "none yet".
      climbNeedsNewRoute: !climb && RETIRED_CLIMB_MODES.concat(CLIMB)
        .some((mode) => Boolean(this.window.localStorage.getItem(this.legacyKey(mode)))),
    };
  }

  // Every stored trace plus a readable summary, for exporting run data without
  // needing a browser console. Playtraces are the only measurement of how a real
  // player handles the game, so they have to be retrievable by the player.
  exportAll() {
    const runs = {};
    const summary = [];
    for (const mode of MODES) {
      const trace = this.load(mode);
      if (!trace) { summary.push({ mode, recorded: false }); continue; }
      runs[mode] = trace;
      const last = trace.samples[trace.samples.length - 1];
      summary.push({
        mode,
        recorded: true,
        seconds: trace.time,
        samples: trace.samples.length,
        recordedAt: trace.recordedAt,
        startY: trace.samples[0].y,
        endY: last.y,
      });
    }
    return { projectId: this.projectId, schemaVersion: VERSION, exportedAt: new Date().toISOString(), summary, runs };
  }
}
