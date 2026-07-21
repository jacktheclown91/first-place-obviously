// How long a narration group actually takes to speak.
//
// Every scripted scene used to carry a hand-written estimate in its beat table —
// "three lines needing ~12.8s" — sized from the subtitle reading-speed formula.
// Then the real recordings landed, ran roughly half the estimated length, and
// every scene sat in dead air: the backpack intro held the ZIP motionless for
// seven silent seconds staring at a landed pack, which play-tested as "the
// scene is broken", not as pacing.
//
// Scenes now derive their speech windows from here. A recorded cue contributes
// its measured duration; an unrecorded one falls back to the same estimator the
// director itself uses, so the numbers this returns are exactly the time the
// director will spend speaking. Re-record a take and the scene re-times itself
// on the next load — the beat tables can no longer drift from the audio.

import { NARRATION_LINES } from '../data/narration-lines.js';
import { NARRATION_AUDIO } from '../data/audio-manifest.js';
import { SCRIPT_GAP_SECONDS, readingSeconds } from './NarrationDirector.js';

/** Seconds one cue occupies: the recording when there is one, else the estimate. */
export function cueSeconds(cue) {
  return NARRATION_AUDIO[cue.id]?.seconds ?? readingSeconds(cue.text);
}

/**
 * Seconds a whole group needs, spoken in order through the director: every
 * line's duration plus the scripted gap between consecutive lines.
 */
export function groupSpeechSeconds(group) {
  const cues = NARRATION_LINES[group] ?? [];
  if (!cues.length) return 0;
  const speech = cues.reduce((sum, cue) => sum + cueSeconds(cue), 0);
  return speech + (cues.length - 1) * SCRIPT_GAP_SECONDS;
}

/** How many of the group's cues have real recordings, for gates and reports. */
export function groupRecordedCount(group) {
  const cues = NARRATION_LINES[group] ?? [];
  return cues.filter((cue) => Boolean(NARRATION_AUDIO[cue.id])).length;
}
