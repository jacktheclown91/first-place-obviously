import { clamp01, smooth } from './MathUtils.js';

// The true ending.
//
// The ZIP climbed a ranking page to #1, defended it, outran the feed, and beat
// the one rival that actually finished its game. So the ending gives it exactly
// what it wanted, holds on that for a few seconds, and then has somebody upload
// something new.
//
// That is the joke the whole game is built on: a ranking is not a finish line,
// it is a queue. Winning first place means being first place until the next
// person submits. The ZIP does not lose anything here — the page simply keeps
// doing what pages do, which is worse.
//
// Structurally this mirrors the Act 2 to Act 3 rearrangement on purpose. The
// page assembling itself is the game's one recurring visual idea, so the finale
// uses it one last time to build the thing the ZIP has been chasing.


export const ENDING_BEATS = Object.freeze({
  settle: 2.2,        // dust settles in the empty dungeon
  assemble: 6.4,      // the page rebuilds itself
  mount: 9.2,         // the ZIP's card slides into #1
  stamp: 10.4,        // it is stamped
  hold: 15.4,         // quiet. it worked.
  notify: 17.2,       // 1 NEW SUBMISSION
  usurp: 19.8,        // something lands above it
  done: 22.6,
});

export class EndingScene {
  constructor({ reducedMotion = false, submissionTag = '' } = {}) {
    this.time = 0;
    this.reducedMotion = Boolean(reducedMotion);
    this.submissionTag = submissionTag;
    this.done = false;
    // Authored so the assembly is identical every run.
    this.shards = Array.from({ length: 26 }, (_, index) => ({
      fromX: (index % 2 ? -420 : 1700) + (index % 5) * 60,
      fromY: 80 + (index % 7) * 90,
      toX: 250 + (index % 6) * 130,
      toY: 120 + Math.floor(index / 6) * 96,
      w: 96 + (index % 4) * 34,
      h: 26 + (index % 3) * 10,
      delay: (index % 9) * 0.11,
      rot: ((index % 3) - 1) * 0.4,
    }));
  }

  skip() { this.time = Math.max(this.time, ENDING_BEATS.usurp); }

  update(delta) {
    if (this.done) return;
    this.time += delta;
    if (this.time >= ENDING_BEATS.done) this.done = true;
  }

  get stage() {
    const t = this.time;
    if (t < ENDING_BEATS.settle) return 'settle';
    if (t < ENDING_BEATS.assemble) return 'assemble';
    if (t < ENDING_BEATS.mount) return 'mount';
    if (t < ENDING_BEATS.hold) return 'held';
    if (t < ENDING_BEATS.usurp) return 'notified';
    return 'usurped';
  }

  /** 0 to 1: how far the ranking page has rebuilt itself. */
  get assembly() {
    return smooth(clamp01((this.time - ENDING_BEATS.settle) / (ENDING_BEATS.assemble - ENDING_BEATS.settle)));
  }

  /** The player's card sliding up into the empty #1 mount. */
  get mount() {
    return smooth(clamp01((this.time - ENDING_BEATS.assemble) / (ENDING_BEATS.mount - ENDING_BEATS.assemble)));
  }

  get stamped() { return this.time >= ENDING_BEATS.stamp; }

  /** The notification, then the new submission dropping in above. */
  get notified() { return this.time >= ENDING_BEATS.notify; }

  get usurp() {
    return smooth(clamp01((this.time - ENDING_BEATS.usurp) / (ENDING_BEATS.done - ENDING_BEATS.usurp)));
  }

  // The rank the player's card is currently showing. It says #1 for five whole
  // seconds, which is the longest this game has ever let anything be true.
  get displayedRank() {
    return this.time >= ENDING_BEATS.usurp + 0.9 ? 2 : 1;
  }

  shardsNow() {
    const amount = this.assembly;
    return this.shards.map((shard) => {
      const local = clamp01(amount * 1.5 - shard.delay);
      const eased = smooth(local);
      return {
        x: shard.fromX + (shard.toX - shard.fromX) * eased,
        y: shard.fromY + (shard.toY - shard.fromY) * eased,
        w: shard.w,
        h: shard.h,
        rot: shard.rot * (1 - eased),
        alpha: Math.min(1, local * 1.6),
      };
    });
  }
}
