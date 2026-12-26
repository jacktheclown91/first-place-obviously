import { NARRATION_LINES } from './narration-lines.js';
import { NARRATION_AUDIO } from './audio-manifest.js';

// Lines that describe one particular thing, keyed to that thing.
//
// These used to sit in their zone's general pool, so "Fishing got cut" could
// play on the crafting platform and most runs never reached it at all. A line
// listed here is taken out of its pool and plays when the player lands on (or
// destroys) the platform it is about.
//
// `after` lines only play once the platform collapses, and only if the platform's
// own line was spoken this run, because each pair is one joke in two halves.
export const PLATFORM_LINES = Object.freeze({
  'upload-literal': { land: 'NAR_UPLOAD_002' },
  'upload-billboard': { land: 'NAR_THUMB_002' },
  'upload-bridge': { land: 'NAR_DISCOVERY_005' },
  'numbers-one': { land: 'NAR_NUMBER_004' },
  'numbers-lift': { land: 'NAR_NUMBER_003' },
  'numbers-gate-b': { land: 'NAR_NUMBER_005' },
  'vn-dialogue-a': { land: 'NAR_VN_002', choice: 'love' },
  'vn-dialogue-b': { land: 'NAR_VN_004' },
  'trends-sign-a': { land: 'NAR_TREND_002' },
  'trends-idea': { land: 'NAR_TREND_005' },
  'trends-stall-c': { land: 'NAR_TREND_004' },
  'comments-ratio-lift': { land: 'NAR_COMMENTS_003' },
  'scope-crafting': { land: 'NAR_SCOPE_003', after: 'NAR_SCOPE_004' },
  'scope-multiplayer': { land: 'NAR_SCOPE_005' },
  'scope-fishing': { land: 'NAR_SCOPE_006' },
  'scope-dating': { land: 'NAR_SCOPE_007', after: 'NAR_SCOPE_008' },
  'scope-feature-complete': { land: 'NAR_SCOPE_009' },
  'discovery-shelf-b': { land: 'NAR_DISCOVERY_002' },
});

// Act 3 rivals the narrator has an opinion about, spoken as they come into view.
export const RIVAL_LINES = Object.freeze({
  'feed-rival-a': ['NAR_FEED_004'],
  'feed-rival-c': ['NAR_FEED_006', 'NAR_FEED_007'],
});

// Winning a lost rating back.
export const RATING_BACK_LINE = 'NAR_STAR_002';

export const MOMENT_CUE_IDS = Object.freeze(new Set([
  ...Object.values(PLATFORM_LINES).flatMap((entry) => [entry.land, entry.after]).filter(Boolean),
  ...Object.values(RIVAL_LINES).flat(),
  RATING_BACK_LINE,
]));

const CUE_INDEX = new Map(Object.entries(NARRATION_LINES)
  .flatMap(([group, cues]) => cues.map((cue, index) => [cue.id, { cue, group, index }])));

export function findCue(cueId) { return CUE_INDEX.get(cueId) ?? null; }

/** The general pool for a group: everything not tied to one specific moment. */
export function poolFor(group) {
  return (NARRATION_LINES[group] ?? []).filter((cue) => !MOMENT_CUE_IDS.has(cue.id));
}

/**
 * Which of a zone's platforms gets its line repeated on this run.
 *
 * A line nobody has heard always plays. Once a zone is exhausted, one platform
 * per zone speaks and the choice moves on each run, so replays stay talkative
 * without the narrator reading out every sign on the wall again.
 */
export function featuredPlatform(platforms, runNumber) {
  if (!platforms.length) return null;
  const index = ((Number(runNumber) || 0) % platforms.length + platforms.length) % platforms.length;
  return platforms[index].id;
}

// ---- the recordings page ----------------------------------------------------

const SECTIONS = Object.freeze([
  ['The opening', ['start', 'firstStar', 'upload']],
  ['Thumbnails and numbers', ['thumbnails', 'numbers', 'roller']],
  ['The visual novel', ['visual-novel', 'visualNovelChoice']],
  ['Trends and comments', ['trends', 'comments', 'ratio']],
  ['Scope creep', ['scope']],
  ['Discovery', ['discovery', 'pin', 'refresh']],
  ['While you were climbing', ['flood', 'hit', 'combo', 'idle', 'ghost']],
  ['First place, and defending it', ['final', 'votingStart', 'recount', 'audienceHit']],
  ['The Trending Feed', ['feed', 'feedPowerup', 'feedCombat', 'feedRanged', 'feedEdge']],
  ['The crafting update', ['packOffer', 'sliceRecipe', 'craftAxe', 'doorRefusal', 'doorDelete', 'doorGone',
    'coldOpenOneMore', 'coldOpenRelent', 'packDiscard', 'coldOpenOffer']],
  ['Cinematic story mode', ['storyChapter', 'storyLore', 'storyBossIntro', 'storyPhase', 'storyQte', 'dungeonQuiet']],
  ['The good one', ['boss', 'bossShield', 'bossShieldBreak', 'bossFirstBurst', 'axeBlame', 'vnReunionLove',
    'vnReunionAverage', 'vnReunionSkip', 'vnReunionClose', 'bossDesperate', 'bossNearDeath', 'bossFinisherPrompt', 'bossDown']],
  ['How it ended', ['endingWon', 'endingHold', 'endingTwist', 'resultBest', 'resultNormal']],
]);

/** Every recorded line, in the order a run meets them. */
export const RECORDING_SECTIONS = Object.freeze(SECTIONS.map(([title, groups]) => Object.freeze({
  title,
  cues: Object.freeze(groups.flatMap((group) => NARRATION_LINES[group] ?? []).filter((cue) => NARRATION_AUDIO[cue.id])),
})));

export const RECORDING_TOTAL = RECORDING_SECTIONS.reduce((total, section) => total + section.cues.length, 0);

/**
 * Saves from before the recordings page kept a cursor per group but not which
 * lines had been spoken. Every line a cursor has moved past was heard.
 */
export function heardFromCursors(cursors = {}) {
  return Object.entries(cursors ?? {}).flatMap(([group, cursor]) => (
    (NARRATION_LINES[group] ?? []).slice(0, Math.max(0, Number(cursor) || 0)).map((cue) => cue.id)
  ));
}
