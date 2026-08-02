// The refusal, staged in the level it happens to.
//
// This used to live inside ColdOpenScene, which rebuilt the whole fake update —
// its own grass, its own trees, its own copies of every interface panel — purely
// so it could tear them down in a separate screen-space scene. The player
// watched a reconstruction of the level they were just standing in get thrown
// away, while the actual level waited off screen, untouched.
//
// Now the throw happens in phase 'update', in the real slice, to the real
// interface. The panels that tear off are the ones the player watched layer in
// as they walked; the backpack that flies is the one on the ZIP's back; the
// world that goes dark is the one they chopped trees in. Nothing is duplicated,
// which is the point — the game is throwing away the actual thing.
//
// Runs on the door-scene pattern: the session holds control, delegates the
// clock here, and the slice renderer draws the consequences on its own world.

import { groupSpeechSeconds } from './NarrationTiming.js';
import { clamp01 } from './MathUtils.js';



// Where past the deleted door the narrator starts pitching again. Far enough
// that the player has genuinely resumed playing — the pitch interrupting a walk
// is the joke, and it cannot interrupt anything if it starts at the door frame.
export const REFUSAL_TRIGGER_X = 3620;

// Chained from the real recordings, same contract as every other scripted
// scene: speech windows are the audio's length plus settle, physical beats keep
// authored offsets.
const ONE_MORE_START = 0.3;
const REFUSE = ONE_MORE_START + groupSpeechSeconds('coldOpenOneMore') + 1.3;
const DISCARD = REFUSE + 0.9;
const CLAIM = DISCARD + 0.15;
const CLAIM_TALK = groupSpeechSeconds('packDiscard');
// The collapse runs under the narrator claiming credit for it. The scene ends
// once both the talk and the tear-down are done.
const COLLAPSE_DONE = DISCARD + 2.5;
const DONE = Math.max(CLAIM + CLAIM_TALK + 0.9, COLLAPSE_DONE + 0.7);

const BEATS = Object.freeze({
  oneMore: ONE_MORE_START,
  // The ZIP stops and turns out of the world, the same move it made at the door.
  refuse: REFUSE,
  bubble: REFUSE + 0.5,
  // The throw. The backpack leaves the ZIP's hand and the interface goes with it.
  discard: DISCARD,
  claimCredit: CLAIM,
  doneLine: CLAIM + CLAIM_TALK * 0.6,
  collapseDone: COLLAPSE_DONE,
  done: DONE,
});

export const REFUSAL_SECONDS = BEATS.done;
export { BEATS as REFUSAL_BEATS };

export const NARRATION_WINDOWS = Object.freeze([
  { group: 'coldOpenOneMore', from: BEATS.oneMore, until: BEATS.refuse },
  { group: 'packDiscard', from: BEATS.claimCredit, until: BEATS.done },
]);

// What the ZIP says. A bubble, not a voice, as at the door.
export const REFUSAL_BUBBLE = 'SCREW THIS.';

export class RefusalScene {
  /** `playerX` is captured, not scripted: the scene happens where the ZIP is. */
  constructor({ playerX = REFUSAL_TRIGGER_X } = {}) {
    this.time = 0;
    this.playerX = playerX;
    this.finished = false;
  }

  skip() { this.time = Math.max(this.time, BEATS.done); }

  update(delta) {
    if (this.finished) return;
    this.time += delta;
    if (this.time >= BEATS.done) this.finished = true;
  }

  get done() { return this.time >= BEATS.done; }

  /** Drives the ZIP's pose: turned and pointing, then the throw. */
  get refusal() {
    if (this.time < BEATS.refuse) return null;
    return {
      bubble: this.time >= BEATS.bubble && this.time < BEATS.discard + 0.6,
      throwing: this.time >= BEATS.discard - 0.35 && this.time < BEATS.discard + 0.5,
      progress: clamp01((this.time - (BEATS.discard - 0.35)) / 0.85),
    };
  }

  /** True from the instant the pack leaves the hand. */
  get discarded() { return this.time >= BEATS.discard; }

  /**
   * The thrown backpack, in world coordinates. Null before the throw and after
   * it lands off screen. Before the throw the pack is still drawn on the ZIP's
   * back by the character renderer, so there is nothing to draw here.
   */
  get thrownPack() {
    if (this.time < BEATS.discard) return null;
    const t = this.time - BEATS.discard;
    if (t > 1.6) return null;
    return {
      x: this.playerX + 40 + t * 940,
      y: 505 - t * 620 + t * t * 340,
      rotation: t * 7.5,
    };
  }

  /**
   * 0..1: how far the interface has torn off. Panels stagger off this one value
   * in the renderer, so the collapse order is a drawing concern, not a timeline.
   */
  get uiTear() {
    if (this.time < BEATS.discard) return 0;
    return clamp01((this.time - BEATS.discard) / (BEATS.collapseDone - BEATS.discard));
  }

  /**
   * 0..1: how far the update's scenery has faded back to bare page. Runs a
   * moment behind the interface tear — the chrome goes first, then the world
   * admits it was never real either.
   */
  get worldFade() {
    if (this.time < BEATS.discard + 0.5) return 0;
    return clamp01((this.time - BEATS.discard - 0.5) / (BEATS.collapseDone - BEATS.discard - 0.3));
  }
}
