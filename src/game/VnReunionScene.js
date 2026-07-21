// The romance subplot returns, at the least appropriate moment.
//
// The boss is dead, the arena is quiet, and the game — still in Cinematic Story
// Mode, still convinced it is a prestige narrative experience — stages an
// emotional reunion. The Act 2 companion walks in as though it has been held
// captive, which it has not, and delivers a rescue line to a ZIP that does not
// know what it is doing here.
//
// It exists because the Visual Novel choice was never a one-zone gimmick. The
// level already quotes the answer back, and the submission tag already carries
// it to the results screen; this is the third callback and the one that proves
// the game remembered. Which variation appears, what it says, and what the ZIP
// says back all follow the answer given ten minutes earlier.
//
// Short on purpose. One entrance, one declaration, one confused reaction, one
// narrator line, then out. Any longer and a callback becomes a detour.

import { vnOutcome } from './VisualNovelOutcomes.js';
import { clamp01, smooth } from './MathUtils.js';


const BEATS = Object.freeze({
  // The arena settles. Nothing happens, which is what makes the entrance land.
  quiet: 1.0,
  // Eases in from the right, the way it used to follow.
  entrance: 1.0,
  arrived: 2.4,
  // "MY HERO..." Played completely straight.
  declaration: 2.6,
  // The ZIP turns out of the scene, exactly as it did at the door and mid-fight.
  zipReact: 5.2,
  zipReactEnd: 8.4,
  // The narrator's variant line. The longest is the averages one at ~4.0s, so
  // the window is sized for that and the shorter two inherit the headroom.
  narrator: 6.4,
  // "And the romance subplot returns, at the least appropriate moment." ~5.2s.
  close: 12.4,
  done: 19.6,
});

export const VN_REUNION_SECONDS = BEATS.done;
export { BEATS as VN_REUNION_BEATS };

// Where it walks in from, and where it stops.
const ENTER_X = 1400;
const REST_X = 830;
const REST_Y = 470;

/**
 * What each variation says, and what it gets back.
 *
 * The companion is sincere in all three. The ZIP is not. The gap between those
 * two readings is the entire joke, so nothing here winks — the declaration is
 * played as a real reunion line and the reply is flat.
 */
export const REUNION_LINES = Object.freeze({
  love: {
    companion: 'MY HERO. YOU CAME BACK FOR ME.',
    zip: 'I ABSOLUTELY DID NOT.',
    group: 'vnReunionLove',
  },
  average: {
    companion: 'MY HERO. YOU CAME TO IMPROVE MY AVERAGES.',
    zip: 'NO. I CAME THROUGH THIS ROOM.',
    group: 'vnReunionAverage',
  },
  skip: {
    companion: 'MY HERO. OUR STORY CONTINUES.',
    zip: 'WE DO NOT HAVE A STORY.',
    group: 'vnReunionSkip',
  },
});

// Declared for the pacing gate. The variant window holds whichever line plays,
// so it is sized against the longest of the three.
export const NARRATION_WINDOWS = Object.freeze([
  { group: 'vnReunionAverage', from: BEATS.narrator, until: BEATS.close },
  { group: 'vnReunionClose', from: BEATS.close, until: BEATS.done },
]);

/**
 * Resolves which variation returns.
 *
 * Falls back to `skip` when no answer was recorded. A run that reached Act 4
 * through the boss unlock never passed the Visual Novel, and the technically-a-
 * visual-novel variation turning up for someone who never had the conversation
 * is both the correct joke and the only one that does not claim they chose
 * something they did not.
 */
export function reunionChoice(vnChoice) {
  return REUNION_LINES[vnChoice] ? vnChoice : 'skip';
}

export function createVnReunion(vnChoice) {
  const choice = reunionChoice(vnChoice);
  return {
    time: 0,
    choice,
    lines: REUNION_LINES[choice],
    spec: vnOutcome(choice)?.companion ?? null,
    spokeVariant: false,
    spokeClose: false,
    finished: false,
  };
}

export function advanceVnReunion(scene, delta) {
  scene.time += delta;
  if (!scene.finished && scene.time >= BEATS.done) scene.finished = true;
  return scene;
}

export function skipVnReunion(scene) {
  scene.time = BEATS.done;
  scene.spokeVariant = true;
  scene.spokeClose = true;
  scene.finished = true;
  return scene;
}

/** The companion, in the shape VnCompanionRenderer already draws. */
export function reunionCompanion(scene) {
  if (!scene.spec || scene.time < BEATS.entrance) return null;
  const walk = smooth(clamp01((scene.time - BEATS.entrance) / (BEATS.arrived - BEATS.entrance)));
  // Fades out at the very end rather than walking off: it has nowhere to go, and
  // never being addressed again is funnier than an exit.
  const fade = clamp01((BEATS.done - scene.time) / 1.2);
  return {
    spec: scene.spec,
    choice: scene.choice,
    time: scene.time,
    x: ENTER_X + (REST_X - ENTER_X) * walk,
    y: REST_Y,
    alpha: fade,
  };
}

/** The companion's line, and then the ZIP's. Bubbles, not voice-over. */
export function reunionBubbles(scene) {
  const companion = scene.time >= BEATS.declaration && scene.time < BEATS.zipReactEnd
    ? scene.lines.companion : null;
  const zip = scene.time >= BEATS.zipReact && scene.time < BEATS.zipReactEnd
    ? scene.lines.zip : null;
  return { companion, zip };
}

/** The ZIP turns out of the world to ask, the same as it did at the door. */
export const isBaffled = (scene) => scene.time >= BEATS.zipReact && scene.time < BEATS.close;
