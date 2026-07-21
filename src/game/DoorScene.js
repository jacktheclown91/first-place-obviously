// The door the update cannot open, and what the narrator does about it.
//
// The bottleneck used to be a wall the player walked into: the door asked for a
// wooden key, no key existed, and the act simply moved on to the rejection. That
// was fine while the gathering was mimed. Once the player has actually chopped
// four trees for it, a flat refusal stops reading as the update running out of
// road and starts reading as the game cheating them.
//
// So the ZIP turns around and points at it, and the narrator — who has spent
// three acts commenting on this disaster from a safe distance — gets called into
// the frame and has to answer for a design flaw. He defends it, briefly, badly,
// then opens a level editor and deletes the door rather than admit it.
//
// That is the confession the whole act is built on, staged as an action instead
// of explained by a recipe. It also demonstrates the thing it is confessing: the
// fix is not a key, it is a developer removing the obstacle, which is exactly
// what an unfinished update looks like from the inside.
//
// Scripted in its own module for the same reasons as the cold open: it owns a
// timeline, it is skippable, and its end state is identical either way.

import { DOOR_X, DOOR_W, DOOR_H } from './UpdateSlice.js';
import { groupSpeechSeconds } from './NarrationTiming.js';
import { clamp01 } from './MathUtils.js';

// Cinematic pacing. Every beat below is spaced to let its narration finish
// speaking before the next line is needed — the first version ran the whole
// scene in 11.8 seconds while the dialogue alone needs about 31, so the
// narrator would have talked over himself three separate times.
//
// The windows are asserted against the actual line lengths by the pacing gate,
// which reads NARRATION_WINDOWS below. If a line is rewritten longer, or a
// recording comes back slower than the estimate, that gate goes red rather than
// the scene quietly clipping itself.
// Every speech window is sized from the recordings via NarrationTiming, and the
// pointer choreography rides INSIDE the delete window as fractions of it, so
// the click still lands on the word "Delete" whatever length the take is. The
// estimate-sized table held these beats twice as far apart as the audio needed.
const REFUSAL_START = 4.2;
const REFUSAL_SPEECH = groupSpeechSeconds('doorRefusal');
const RELENT = REFUSAL_START + REFUSAL_SPEECH + 1.6;
// The pointer needs a minimum span to read as deliberate: entering, crossing,
// right-clicking, walking a menu. Faster than ~6s it reads as a glitch.
const DELETE_SPAN = Math.max(groupSpeechSeconds('doorDelete') + 1.6, 6.0);
const GONE_TALK = RELENT + DELETE_SPAN;
const GONE_SPEECH = groupSpeechSeconds('doorGone');

const BEATS = Object.freeze({
  // The ZIP stops, turns out of the world, and points. Held long enough to
  // register as a character doing something deliberate, not a stumble.
  turn: 0.6,
  bubbleOne: 1.1,
  bubbleTwo: 2.6,
  refusal: REFUSAL_START,
  relent: RELENT,
  pointerEnter: RELENT + DELETE_SPAN * 0.14,
  pointerArrive: RELENT + DELETE_SPAN * 0.44,
  rightClick: RELENT + DELETE_SPAN * 0.5,
  menuOpen: RELENT + DELETE_SPAN * 0.53,
  // The pointer walks the menu under "Don't watch this bit.", and the click
  // lands on the word "Delete."
  hoverDelete: RELENT + DELETE_SPAN * 0.68,
  clickDelete: RELENT + DELETE_SPAN * 0.76,
  doorGone: RELENT + DELETE_SPAN * 0.78,
  pointerLeave: RELENT + DELETE_SPAN * 0.9,
  goneTalk: GONE_TALK,
  done: GONE_TALK + GONE_SPEECH + 1.6,
});

/**
 * Which narration group plays in which window, and how much room it has.
 *
 * Declared rather than inferred so the pacing gate can check the scene without
 * re-deriving the session's trigger logic. `until` is the moment the next thing
 * that needs the narrator's voice happens.
 */
export const NARRATION_WINDOWS = Object.freeze([
  { group: 'doorRefusal', from: BEATS.refusal, until: BEATS.relent },
  { group: 'doorDelete', from: BEATS.relent, until: BEATS.goneTalk },
  { group: 'doorGone', from: BEATS.goneTalk, until: BEATS.done },
]);

export const DOOR_SCENE_SECONDS = BEATS.done;
export { BEATS as DOOR_BEATS };

// What the ZIP says. It has never spoken before and does not start now — this is
// a cartoon bubble, not a voice, which keeps the single-narrator rule the game's
// identity depends on while still letting the character land the accusation.
export const BUBBLE_LINES = Object.freeze(['. . .', 'THERE IS NO KEY.']);

/**
 * The context menu.
 *
 * `ADD KEY` is present and disabled, which is the joke doing the work the
 * dialogue does not have to: the option to fix it properly exists, and it was
 * never implemented. Deleting the door is what is left.
 */
export const MENU_ITEMS = Object.freeze([
  { label: 'Bring to Front', enabled: true },
  { label: 'Send to Back', enabled: true },
  { label: 'Edit Collision...', enabled: true },
  { label: 'Add Key', enabled: false },
  { label: 'Rename', enabled: true },
  { label: 'Delete', enabled: true },
]);

export const DELETE_INDEX = MENU_ITEMS.findIndex((item) => item.label === 'Delete');

// Where the pointer comes from and where it lands. The target is the door's own
// centre, so the right-click is visibly on the object being deleted.
const POINTER_FROM = Object.freeze({ x: 1180, y: -60 });
export const POINTER_TARGET = Object.freeze({
  x: DOOR_X + DOOR_W / 2,
  y: 610 - DOOR_H / 2,
});

export function createDoorScene() {
  return {
    time: 0,
    doorRemoved: false,
    menuOpen: false,
    highlight: -1,
    clicked: false,
    finished: false,
    // Narration groups fire once each; the session checks these rather than
    // re-deriving them from the clock every frame.
    spoke: { refusal: false, relent: false, gone: false },
  };
}


/** Eased 0..1 across a beat window. */
const span = (time, from, to) => clamp01((time - from) / Math.max(0.0001, to - from));

/**
 * The pointer's screen position, or null when it is off stage.
 *
 * Movement is eased in and out rather than linear: a mouse driven by a hand
 * accelerates and settles, and a constant-velocity cursor reads as an animation
 * of a cursor rather than as someone using one.
 */
export function pointerAt(scene) {
  const t = scene.time;
  if (t < BEATS.pointerEnter) return null;
  if (t >= BEATS.pointerLeave) {
    // A fixed retreat rather than "the rest of the scene": the aftermath lines
    // run long, and easing the cursor across all of them left it drifting off
    // screen for eight seconds.
    const away = span(t, BEATS.pointerLeave, BEATS.pointerLeave + 1.3);
    if (away >= 1) return null;
    const ease = away * away;
    return {
      x: POINTER_TARGET.x + (POINTER_FROM.x - POINTER_TARGET.x) * ease,
      y: POINTER_TARGET.y + (POINTER_FROM.y - POINTER_TARGET.y) * ease,
      pressed: false,
    };
  }
  const travel = span(t, BEATS.pointerEnter, BEATS.pointerArrive);
  const ease = travel < 0.5 ? 2 * travel * travel : 1 - ((-2 * travel + 2) ** 2) / 2;
  const pressed = (t >= BEATS.rightClick && t < BEATS.rightClick + 0.12)
    || (t >= BEATS.clickDelete && t < BEATS.clickDelete + 0.12);
  if (t < BEATS.hoverDelete) {
    return {
      x: POINTER_FROM.x + (POINTER_TARGET.x - POINTER_FROM.x) * ease,
      y: POINTER_FROM.y + (POINTER_TARGET.y - POINTER_FROM.y) * ease,
      pressed,
    };
  }
  // Once the menu is open the pointer walks down it to the Delete row.
  const walk = span(t, BEATS.hoverDelete - 0.5, BEATS.hoverDelete);
  return {
    x: POINTER_TARGET.x + 30,
    y: POINTER_TARGET.y + 8 + walk * (DELETE_INDEX * 26 + 14),
    pressed,
  };
}

/** Which bubble the ZIP is showing, or null. */
export function bubbleAt(scene) {
  if (scene.time < BEATS.bubbleOne) return null;
  if (scene.time >= BEATS.refusal + 1.4) return null;
  return scene.time < BEATS.bubbleTwo ? BUBBLE_LINES[0] : BUBBLE_LINES[1];
}

/** True while the ZIP is turned out of the world, pointing at the door. */
export const isPointing = (scene) => scene.time >= BEATS.turn && scene.time < BEATS.doorGone;

export function advanceDoorScene(scene, delta) {
  scene.time += delta;
  scene.menuOpen = scene.time >= BEATS.menuOpen && scene.time < BEATS.doorGone;
  scene.highlight = scene.time >= BEATS.hoverDelete && scene.menuOpen ? DELETE_INDEX : -1;
  scene.clicked = scene.time >= BEATS.clickDelete && scene.time < BEATS.clickDelete + 0.12;
  if (!scene.doorRemoved && scene.time >= BEATS.doorGone) scene.doorRemoved = true;
  if (!scene.finished && scene.time >= BEATS.done) scene.finished = true;
  return scene;
}

/** Skipping jumps to the end state, which is the same one the timeline reaches. */
export function skipDoorScene(scene) {
  scene.time = BEATS.done;
  scene.doorRemoved = true;
  scene.menuOpen = false;
  scene.highlight = -1;
  scene.finished = true;
  scene.spoke = { refusal: true, relent: true, gone: true };
  return scene;
}
