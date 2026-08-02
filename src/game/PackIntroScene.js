// Act 4's opening: the backpack arrives, and the act's verb arrives with it.
//
// Presented the way Act 3 presents the disc rather than as a pickup. Act 3's
// powerup taught that a new verb needs a held moment — the player has to see
// what the thing does before being asked to use it, and a jingle plus an icon
// went unnoticed. The same applies here, more so, because what the backpack
// grants is not a move but an entire fake genre.
//
// The ZIP walks in with nothing, is talked at, is handed a backpack it did not
// ask for, and takes it. That last part matters: it accepts the update here so
// that throwing it away later is a reversal rather than a mood. The refusal in
// ColdOpenScene is the other end of this scene.
//
// Beat spacing is owned by `verify:pacing` through NARRATION_WINDOWS. The narrator
// has three lines to get through before the ZIP reaches for the pack, and the
// reach must not start under the last of them.

import { groupSpeechSeconds } from './NarrationTiming.js';
import { clamp01, smooth } from './MathUtils.js';



// The speech window is derived from the actual recordings, not estimated. The
// estimate-sized version of this table held the ZIP motionless for seven silent
// seconds in front of a landed backpack, because the real takes ran half the
// guessed length and nothing ever re-timed the beats.
const OFFER_START = 0.4;
const OFFER_SPEECH = groupSpeechSeconds('packOffer');
// The pack drops mid-pitch, unasked for, and the reach starts only after the
// narrator has finished selling it — whichever of those lands later.
const PACK_DROP = OFFER_START + OFFER_SPEECH * 0.55;
const PACK_LANDED = PACK_DROP + 0.7;
const REACH = Math.max(OFFER_START + OFFER_SPEECH + 1.3, PACK_LANDED + 0.7);

const BEATS = Object.freeze({
  // Walks in from the left with empty hands. Auto-walked rather than held still:
  // a character standing motionless through fifteen seconds of narration reads
  // as a paused game, not a scripted opening.
  walkEnd: 1.5,
  offer: OFFER_START,
  packDrop: PACK_DROP,
  packLanded: PACK_LANDED,
  reach: REACH,
  taken: REACH + 0.9,
  done: REACH + 1.7,
});

export const PACK_INTRO_SECONDS = BEATS.done;

export const NARRATION_WINDOWS = Object.freeze([
  { group: 'packOffer', from: BEATS.offer, until: BEATS.reach },
]);

// Where the ZIP ends up, and where the pack lands in front of it.
export const PACK_REST_X = 470;
export const WALK_START_X = 120;
export const WALK_END_X = 380;

export class PackIntroScene {
  constructor({ groundY = 610 } = {}) {
    this.time = 0;
    this.groundY = groundY;
    this.finished = false;
  }

  skip() { this.time = Math.max(this.time, BEATS.done); }

  update(delta) {
    if (this.finished) return;
    this.time += delta;
    if (this.time >= BEATS.done) this.finished = true;
  }

  /** Auto-walk in, then stand and be pitched at. */
  get playerX() {
    const walk = smooth(clamp01(this.time / BEATS.walkEnd));
    return WALK_START_X + (WALK_END_X - WALK_START_X) * walk;
  }

  get walking() {
    return this.time < BEATS.walkEnd;
  }

  /**
   * The backpack, before it belongs to anyone.
   *
   * It is dropped in rather than handed over, because there is nobody in the
   * scene to hand it over — the narrator has no body. It falls from off the top
   * of the screen, which is also where the star comes from later.
   */
  get pack() {
    if (this.time < BEATS.packDrop) return null;
    const fall = clamp01((this.time - BEATS.packDrop) / (BEATS.packLanded - BEATS.packDrop));
    const eased = 1 - (1 - fall) * (1 - fall);
    const restY = this.groundY - 42;

    if (this.time < BEATS.reach) {
      return {
        x: PACK_REST_X,
        y: -60 + (restY + 60) * eased,
        rotation: (1 - eased) * 2.4,
        // A short settle wobble, so it lands rather than stops.
        tilt: fall >= 1 ? Math.sin((this.time - BEATS.packLanded) * 9) * 0.06 * Math.max(0, 1 - (this.time - BEATS.packLanded) * 1.4) : 0,
        taken: false,
      };
    }

    // Lifted onto the ZIP's back over the reach, then carried.
    const lift = clamp01((this.time - BEATS.reach) / (BEATS.taken - BEATS.reach));
    const carriedX = this.playerX + 40;
    return {
      x: PACK_REST_X + (carriedX - PACK_REST_X) * smooth(lift),
      y: (this.groundY - 42) + (505 - (this.groundY - 42)) * smooth(lift),
      rotation: 0,
      tilt: 0,
      taken: lift >= 1,
    };
  }

  /** Drives the ZIP's receive pose. Null outside the reach. */
  get receiving() {
    if (this.time < BEATS.reach || this.time >= BEATS.done) return null;
    return { progress: clamp01((this.time - BEATS.reach) / (BEATS.taken - BEATS.reach)) };
  }

  /** True once the pack is on the ZIP's back and the act's verb is live. */
  get granted() {
    return this.time >= BEATS.taken;
  }

  get done() {
    return this.time >= BEATS.done;
  }
}

export { BEATS as PACK_INTRO_BEATS };
