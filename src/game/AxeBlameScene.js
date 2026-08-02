// The mid-fight callback.
//
// In its shielded phase the boss asks "DID YOU EVEN CRAFT THE AXE?", which is
// the only thing it says that is actually true. The ZIP did not craft the axe.
// The ZIP gathered the wood for it and then the narrator made it throw the whole
// update in a hole.
//
// So the fight stops and the ZIP says so, exactly as it did at the door. The
// first confrontation established that the character can turn around and address
// the man narrating it; this is that working as a running joke rather than a
// one-off, and it lands in the middle of the boss fight where the abandoned
// crafting has just become materially relevant — the boss is about to start
// throwing the axe the player never got.

import { NARRATION_LINES } from '../data/narration-lines.js';
import { groupSpeechSeconds } from './NarrationTiming.js';

// The boss line that triggers it. Matched by value against BossArena's TAUNTS so
// that renaming the taunt breaks the trigger loudly instead of silently
// disconnecting the callback.
export const AXE_TAUNT = 'DID YOU EVEN CRAFT THE AXE?';

// Paced to the narration rather than to the fight: the reply window is sized
// from the actual recordings, so the fight is held for exactly as long as the
// narrator needs and not the estimate's worth of extra dead air. The scene sits
// mid-boss-fight — every wasted second here is a second of stalled combat.
const REPLY_AT = 3.9;
const DONE_AT = REPLY_AT + groupSpeechSeconds('axeBlame') + 0.9;
const BEATS = Object.freeze({
  turn: 0.25,
  // Let the boss's question land first, then hold the ZIP's answer while the
  // narrator responds. The old 0.6–3.4s window vanished for most of the held
  // scene, leaving seven silent-looking seconds in the middle of the fight.
  bubble: 1.75,
  reply: REPLY_AT,
  bubbleEnd: DONE_AT - 0.55,
  done: DONE_AT,
});

export const AXE_BLAME_SECONDS = BEATS.done;
export { BEATS as AXE_BLAME_BEATS };

export const AXE_BUBBLE = 'YOU MADE ME THROW IT AWAY.';

// Declared for the pacing gate, same contract as the door scene.
export const NARRATION_WINDOWS = Object.freeze([
  { group: 'axeBlame', from: BEATS.reply, until: BEATS.done },
]);

export function createAxeBlame() {
  return { time: 0, spoke: false, finished: false };
}

export const axeBubbleAt = (scene) => (
  scene.time >= BEATS.bubble && scene.time < BEATS.bubbleEnd ? AXE_BUBBLE : null
);

export const isAccusing = (scene) => scene.time >= BEATS.turn && scene.time < BEATS.done - 1.2;

export function advanceAxeBlame(scene, delta) {
  scene.time += delta;
  if (!scene.finished && scene.time >= BEATS.done) scene.finished = true;
  return scene;
}

export function skipAxeBlame(scene) {
  scene.time = BEATS.done;
  scene.spoke = true;
  scene.finished = true;
  return scene;
}

// Exported so the pacing gate can resolve the group without importing the whole
// session.
export const AXE_BLAME_LINES = NARRATION_LINES.axeBlame;
