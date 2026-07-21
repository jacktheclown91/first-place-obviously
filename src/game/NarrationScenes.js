// Every scripted scene that owns a narration timing window, in one place.
//
// This list used to live twice: `verify-cinematic-pacing.mjs` built its own
// SCENES array, and `generate-narration-script.mjs` hand-imported a subset for
// its "record first" section. The copies drifted — the recording sheet was
// still filing `packOffer` and the reunion groups under "timers pending" long
// after both scenes declared windows and the pacing gate was checking them.
//
// The gate's own comment argues that adding a scene must be an explicit act,
// and it still is: a new scene is imported and added here, once. What is gone
// is the second consumer keeping its own quietly divergent copy.

import { NARRATION_WINDOWS as PACK_WINDOWS } from './PackIntroScene.js';
import { NARRATION_WINDOWS as DOOR_WINDOWS } from './DoorScene.js';
import { NARRATION_WINDOWS as REFUSAL_WINDOWS } from './RefusalScene.js';
import { NARRATION_WINDOWS as COLD_OPEN_WINDOWS } from './ColdOpenScene.js';
import { NARRATION_WINDOWS as AXE_WINDOWS } from './AxeBlameScene.js';
import { NARRATION_WINDOWS as REUNION_WINDOWS } from './VnReunionScene.js';

export const NARRATION_SCENES = Object.freeze([
  { name: 'backpack arrival', windows: PACK_WINDOWS },
  { name: 'door confrontation', windows: DOOR_WINDOWS },
  { name: 'the refusal', windows: REFUSAL_WINDOWS },
  { name: 'dungeon and star', windows: COLD_OPEN_WINDOWS },
  { name: 'axe callback', windows: AXE_WINDOWS },
  { name: 'romance subplot returns', windows: REUNION_WINDOWS },
]);

/** Every group that plays inside a timed scene window, in scene order. */
export const TIMED_NARRATION_GROUPS = Object.freeze(
  NARRATION_SCENES.flatMap((scene) => scene.windows.map((window) => window.group)),
);
