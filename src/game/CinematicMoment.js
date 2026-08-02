// The finisher prompt.
//
// The boss cannot be killed by ordinary damage: melee and the disc bring its
// rating down to a floor and no further. At the floor the fight hands the player
// a single button prompt, and pressing it fires the Star Burst as a scripted
// finisher — the special attack the narrator gave in exchange for the thrown-away
// backpack, cashed in as the thing that actually ends the fight.
//
// It is missable. If the window runs out the boss shrugs it off, its rating
// recovers, and the fight resumes: the player has to bring it back to the floor
// and get another prompt. Missing costs time and exposure, not the run.
//
// There is one safety. After MAX_RECOVERS misses the prompt becomes unfailable
// and resolves itself, so a player — or a reviewer — who never presses it cannot
// be trapped in an unwinnable loop. The missable version is the fight; the
// unfailable version is the escape hatch.

// Long enough to read the prompt and react without it becoming a staring contest.
import { clamp01 } from './MathUtils.js';

export const QTE_WINDOW = 4.0;
// The clash, then the line.
export const CLASH_SECONDS = 1.35;
// The recover beat is shorter: a miss should sting and get out of the way, not
// hold the screen as long as a win.
export const RECOVER_SECONDS = 0.7;
export const QTE_SECONDS = QTE_WINDOW + CLASH_SECONDS;

// The final phase, and the rating floor ordinary damage cannot cross. Reaching
// the floor is what arms the prompt.
export const TRIGGER_PHASE = 'desperate';
export const TRIGGER_RATING = 2.4;
// Where the rating springs back to on a miss. Above the floor, so the player has
// real work to do to re-arm the prompt, but not a full reset.
export const RECOVER_TO = 3.6;
// Misses before the prompt stops being missable.
export const MAX_RECOVERS = 2;

// The prompt must name a control the player can actually find.
//
// This read `PRESS [ATTACK] TO END IT` — the internal action id leaking into
// player-facing text. Nothing in the game is called ATTACK: the keyboard hint
// says `F STRIKE`, the touch button is labelled `HIT`, and the pad hint says
// `LB STRIKE`. So the climax of the act asked for a control that appears
// nowhere in the game, and a play-test found the prompt visible and
// unanswerable on both desktop and mobile. F worked the whole time; nothing
// ever said so.
export const ATTACK_LABELS = Object.freeze({
  gamepad: 'LB',
  touch: 'HIT',
  keyboard: 'F',
  pointer: 'F',
});
export const attackLabel = (method) => ATTACK_LABELS[method] ?? ATTACK_LABELS.keyboard;
export const qtePrompt = (method) => `PRESS ${attackLabel(method)} TO END IT`;
export const QTE_CLASH = 'CINEMATIC MOMENT';

export function createCinematicMoment({ forced = false } = {}) {
  return {
    time: 0,
    // 'waiting' until answered or timed out, then 'clashing' (a hit landed) or
    // 'recovered' (missed).
    stage: 'waiting',
    pressed: false,
    // Set at creation when the safety has engaged: this prompt will resolve as a
    // clash even if it is never pressed.
    forced,
    outcome: null,
    resolvedAt: null,
    executed: false,
    spoke: false,
    finished: false,
  };
}

/** True while the prompt is up and an attack press would be caught. */
export const isPrompting = (moment) => moment.stage === 'waiting';

/** 0 to 1 across the answer window, for the draining deadline bar. */
export function promptProgress(moment) {
  if (moment.stage !== 'waiting') return 1;
  return clamp01(moment.time / QTE_WINDOW);
}

/** 0 to 1 across the clash itself. */
export function clashProgress(moment) {
  if (moment.stage !== 'clashing' || moment.resolvedAt === null) return 0;
  return clamp01((moment.time - moment.resolvedAt) / CLASH_SECONDS);
}

function resolve(moment, outcome) {
  moment.stage = outcome === 'recover' ? 'recovered' : 'clashing';
  moment.outcome = outcome;
  moment.resolvedAt = moment.time;
}

/**
 * Answer the prompt. Returns true if this press was the one that resolved it, so
 * the caller knows to spend the input.
 */
export function pressCinematicMoment(moment) {
  if (moment.stage !== 'waiting') return false;
  moment.pressed = true;
  resolve(moment, 'clash');
  return true;
}

export function advanceCinematicMoment(moment, delta) {
  moment.time += delta;
  if (moment.stage === 'waiting' && moment.time >= QTE_WINDOW) {
    // Ran out. Forced prompts land the finisher anyway; ordinary ones are missed
    // and the boss recovers.
    resolve(moment, moment.forced ? 'clash' : 'recover');
  }
  if (moment.stage === 'clashing' && clashProgress(moment) >= 1) moment.finished = true;
  if (moment.stage === 'recovered'
    && moment.time - moment.resolvedAt >= RECOVER_SECONDS) moment.finished = true;
  return moment;
}

export function skipCinematicMoment(moment) {
  // A skip resolves it as a landed finisher: skipping the fight should not leave
  // the boss alive on a recover.
  if (moment.stage === 'waiting') resolve(moment, 'clash');
  moment.time = (moment.resolvedAt ?? 0) + CLASH_SECONDS;
  moment.spoke = true;
  moment.finished = true;
  return moment;
}
