import { createLevel, getZoneForY, getZoneStartY, getWorldBottomTriggerY } from './LevelData.js';
import { PlayerController } from './PlayerController.js';
import { ScoreSystem } from './ScoreSystem.js';
import { SubmissionFlood } from './SubmissionFlood.js';
import { RatingsRecount } from './RatingsRecount.js';
import { NarrationDirector, SCRIPT_GAP_SECONDS } from './NarrationDirector.js';
import { GameRenderer } from '../render/GameRenderer.js';
import { getRunMode } from './RunModes.js';
import { JamBoard } from './JamBoard.js';
import { dayKey, recordDaily } from './DailyJam.js';
import {
  PLATFORM_LINES, RIVAL_LINES, RATING_BACK_LINE, featuredPlatform, heardFromCursors,
} from '../data/narration-landmarks.js';
import { CLIMB_GHOST } from '../save/GhostStore.js';
import { applyVnOutcome, vnOutcome } from './VisualNovelOutcomes.js';
import { VnCompanion } from './VnCompanion.js';
import { RearrangeScene } from './RearrangeScene.js';
import { ColdOpenScene, STAR_REST_X, STAR_REST_Y, DUNGEON_FLOOR_Y, COLD_OPEN_BEATS } from './ColdOpenScene.js';
import { RefusalScene, REFUSAL_BEATS, REFUSAL_TRIGGER_X } from './RefusalScene.js';
import { EndingScene } from './EndingScene.js';
import {
  createUpdateSlice, SLICE_GROUND_Y, BENCH_X, CRAFT_X, HARVEST,
  AXE_COST, AXE_COST_LABEL, canCraftAxe,
} from './UpdateSlice.js';
import { PackIntroScene, PACK_INTRO_BEATS } from './PackIntroScene.js';
import {
  Letterbox, CardQueue, ENABLE_CARDS, CHAPTERS,
  BOSS_INTRO_SECONDS, BOSS_REVEAL_AT, PHASE_CARDS, PHASE_CARD_SECONDS,
} from './StoryMode.js';
import { IMPACT_AT } from '../render/RiggedCharacterRenderer.js';
import {
  createDoorScene, advanceDoorScene, skipDoorScene, isPointing, DOOR_BEATS,
} from './DoorScene.js';
import {
  createAxeBlame, advanceAxeBlame, AXE_BLAME_BEATS, AXE_TAUNT,
} from './AxeBlameScene.js';
import {
  createCinematicMoment, advanceCinematicMoment, pressCinematicMoment,
  isPrompting, clashProgress, TRIGGER_PHASE, TRIGGER_RATING,
  RECOVER_TO, MAX_RECOVERS,
} from './CinematicMoment.js';
// Ordinary damage cannot take the boss below this; only the finisher can. It is
// the same value the finisher prompt arms at.
export const FINISHER_FLOOR = TRIGGER_RATING;
import {
  createVnReunion, advanceVnReunion, skipVnReunion, reunionCompanion,
  reunionBubbles, isBaffled, VN_REUNION_BEATS,
} from './VnReunionScene.js';

// Which swing animation each material calls for. The pick and the pull share a
// pose; the tree and the rock do not.
const WORK_ANIMATION = Object.freeze({
  tree: 'chop', rock: 'mine',
  berry: 'pick', grass: 'pick', branch: 'pick', pebble: 'pick',
});
import {
  createBossArena, currentPhase, PHASES, TAUNTS, ARENA_FLOOR_Y,
  BURST_PER_HIT, BURST_DECAY_PER_SECOND, SHIELD_DISC_HITS,
} from './BossArena.js';
import {
  createFeedLevel, gateIsOpen, feedFinishX, feedProgress, BOOMERANG_RANGE, BOOMERANG_SPEED,
  FEED_SCROLL_SPEED, FEED_START_X, FEED_EDGE_GRACE, FEED_EDGE_WINDOW, PROJECTILE_SPEED, FEED_LENGTH,
} from './FeedLevel.js';

const COLLAPSE_TYPES = new Set(['collapse-interpretation', 'feature-collapse', 'feature-stamp', 'comment-deleted']);
export const VOTING_PAR_TIME = 44;
// Hazards knock the player downward and let them fall past a ledge or two, so a
// hit costs progress instead of granting a free boost up the climb.
export const HAZARD_KNOCKDOWN_VELOCITY = 300;
export const HAZARD_FALL_THROUGH_SECONDS = 0.45;
// How far the ratings recount is pushed back when it catches the player. Small
// on purpose: being caught must cost more than it relieves.
export const VOTING_CAUGHT_REPRIEVE = 300;
// Placement recorded when the descent is lost outright.
export const SURRENDERED_RANK = 1061;
// A win is held on the character for this long before the results dialog covers
// the screen, so the celebration is actually seen.
export const VICTORY_HOLD_SECONDS = 1.9;
// A dash that connects strikes with extra reach: the one combat verb the
// Trending Feed adds on top of everything the player already knows.
export const DASH_STRIKE_REACH = 54;
// Placement decays gradually once the descent runs past par. The old formula
// used the elapsed seconds as the rank outright, so finishing one second late
// dropped the player from #1 to #83 and every completed-but-slow run read as a
// failure. Losing roughly one place per four seconds keeps a slow finish a
// finish, and the floor stops a very slow run reading as total collapse.
export const VOTING_SECONDS_PER_PLACE = 4;
export const VOTING_RANK_FLOOR = 25;

// Shared by the live projection and the final result so the number the player
// watches during the descent is the number they are awarded.
export function votingRankForTime(seconds) {
  const overrun = Math.max(0, Number(seconds) - VOTING_PAR_TIME);
  if (overrun <= 0) return 1;
  return Math.min(VOTING_RANK_FLOOR, 1 + Math.ceil(overrun / VOTING_SECONDS_PER_PLACE));
}
// Distance a cleared rival shoves the ratings recount back up. Deliberately
// small: about two seconds of descent at the bar's 92px/s, so clearing rivals is
// a tactic rather than a way to stop the race.
export const CONTESTANT_PUSHBACK = 184;
// How far a swing reaches past the player's own body.
export const ATTACK_REACH = 26;

// Act completion awards.
//
// Acts 1 and 2 are dense with stars — 61 on the climb and 31 on the descent, each
// worth (100 + bonus) x multiplier — while Acts 3 and 4 have no collectibles at
// all. Left alone that made the two newest acts worth about 4% of a full run
// between them, so finishing the game scored barely more than stopping halfway.
//
// These awards are sized against act duration rather than made equal: the climb
// is the longest act and should still dominate, but every act has to be worth
// playing. Modelled contribution after tuning is roughly 42/25/17/16.
export const ACT_RATING_BONUS = 2000;
export const FEED_RIVAL_SCORE = 2500;
export const FEED_ADVERT_SCORE = 1000;
export const FEED_COMPLETE_SCORE = 20000;
export const FEED_TIME_BONUS_BASE = 14000;
export const BOSS_DAMAGE_SCORE = 1500;
export const BOSS_PHASE_SCORE = 5000;
export const BOSS_CLEARED_SCORE = 22000;
export const BOSS_COMPLETE_SCORE = 8000;
export const BOSS_TIME_BONUS_BASE = 12000;
export const BURST_UNLOCK_SCORE = 2000;
export const GATHER_SCORE = 250;
// Collect this many stars and a rating comes back. At full ratings the same
// milestone pays points instead, so stars are never worthless.
export const STARS_PER_RATING = 15;
export const SPARE_STARS_SCORE = 1500;
// A first-time climber gets a longer lead until they have reached the top once.
export const FIRST_CLIMB_LEASH = 1.5;
const REMIX_TITLE_OVERRIDES = Object.freeze({
  'upload-start': 'UPLOAD FLOOR 2: THE FLOORENING',
  'numbers-lift': 'PROGRESS: REMASTERED',
  'vn-choice-right': 'THIS COUNTS AS A SEQUEL',
  'trends-stall-c': 'SAME, BUT MORE UPWARD',
  'scope-roadmap': 'ROADMAP 2: STILL NOT BINDING',
  'comments-reply-a': 'SEE 4,001 MORE REPLIES: SEASON 2',
});

export class GameSession {
  constructor({ canvas, input, ui, saves, startZone = 'upload', mode = 'clean', events, resumeState = null, settings = {}, ghosts = null, votingOnly = false }) {
    this.level = createLevel();
    this.input = input;
    this.ui = ui;
    this.saves = saves;
    this.events = events;
    this.mode = resumeState?.assisted ? 'practice' : mode;
    this.modeConfig = getRunMode(this.mode);
    this.practice = this.modeConfig.practice;
    this.applyModeOverrides();
    this.settings = settings;
    this.ghosts = ghosts;
    this.votingOnly = votingOnly;
    this.startZone = startZone;
    const start = this.findStart(startZone, resumeState);
    this.player = new PlayerController({ startX: start.x, startY: start.y });
    this.applyPlayerTuning();
    this.player.ratings = resumeState?.ratings ? Math.max(1, Number(resumeState.ratings)) : this.modeConfig.ratings;
    this.score = new ScoreSystem(resumeState?.scoreState, this.modeConfig);
    this.board = new JamBoard(this.score.score);
    this.dailyKey = this.mode === 'daily' ? dayKey() : null;
    this.flood = this.createFlood(start.y);
    this.renderer = new GameRenderer(canvas);
    this.cameraY = Math.max(0, start.y - 500);
    this.cameraX = 0;
    this.time = Number(resumeState?.elapsed ?? 0);
    // Monotonic clock for narration pacing, independent of the scored run time.
    this.narrationClock = 0;
    // While positive, the player falls through platforms after a hazard hit.
    this.hazardFallTimer = 0;
    // Set while a win is being celebrated before its results dialog opens.
    this.victoryHold = null;
    // Ratings knocked loose by a hit, animated falling away off screen.
    this.lostStars = [];
    this.runStartY = start.y;
    // The starting zone's intro waits until the player has actually climbed, so
    // a run opens on a single line instead of two back to back.
    this.startZoneIntroPending = !votingOnly;
    this.idleTime = 0;
    this.idleFloodTriggered = false;
    this.lastActivityPosition = { x: this.player.x, y: this.player.y };
    this.lastCheckpoint = { x: start.x, y: start.y, platformId: resumeState?.checkpoint?.platformId ?? start.platformId };
    this.currentZone = getZoneForY(start.y).id;
    this.finished = false;
    this.phase = votingOnly ? 'voting' : 'climb';
    this.result = null;
    this.climbResultFrozen = null;
    this.votingTime = 0;
    this.votingStars = 0;
    this.defenseBonus = 0;
    this.contestantsDefeated = 0;
    this.combatUnlockBubbleSeconds = 0;
    this.projectedRank = 1;
    this.descentCheckpoint = { x: start.x, y: start.y, platformId: start.platformId };
    this.recount = votingOnly ? new RatingsRecount(start.y) : null;
    this.completedZones = new Set(resumeState?.completedZones ?? []);
    this.sortPins = new Set(resumeState?.sortPins ?? []);
    if ((this.practice && startZone === 'final') || votingOnly) this.sortPins = new Set(['sort-a', 'sort-b', 'sort-c']);
    this.level.sortPins = this.sortPins;
    this.level.vnChoice = resumeState?.vnChoice ?? null;
    // A resumed save keeps the consequences of the answer already given.
    if (this.level.vnChoice) applyVnOutcome(this.level, this.level.vnChoice);
    this.companion = null;
    // A save resumed inside the office still has the companion it earned. Past
    // the Trend District border the relationship is already over, so it is not
    // restored anywhere else.
    if (!votingOnly && this.level.vnChoice && this.currentZone === 'visual-novel') this.spawnCompanion();
    this.level.sortPhase = Number(resumeState?.sortPhase ?? 0);
    this.trendGateScored = Boolean(resumeState?.trendGateScored);
    this.lastPersistAt = this.time;
    this.renderAccumulator = 0;
    this.hudAccumulator = 0;
    this.floodWarned = false;
    this.hitGrace = 0;
    this.ghostRecording = [];
    this.nextGhostSampleAt = 0;
    // Played back in every mode, including Practice, Judge and Season 2. The
    // ghost used to be gated on `competitive` AND keyed to the current mode, so
    // three of the six modes raced nothing at all — and the trace is worth
    // watching whatever you are playing.
    this.ghostData = this.settings.showLocalGhost !== false && !this.settings.reducedMotion
      ? this.ghosts?.load(CLIMB_GHOST) ?? null
      : null;
    this.ghostPlayback = null;
    this.ghostAheadTime = 0;
    this.ghostNarrated = false;
    this.narration = new NarrationDirector({
      onLine: (line) => { this.ui.setNarration(line); this.rememberNarrationVariants(line); },
      onPreload: (ids) => this.events.emit('audio:narration-preload', { ids }),
      indexes: this.saves?.state?.game?.narrationVariants ?? null,
    });
    this.narration.setContext(this.currentZone);
    this.beginNarrationRun();
    // Act 4's cinematic framing. Owned by the session rather than by a scene
    // because the bars outlive any single scene: they carry from the rejection
    // into the boss fight, and they have to answer to whoever holds control.
    this.letterbox = new Letterbox();
    this.cards = new CardQueue();
    for (const id of resumeState?.collectedStars ?? []) {
      const star = this.level.stars.find((item) => item.id === id);
      if (star) star.collected = true;
    }
    // The finisher prompt names a control, and which control depends on how the
    // player is playing. Tracked here so the renderer does not have to reach
    // into the DOM for it.
    this.inputMethod = 'keyboard';
    this.unsubscribers = [
      events.on('input:action', ({ action }) => this.handleAction(action)),
      events.on('input:method', ({ method }) => { this.inputMethod = method; }),
      events.on('audio:narration-start', ({ id, seconds }) => this.narration.audioStarted(id, seconds, this.narrationClock)),
      events.on('audio:narration-end', ({ id }) => this.narration.audioEnded(id, this.narrationClock)),
      events.on('audio:narration-failed', ({ id }) => this.narration.audioFailed(id, this.narrationClock)),
    ];
    if (votingOnly) {
      this.initializeVotingFromMenu();
    } else {
      // A run opens on exactly one line. The starting zone's own intro is held
      // back until the player has climbed a little way into it.
      this.queueOpeningLine();
      this.events.emit('audio:zone', { zone: this.currentZone });
      if (this.modeConfig.theme) this.ui.showZoneBanner(this.modeConfig.theme.name);
    }
    this.ui.updateGameHud(this.snapshot());
    if (!votingOnly && this.currentZone === 'visual-novel' && !this.level.vnChoice) {
      // Practice can begin directly in the office. Queue its actual zone cue now;
      // waiting for 400px of movement would deadlock behind the choice overlay.
      this.startZoneIntroPending = false;
      this.prepareVisualNovelNarration();
      this.queueClimbZoneIntro('visual-novel');
      this.ui.document.defaultView.setTimeout(() => this.ui.openVisualNovelChoice(), 350);
    }
  }

  applyPlayerTuning() {
    Object.assign(this.player.tuning, this.modeConfig.player ?? {});
  }

  createFlood(startY) {
    const climbedBefore = Number(this.saves?.state?.game?.completions ?? 0)
      + Number(this.saves?.state?.game?.ratedCompletions ?? 0) > 0;
    const flood = new SubmissionFlood(startY, { leashScale: climbedBefore ? 1 : FIRST_CLIMB_LEASH });
    flood.baseline *= Number(this.modeConfig.floodMultiplier ?? 1);
    flood.speed = flood.baseline;
    return flood;
  }

  queueOpeningLine() {
    const opening = {
      once: true,
      scope: 'climb',
      kind: 'opening',
      expiresIn: 12,
      replaceKey: 'climb-opening',
    };
    if (this.mode === 'daily') this.narration.enqueue('dailyTheme', opening);
    else this.narration.enqueue('start', opening);
  }

  // ---- lines tied to one particular thing ----------------------------------

  /** Loads what has been heard and picks this run's repeat for each zone. */
  beginNarrationRun() {
    const game = this.saves?.state?.game;
    this.heardLines = new Set(game?.heardLines ?? heardFromCursors(game?.narrationVariants));
    this.spokenPlatforms = new Set();
    this.spokenRivals = new Set();
    const run = Number(game?.narrationRuns ?? 0);
    if (game && !this.votingOnly) game.narrationRuns = run + 1;
    const byZone = new Map();
    for (const platform of this.level.platforms) {
      if (!PLATFORM_LINES[platform.id]) continue;
      if (!byZone.has(platform.zone)) byZone.set(platform.zone, []);
      byZone.get(platform.zone).push(platform);
    }
    this.featuredPlatforms = new Set([...byZone.values()].map((list) => featuredPlatform(list, run)));
  }

  speakPlatform(platform) {
    const entry = PLATFORM_LINES[platform.id];
    if (!entry || this.spokenPlatforms.has(platform.id)) return false;
    if (entry.choice && this.level.vnChoice !== entry.choice) return false;
    const fresh = !this.heardLines.has(entry.land) || (entry.after && !this.heardLines.has(entry.after));
    if (!fresh && !this.featuredPlatforms.has(platform.id)) return false;
    if (!this.narration.playMoment(entry.land, { context: this.currentZone })) return false;
    this.spokenPlatforms.add(platform.id);
    return true;
  }

  speakPlatformCollapse(platform) {
    const entry = PLATFORM_LINES[platform.id];
    if (!entry?.after || !this.narration.seen.has(entry.land)) return false;
    return this.narration.playMoment(entry.after, { context: this.currentZone, replaceKey: null, expiresIn: 6 });
  }

  speakRival(rival) {
    const lines = RIVAL_LINES[rival.id];
    if (!lines || this.spokenRivals.has(rival.id)) return false;
    this.spokenRivals.add(rival.id);
    const run = Number(this.saves?.state?.game?.narrationRuns ?? 0);
    const line = lines.find((id) => !this.heardLines.has(id)) ?? lines[run % lines.length];
    return this.narration.playMoment(line, { expiresIn: 6, replaceKey: 'rival' });
  }

  // ---- stars buy ratings back ----------------------------------------------

  checkRatingBack() {
    if (this.score.stars % STARS_PER_RATING !== 0) return false;
    const x = this.player.x;
    const y = this.player.y - this.cameraY - 30;
    if (this.player.ratings < this.modeConfig.ratings) {
      this.player.ratings += 1;
      this.ui.showFloatingScore('RATING BACK ★', x - this.cameraX, y);
      this.events.emit('audio:play', { name: 'win' });
      this.narration.playMoment(RATING_BACK_LINE, { expiresIn: 8, replaceKey: null });
      return true;
    }
    this.score.addEvent('spare-stars', SPARE_STARS_SCORE);
    this.ui.showFloatingScore(`${STARS_PER_RATING} STARS +${SPARE_STARS_SCORE}`, x - this.cameraX, y);
    return false;
  }

  // ---- the rest of the jam --------------------------------------------------

  updateBoard() {
    if (this.finished || this.phase === 'summit' || this.cinematicOwnsControl) return;
    const passed = this.board.update(this.score.score);
    if (!passed) return;
    this.ui.showBoardPass?.(passed);
    this.events.emit('audio:play', { name: 'stamp' });
    // Act 4 is scripted end to end and has no room for a remark about points.
    if (!['climb', 'feed'].includes(this.phase)) return;
    if (passed.top) this.narration.play('boardTop', { now: this.narrationClock, once: true });
    else if (this.board.passedThisRun >= 2) this.narration.play('overtake', { now: this.narrationClock, once: true });
  }

  applyModeOverrides() {
    if (this.mode !== 'remix') return;
    for (const platform of this.level.platforms) {
      if (REMIX_TITLE_OVERRIDES[platform.id]) platform.title = REMIX_TITLE_OVERRIDES[platform.id];
    }
  }

  findStart(zoneId, resumeState) {
    if (resumeState?.checkpoint?.y && resumeState?.checkpoint?.x) {
      return { x: Number(resumeState.checkpoint.x), y: Number(resumeState.checkpoint.y), platformId: resumeState.checkpoint.platformId ?? null };
    }
    const requestedY = getZoneStartY(zoneId);
    const platform = this.level.platforms
      .filter((item) => item.zone === zoneId && item.active !== false)
      .sort((a, b) => Math.abs(a.y - requestedY) - Math.abs(b.y - requestedY))[0];
    return {
      x: platform ? platform.x + Math.min(170, platform.width * 0.35) : 330,
      y: platform ? platform.y - 84 : requestedY,
      platformId: platform?.id ?? null,
    };
  }

  destroy() {
    // Leaving a run must not let a line keep speaking over the menu, or leave
    // the music ducked with nothing to duck under.
    this.narration.reset();
    this.events.emit('audio:narration-stop');
    for (const unsubscribe of this.unsubscribers) unsubscribe?.();
  }

  applySettings(nextSettings = {}) {
    this.settings = { ...this.settings, ...nextSettings };
    if (this.settings.reducedMotion || this.settings.showLocalGhost === false) {
      this.ghostData = null;
      this.ghostPlayback = null;
    } else if (!this.ghostData) {
      this.ghostData = this.ghosts?.load(CLIMB_GHOST) ?? null;
    }
  }


  stopNarrationAudio(id) {
    if (!id) return;
    this.events.emit('audio:narration-stop');
    // Subtitle-only cues have no AudioManager voice to emit an end event. End
    // the matching UI line explicitly so a cancelled stale cue disappears now.
    this.events.emit('audio:narration-end', { id, stopped: true, source: 'director-context' });
  }

  queueClimbZoneIntro(zone) {
    return this.narration.enqueue(zone, {
      once: true,
      context: zone,
      scope: 'climb',
      kind: 'zone-intro',
      expiresIn: 10,
      replaceKey: 'climb-zone-intro',
    });
  }

  queueClimbReaction(group, { once = false, priority = false, expiresIn = 5, replaceKey = null } = {}) {
    const options = {
      once,
      context: this.currentZone,
      scope: 'climb',
      kind: 'reaction',
      expiresIn,
      replaceKey,
    };
    if (priority) return this.narration.play(group, { ...options, now: this.narrationClock, priority: true });
    return this.narration.enqueue(group, options);
  }

  prepareVisualNovelNarration() {
    // The choice scene is a context boundary. Old upload/thumbnail/number jokes
    // are no longer true once the player is standing in the office, so discard
    // them instead of letting the queue narrate history over the conversation.
    this.narration.clearQueue((entry) => entry.scope === 'climb' && !entry.critical);
    const interrupted = this.narration.cancelCurrent(
      (line) => line.scope === 'climb' && !line.critical,
    );
    this.stopNarrationAudio(interrupted);
    this.narration.setContext('visual-novel');
  }

  enterClimbNarrationZone(zone, previous) {
    if (zone === 'visual-novel') {
      this.prepareVisualNovelNarration();
      return;
    }
    // A response to the Visual Novel choice belongs to the completed choice and
    // may finish while the bounce carries the player into Trend District. Do not
    // cut an already-started office line; only discard an intro that never began.
    const interrupted = this.narration.setContext(zone, {
      interruptStale: previous !== 'visual-novel',
    });
    this.stopNarrationAudio(interrupted);
  }

  /**
   * Scripted scenes may only be skipped outside a ranked run.
   *
   * Ranked mode preserves the authored first viewing. Practice and Judge keep
   * the skip because a reviewer or rehearsal run should not be made to repeat
   * every scripted beat. Boss deaths are handled separately by restartBoss():
   * they return to the fight checkpoint rather than replaying Act 4.
   *
   * Every skip site still swallows its input. Gating the skip without keeping
   * the return would drop an `interact` through to `gatherNearby()` in the
   * middle of a cutscene.
   */
  get canSkipCinematics() { return !this.modeConfig.competitive; }

  get cinematicOwnsControl() {
    if (this.phase === 'rearrange' || this.feedTutorial) return true;
    if (this.phase === 'update' && (this.packIntro || this.doorScene || this.refusalScene)) return true;
    if (this.phase === 'prologue' && this.coldOpen && !this.coldOpen.interactive) return true;
    if (this.phase === 'boss' && (this.bossIntro || this.axeBlame || this.vnReunion || this.cinematicMoment)) return true;
    return this.phase === 'ending' && Boolean(this.ending);
  }

  handleAction(action) {
    if (this.finished) return;

    // Cutscenes own their controls before ordinary jump/dash/attack bindings are
    // considered. Previously confirm triggered a jump and dash could buffer into
    // Act 4 before the scene-specific branch ever saw the input.
    if (this.phase === 'rearrange') {
      if (this.canSkipCinematics) this.skipRearrange();
      return;
    }
    if (this.feedTutorial) return;

    if ((action === 'interact' || action === 'confirm') && this.phase === 'ending' && this.ending) {
      if (this.canSkipCinematics) this.ending.skip();
      return;
    }
    if ((action === 'interact' || action === 'confirm') && this.phase === 'update' && this.packIntro) {
      if (this.canSkipCinematics) this.packIntro.skip();
      return;
    }
    if ((action === 'interact' || action === 'confirm') && this.phase === 'update' && this.doorScene) {
      if (this.canSkipCinematics) this.skipDoor();
      return;
    }
    if ((action === 'interact' || action === 'confirm') && this.phase === 'update' && this.refusalScene) {
      if (this.canSkipCinematics) this.skipRefusal();
      return;
    }
    if ((action === 'interact' || action === 'confirm') && this.phase === 'prologue' && this.coldOpen && !this.coldOpen.interactive) {
      if (this.canSkipCinematics) this.coldOpen.skip();
      return;
    }
    if ((action === 'interact' || action === 'confirm') && this.vnReunion) {
      if (this.canSkipCinematics) skipVnReunion(this.vnReunion);
      return;
    }
    // The finisher prompt is the one cinematic that accepts an attack.
    if (action === 'attack' && this.cinematicMoment && pressCinematicMoment(this.cinematicMoment)) {
      this.events.emit('audio:play', { name: 'dash' });
      return;
    }
    if (this.cinematicOwnsControl) return;

    if (action === 'jump' || action === 'confirm') {
      this.resetIdlePressure();
      this.player.requestJump(this.touchAssist);
      this.events.emit('audio:play', { name: 'jump' });
    }
    if (action === 'dash' && this.player.requestDash(this.input.getHorizontal())) {
      this.resetIdlePressure();
      this.ui.pulseHud('dash');
      this.events.emit('audio:play', { name: 'dash' });
    }

    const ATTACK_PHASES = ['voting', 'feed', 'boss'];
    if (action === 'attack' && ATTACK_PHASES.includes(this.phase) && this.player.requestAttack()) {
      this.events.emit('audio:play', { name: 'drag' });
      if (this.phase === 'feed' || this.phase === 'boss') this.throwBoomerang();
    }
    if (action === 'restart') this.restart();
    if (action === 'interact' && this.phase === 'update') {
      if (this.tryCraftAxe()) return;
      this.gatherNearby();
      return;
    }
    if (action === 'interact' && this.currentZone === 'visual-novel' && !this.level.vnChoice) {
      this.ui.openVisualNovelChoice();
    }
  }

  resetIdlePressure() {
    this.idleTime = 0;
    this.idleFloodTriggered = false;
    this.lastActivityPosition = { x: this.player.x, y: this.player.y };
  }

  initializeVotingFromMenu() {
    const game = this.saves.state?.game ?? {};
    this.climbResultFrozen = {
      won: true, isBest: false, isBestScore: false, isBestTime: false,
      score: Number(game.lastScore ?? game.bestScore ?? 0), time: Number(game.lastTime ?? game.bestTime ?? 0),
      multiplier: Number(game.highestMultiplier ?? 1), stars: Number(game.lastStars ?? 0), nearMisses: Number(game.lastNearMisses ?? 0),
      hits: Number(game.lastHits ?? 0), ratings: 3, practice: false, mode: game.lastCompetitiveMode === 'rated' ? 'rated' : 'clean',
    };
    this.startVotingPeriod({ fromMenu: true });
  }

  prepareVotingWorld() {
    this.sortPins = new Set(['sort-a', 'sort-b', 'sort-c']);
    this.level.sortPins = this.sortPins;
    let rebuildIndex = 0;
    for (const platform of this.level.platforms) {
      if (platform.requiresPin) platform.active = true;
      if (platform.zone === 'final') platform.active = true;
      if (platform.type === 'ratio-lift') {
        platform.ratioFlipped = true;
        platform.ratioOffset = 0;
        platform.title = '▲ 48 / ▼ 12';
      }
      if (!COLLAPSE_TYPES.has(platform.type)) continue;
      platform.active = false;
      platform.collapseTimer = null;
      platform.respawnTimer = null;
      platform.votingReassemblyTimer = 1.2 + rebuildIndex * 0.72;
      platform.votingReassembled = false;
      rebuildIndex += 1;
    }
  }

  startVotingPeriod({ fromMenu = false } = {}) {
    if (!fromMenu && this.phase !== 'summit') return;
    this.phase = 'voting';
    this.finished = false;
    this.result = null;
    this.votingTime = 0;
    this.votingStars = 0;
    this.defenseBonus = 0;
    this.projectedRank = 1;
    this.ghostPlayback = null;
    // The descent has recorded and saved a ghost for a long time, and never
    // loaded one back, so it could not be raced. Setting this to null was the
    // whole reason a saved descent ghost was invisible.
    this.ghostData = this.settings.showLocalGhost !== false && !this.settings.reducedMotion
      ? this.ghosts?.load('voting') ?? null
      : null;
    this.ghostAheadTime = 0;
    this.ghostNarrated = false;
    this.ui.closeOverlay();
    this.ui.clearInteraction();
    const approach = this.level.platforms.find((platform) => platform.id === 'final-approach');
    const startX = approach ? approach.x + Math.min(170, approach.width * 0.35) : 620;
    const startY = approach ? approach.y - 84 : 410;
    this.player.respawn(startX, startY);
    this.player.ratings = Math.max(1, Number(this.climbResultFrozen?.ratings ?? 3));
    this.currentZone = 'final';
    this.descentCheckpoint = { x: startX, y: startY, platformId: approach?.id ?? null };
    this.recount = new RatingsRecount(startY);
    this.actStartScore = this.score.score;
    this.ghostRecording = [];
    this.nextGhostSampleAt = 0;
    this.prepareVotingWorld();
    this.cameraY = Math.max(0, startY - 150);
    // Rivals only exist here, so the control is taught at the moment it unlocks
    // rather than relying on a line of small text in the corner.
    this.combatUnlockBubbleSeconds = 4.6;
    this.ui.showCombatUnlock?.();
    this.narration.enqueue('votingStart', { once: true, keep: true });
    this.events.emit('audio:zone', { zone: 'final' });
  }

  declineVotingPeriod() {
    if (this.phase !== 'summit' || !this.climbResultFrozen) return;
    this.phase = 'complete';
    this.finished = true;
    this.result = this.climbResultFrozen;
    this.ui.closeOverlay();
    this.events.emit('audio:play', { name: 'win' });
    this.ui.showResults(this.result);
  }

  // Losing the final act returns the player to the top of that act, not the top
  // of the game. `restart()` below was written when the climb was the only act,
  // and it rebuilds Act 1 unconditionally — so a play-test that died at the boss
  // was sent back to Upload having lost four acts of progress. Winning still
  // restarts the whole run, which is the right shape for a high-score game.
  restartBoss() {
    const checkpoint = this.bossEntryCheckpoint;
    if (!checkpoint) return false;
    this.events.emit('audio:narration-stop');
    this.narration.reset();
    this.score = new ScoreSystem(checkpoint.scoreState, this.modeConfig);
    this.player.ratings = Math.max(1, Number(checkpoint.ratings) || this.modeConfig.ratings);
    this.hasStarBurst = checkpoint.hasStarBurst !== false;
    this.hasBoomerang = checkpoint.hasBoomerang !== false;
    if (checkpoint.vnChoice !== undefined) this.level.vnChoice = checkpoint.vnChoice;
    this.hitGrace = 0;
    this.lostStars.length = 0;
    this.finished = false;
    this.result = null;
    this.startBossAct({ retry: true });
    this.ui.closeOverlay();
    this.persistRun();
    return true;
  }

  restartAct4() {
    // Roll the run score back to the act's entry total. Without this a player
    // could bank Act 4's points, die, retry, and bank them again on a ranked
    // run. The snapshot round-trips through ScoreSystem's own serialisation
    // rather than a hand-copied number.
    this.score = new ScoreSystem(this.act4EntryScore, this.modeConfig);
    this.player.ratings = this.modeConfig.ratings;
    this.hitGrace = 0;
    this.ghostRecording = []; this.nextGhostSampleAt = 0; this.ghostPlayback = null; this.ghostAheadTime = 0; this.ghostNarrated = false;
    this.startUpdateSlice();
    this.ui.closeOverlay();
    this.persistRun();
  }

  restart() {
    // A boss loss retries the fight itself. The pre-boss fake update and its
    // cinematics have already been completed and are not a death penalty.
    if (this.result?.boss && this.result.won === false && this.bossEntryCheckpoint) {
      this.restartBoss();
      return;
    }
    // A loss before the boss still retries Act 4 from its own entry.
    const ACT4_PHASES = ['update', 'prologue'];
    const lostInAct4 = ACT4_PHASES.includes(this.phase);
    // The guard on the snapshot keeps direct-entry routes that never ran the
    // update slice (judge access straight to the fight) on the old behaviour
    // rather than retrying into a slice they never played.
    if (lostInAct4 && this.act4EntryScore) { this.restartAct4(); return; }
    const start = this.findStart(this.startZone, null);
    this.level = createLevel();
    this.applyModeOverrides();
    this.player = new PlayerController({ startX: start.x, startY: start.y });
    this.applyPlayerTuning();
    this.player.ratings = this.modeConfig.ratings;
    this.score = new ScoreSystem(null, this.modeConfig);
    this.board = new JamBoard();
    this.flood = this.createFlood(start.y);
    this.cameraX = 0;
    this.companion = null;
    this.feedSpoke = null;
    this.floodWarned = false;
    this.cameraY = Math.max(0, start.y - 500);
    this.time = 0;
    this.hazardFallTimer = 0;
    this.runStartY = start.y;
    this.startZoneIntroPending = true;
    this.idleTime = 0;
    this.idleFloodTriggered = false;
    this.lastActivityPosition = { x: this.player.x, y: this.player.y };
    this.lastCheckpoint = { x: start.x, y: start.y, platformId: start.platformId };
    this.currentZone = getZoneForY(start.y).id;
    this.completedZones.clear();
    this.sortPins.clear();
    this.level.sortPins = this.sortPins;
    this.trendGateScored = false;
    this.finished = false;
    this.phase = 'climb';
    this.climbResultFrozen = null;
    this.votingTime = 0; this.votingStars = 0; this.defenseBonus = 0; this.projectedRank = 1; this.recount = null;
    this.hitGrace = 0;
    this.ghostRecording = []; this.nextGhostSampleAt = 0; this.ghostPlayback = null; this.ghostAheadTime = 0; this.ghostNarrated = false;
    this.ui.closeOverlay();
    this.events.emit('audio:narration-stop');
    this.narration.beginRun();
    this.narration.setContext(this.currentZone);
    this.beginNarrationRun();
    this.queueOpeningLine();
    this.events.emit('audio:zone', { zone: this.currentZone });
    this.persistRun();
  }

  update(delta) {
    this.updateBoard();
    if (this.victoryHold) {
      this.victoryHold.seconds -= delta;
      // Real geometry, or the character falls through the world mid-celebration.
      // Act 3 celebrates in the feed. It used to be handed the climb's platforms
      // and camera here, so winning dropped the player out of a black screen.
      const inFeed = Boolean(this.result?.feed);
      if (inFeed) this.phase = 'feed';
      const ground = inFeed ? this.feedCollidables()
        : this.level.platforms.filter((p) => p.active !== false && p.collisionEnabled !== false);
      this.player.update(delta, { horizontal: 0 }, ground);
      this.updateLostStars(delta);
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      if (inFeed) this.phase = 'complete';
      if (this.victoryHold.seconds <= 0) {
        const complete = this.victoryHold.complete;
        this.victoryHold = null;
        complete();
      }
      return;
    }
    if (this.finished) return;
    // The Act 2 to Act 3 rearrangement: no simulation, no input, no collision.
    // It runs on wall time and hands over to the feed when it lands.
    if (this.phase === 'rearrange') {
      this.updateRearrange(delta);
      if (this.phase === 'rearrange') {
        this.renderer.render(this);
        this.ui.updateGameHud(this.snapshot());
      }
      return;
    }
    // The Trending Feed runs its own simulation: horizontal camera, its own
    // geometry, and a threat that closes from behind rather than above or below.
    if (this.phase === 'feed') {
      this.narrationClock += Math.min(Math.max(0, delta), 0.4);
      this.updateFeed(delta);
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      return;
    }
    // The true ending owns the whole frame and runs on its own clock.
    if (this.phase === 'ending' && this.ending) {
      this.narrationClock += Math.min(Math.max(0, delta), 0.4);
      this.updateEnding(delta);
      this.renderer.render(this);
      return;
    }
    // Act 4's first half is a playable stretch of the fake update.
    if (this.phase === 'update' && this.slice) {
      this.narrationClock += Math.min(Math.max(0, delta), 0.4);
      this.updateSlicePhase(delta);
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      return;
    }
    // Act 4 opens by pretending to become an RPG. Scripted, skippable, and its
    // end state is identical either way.
    if (this.phase === 'prologue' && this.coldOpen) {
      this.narrationClock += Math.min(Math.max(0, delta), 0.4);
      this.updateColdOpen(delta);
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      return;
    }
    // Act 4 is a fixed arena: no camera, no route, one pattern to read.
    if (this.phase === 'boss') {
      this.narrationClock += Math.min(Math.max(0, delta), 0.4);
      this.updateBoss(delta);
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      return;
    }
    // Narration runs on its own clock. Run time stops advancing during the
    // summit, but the finale still has to speak, and mixing the two would let
    // the finale inflate the recorded climb time.
    this.narrationClock += Math.min(Math.max(0, delta), 0.4);
    this.narration.update(this.narrationClock);
    if (this.phase === 'summit') {
      this.renderer.render(this);
      this.ui.updateGameHud(this.snapshot());
      return;
    }
    if (this.ui.isOverlayOpen() && this.currentZone === 'visual-novel' && !this.level.vnChoice && this.phase === 'climb') {
      this.renderer.render(this);
      return;
    }

    let remaining = Math.min(Math.max(0, delta), 0.4);
    let steps = 0;
    while (remaining > 0.0001 && steps < 24 && !this.finished) {
      const step = Math.min(1 / 60, remaining);
      this.stepSimulation(step);
      remaining -= step;
      steps += 1;
    }

    this.renderer.render(this);
    this.ui.updateGameHud(this.snapshot());
  }

  stepSimulation(delta) {
    if (this.phase === 'voting') {
      this.votingTime += delta;
      this.combatUnlockBubbleSeconds = Math.max(0, this.combatUnlockBubbleSeconds - delta);
    }
    else this.time += delta;
    if (this.phase === 'climb' || this.phase === 'voting') this.updateGhost(delta);
    this.hitGrace = Math.max(0, this.hitGrace - delta);
    const horizontal = this.input.getHorizontal();
    const beforeX = this.player.x;
    const beforeY = this.player.y;
    const activeInput = Math.abs(horizontal) >= 0.05 || Boolean(this.input.isJumpHeld?.());

    this.updateWorld(delta);
    if (this.input.isJumpHeld?.() && this.player.grounded) this.player.requestJump(this.touchAssist);
    this.hazardFallTimer = Math.max(0, this.hazardFallTimer - delta);
    this.updateLostStars(delta);
    const collidable = this.hazardFallTimer > 0
      ? []
      : this.level.platforms.filter((p) => p.active !== false && p.collisionEnabled !== false);
    const landing = this.player.update(delta, { horizontal }, collidable);
    if (landing.landed) this.handleLanding(landing.platformId);
    if (this.companion) {
      this.companion.update(delta, this.player);
      if (!this.companion.active) this.companion = null;
    }

    if (this.phase === 'voting') {
      this.recount?.update(delta);
      this.projectedRank = votingRankForTime(this.votingTime);
      this.updateContestants(delta);
      this.checkStars();
      this.checkHazards();
      this.checkContestants();
      this.checkRecount();
      this.checkZone();
      this.cameraY += ((this.player.y - 260) - this.cameraY) * Math.min(1, delta * 5.5);
      this.cameraY = Math.max(0, Math.min(this.level.totalHeight - 720, this.cameraY));
      if (this.player.y > getWorldBottomTriggerY()) this.finishVotingPeriod();
      return;
    }

    const displacement = Math.hypot(this.player.x - beforeX, this.player.y - beforeY);
    if (activeInput || displacement > 2.5) this.resetIdlePressure();
    else this.idleTime += delta;
    if (this.idleTime > 8 && !this.idleFloodTriggered) {
      // The flood speeds up regardless of whether a line is free to speak, so
      // the pressure latches before the narration is attempted.
      this.idleFloodTriggered = true;
      // Ambient, not priority: standing-still commentary should never talk over
      // a zone intro or a recorded line that is still playing.
      this.queueClimbReaction('idle', { expiresIn: 4, replaceKey: 'idle-reaction' });
    }

    if (this.startZoneIntroPending && this.runStartY - this.player.y > 400) {
      this.startZoneIntroPending = false;
      this.queueClimbZoneIntro(this.currentZone);
    }

    this.score.update(delta);
    this.flood.update(delta, this.player.y, this.lastCheckpoint.y, this.idleFloodTriggered);
    this.checkStars();
    this.checkHazards();
    this.checkFlood();
    this.checkZone();

    this.cameraY += ((this.player.y - 470) - this.cameraY) * Math.min(1, delta * 5.5);
    this.cameraY = Math.max(0, Math.min(this.level.totalHeight - 720, this.cameraY));
    if (this.time - this.lastPersistAt > 12) this.persistRun();
    if (this.player.y < 160 && !this.finished && this.phase === 'climb') this.beginFinale();
  }

  updateGhost(delta) {
    const descent = this.phase === 'voting';
    const feed = this.phase === 'feed';
    const boss = this.phase === 'boss';
    // Each act has its own clock and its own pressure source: the flood rises
    // from below, the recount closes from above, the scroll edge comes from
    // behind. Act 3 recorded nothing at all until now, and Act 2 recorded a
    // ghost that was saved and then never displayed.
    const clock = descent ? this.votingTime : feed ? this.feedTime : boss ? this.bossTime : this.time;
    const pressure = descent
      ? this.player.y - (this.recount?.y ?? -9999)
      : feed
        ? (this.player.x + this.player.width) - this.feedEdgeX
        : this.flood.y - this.player.y;
    if (this.modeConfig.competitive || descent || feed || boss) {
      while (clock + 0.0001 >= this.nextGhostSampleAt) {
        this.ghostRecording.push({ t: Number(this.nextGhostSampleAt.toFixed(3)), x: Number(this.player.x.toFixed(2)), y: Number(this.player.y.toFixed(2)), state: this.player.animationState(pressure), facing: this.player.facing });
        this.nextGhostSampleAt += 0.1;
        if (this.ghostRecording.length > 12000) this.ghostRecording.shift();
      }
    }
    const samples = this.ghostData?.samples;
    // Indexed by this act's clock. It used to read this.time in every phase, so
    // a descent or feed ghost would have been scrubbed with the climb's timer.
    if (!samples?.length || clock > Number(this.ghostData?.time ?? 0) + 0.2) { this.ghostPlayback = null; return; }
    let lo = 0; let hi = samples.length - 1;
    while (lo < hi) { const mid = Math.floor((lo + hi + 1) / 2); if (samples[mid].t <= clock) lo = mid; else hi = mid - 1; }
    const a = samples[lo]; const b = samples[Math.min(samples.length - 1, lo + 1)];
    const span = Math.max(0.0001, b.t - a.t); const mix = Math.max(0, Math.min(1, (clock - a.t) / span));
    this.ghostPlayback = { x: a.x + (b.x - a.x) * mix, y: a.y + (b.y - a.y) * mix, state: mix < .5 ? a.state : b.state, facing: mix < .5 ? a.facing : b.facing };
    if (!this.ghostNarrated && this.player.y < this.ghostPlayback.y - 80) {
      this.ghostAheadTime += delta;
      if (this.ghostAheadTime >= 1) { this.ghostNarrated = true; this.queueClimbReaction('ghost', { expiresIn: 5, replaceKey: 'ghost-reaction' }); }
    } else this.ghostAheadTime = 0;
  }

  updateWorld(delta) {
    const worldTime = this.phase === 'voting' ? this.votingTime : this.time;
    for (const platform of this.level.platforms) {
      const previousX = platform.runtimeX ?? platform.x;
      const previousY = platform.runtimeY ?? platform.y;
      platform.runtimeX = platform.x;
      platform.runtimeY = platform.y;
      // Geometry restricted to one phase is inert in every other phase.
      if (platform.phaseOnly) platform.active = this.phase === platform.phaseOnly;
      if (this.phase !== 'voting') {
        if (platform.zone === 'final') platform.active = this.sortPins.size >= 3;
        else if (platform.requiresPin) platform.active = this.sortPins.has(platform.requiresPin);
      }

      if (platform.type === 'progress-lift') {
        platform.runtimeY = platform.y + Math.sin(worldTime * platform.moveSpeed * Number(this.modeConfig.worldSpeedMultiplier ?? 1) + platform.phase) * platform.moveRange;
      }
      if (platform.type === 'crane-platform') {
        platform.runtimeX = platform.x + Math.sin(worldTime * platform.moveSpeed * Number(this.modeConfig.worldSpeedMultiplier ?? 1) + platform.phase) * platform.moveRange;
      }
      if (platform.type === 'sort-shelf' && !this.sortPins.has(platform.group)) {
        platform.runtimeX = platform.x + Math.sin(worldTime * platform.moveSpeed * Number(this.modeConfig.worldSpeedMultiplier ?? 1) + this.level.sortPhase + platform.phase) * platform.moveRange;
      }
      if (platform.type === 'ratio-lift') {
        platform.ratioOffset = Number(platform.ratioOffset ?? 0);
        platform.ratioFlipped = Boolean(platform.ratioFlipped);
        const speedMultiplier = Number(this.modeConfig.worldSpeedMultiplier ?? 1);
        const standing = this.player.grounded && this.player.currentPlatformId === platform.id;
        if (platform.ratioFlipped) platform.ratioOffset = Math.max(-Math.abs(platform.moveRange || 110), platform.ratioOffset - 40 * speedMultiplier * delta);
        else if (standing) platform.ratioOffset = Math.min(Math.abs(platform.moveRange || 110), platform.ratioOffset + 30 * speedMultiplier * delta);
        platform.runtimeY = platform.y + platform.ratioOffset;
        platform.title = platform.ratioFlipped ? '▲ 48 / ▼ 12' : '▲ 12 / ▼ 48';
      }
      if (platform.id === 'trends-stall-b') {
        const phase = Math.floor(worldTime / 4) % 3;
        const previousPhase = platform.trendPhase ?? phase;
        platform.trendPhase = phase;
        platform.title = ['CURRENTLY TRENDING', 'NO LONGER TRENDING', 'TRENDING AGAIN (IRONICALLY)'][phase];
        platform.dimmed = phase === 1;
        const playerBottom = this.player.y + this.player.height;
        const overlapsInterior = this.player.x + this.player.width > platform.runtimeX + 2
          && this.player.x < platform.runtimeX + platform.width - 2
          && playerBottom > platform.runtimeY + 6
          && this.player.y < platform.runtimeY + platform.height - 2;
        if (phase === 1) {
          platform.collisionEnabled = false;
          platform.trendPendingSolidification = true;
        } else if (platform.trendPendingSolidification || previousPhase === 1) {
          platform.collisionEnabled = !overlapsInterior;
          if (!overlapsInterior) platform.trendPendingSolidification = false;
        } else {
          platform.collisionEnabled = true;
        }
      } else platform.collisionEnabled = true;
      if (this.phase === 'voting' && COLLAPSE_TYPES.has(platform.type)) {
        platform.collapseTimer = null;
        platform.respawnTimer = null;
        if (platform.votingReassemblyTimer != null) {
          platform.votingReassemblyTimer = Math.max(0, platform.votingReassemblyTimer - delta);
          const overlaps = this.player.x + this.player.width > platform.runtimeX
            && this.player.x < platform.runtimeX + platform.width
            && this.player.y + this.player.height > platform.runtimeY - 8
            && this.player.y < platform.runtimeY + platform.height;
          if (platform.votingReassemblyTimer <= 0 && !overlaps) {
            platform.active = true;
            platform.votingReassemblyTimer = null;
            platform.votingReassembled = true;
            if (platform.id === 'scope-feature-complete') platform.title = 'RE-ADDED FOR VOTING';
          }
        }
      } else {
        if (platform.collapseTimer != null) {
          platform.collapseTimer -= delta;
          if (platform.collapseTimer <= 0) {
            platform.active = false; platform.collapseTimer = null;
            this.speakPlatformCollapse(platform);
            if (platform.id === 'scope-feature-complete') platform.respawnTimer = 5;
            else if (Number.isFinite(platform.respawnDelay)) platform.respawnTimer = platform.respawnDelay;
          }
        }
        if (platform.respawnTimer != null) {
          platform.respawnTimer -= delta;
          const overlaps = this.player.x + this.player.width > platform.runtimeX && this.player.x < platform.runtimeX + platform.width && this.player.y + this.player.height > platform.runtimeY - 8 && this.player.y < platform.runtimeY + platform.height;
          if (platform.respawnTimer <= 0 && !overlaps) {
            platform.active = true;
            platform.respawnTimer = null;
            if (platform.id === 'scope-feature-complete') {
              platform.title = 'RE-ADDED IN PATCH 1.1';
              platform.collapseDelay = 1.2;
              platform.patched = true;
            }
          }
        }
      }

      if (this.player.grounded && this.player.currentPlatformId === platform.id && platform.active !== false) {
        this.player.x += platform.runtimeX - previousX;
        this.player.y += platform.runtimeY - previousY;
      }
    }


    // Built once per level, not per step: this ran inside the fixed-step loop —
    // up to 24 substeps a frame — allocating a fresh Map over every platform
    // each time, to serve the handful of stars that ride one. Cached on the
    // level object so a restart's new level gets a fresh map automatically.
    this.level.platformById ??= new Map(this.level.platforms.map((platform) => [platform.id, platform]));
    const platformById = this.level.platformById;
    for (const star of this.level.stars) {
      star.runtimeX = star.baseX ?? star.x;
      star.runtimeY = star.baseY ?? star.y;
      if (!star.attachToPlatform) continue;
      const owner = platformById.get(star.attachToPlatform);
      if (!owner) continue;
      star.runtimeX += (owner.runtimeX ?? owner.x) - owner.x;
      star.runtimeY += (owner.runtimeY ?? owner.y) - owner.y;
    }

    for (const hazard of this.level.hazards) {
      const wave = Math.sin(worldTime * hazard.speed * Number(this.modeConfig.hazardSpeedMultiplier ?? 1) + hazard.phase);
      hazard.runtimeX = hazard.axis === 'x' ? hazard.baseX + wave * hazard.range : hazard.baseX;
      hazard.runtimeY = hazard.axis === 'y' ? hazard.baseY + wave * hazard.range : hazard.baseY;
      if (hazard.type === 'roadmap-sweep') hazard.runtimeX = 640 + wave * hazard.range;
      if (hazard.type === 'cursor') {
        hazard.runtimeX = 640 + wave * hazard.range;
        hazard.runtimeY = hazard.baseY + Math.cos(worldTime * 0.8) * 85;
      }
      if (hazard.type === 'deadline') {
        const cycle = worldTime % 3.5;
        if (hazard.deadlineCycle != null && cycle < hazard.deadlineCycle) hazard.nearMissed = false;
        hazard.deadlineCycle = cycle;
        hazard.runtimeX = hazard.baseX;
        hazard.warning = cycle < 3;
        hazard.collisionEnabled = cycle >= 3;
        hazard.runtimeY = cycle < 3 ? hazard.baseY : hazard.baseY + Math.min(600 * Number(this.modeConfig.hazardSpeedMultiplier ?? 1) * (cycle - 3), 300);
      } else {
        hazard.collisionEnabled = true;
      }
    }
  }

  // A hit should read as losing something, not as a screen flash. One star per
  // rating lost, thrown clear of the player and left to tumble off screen.
  spawnLostStars(count = 1) {
    for (let index = 0; index < count; index += 1) {
      this.lostStars.push({
        x: this.player.x + this.player.width / 2,
        y: this.player.y + 10,
        vx: (Math.random() * 2 - 1) * 220,
        vy: -180 - Math.random() * 120,
        spin: 0,
        spinRate: (Math.random() * 2 - 1) * 7,
        life: 1.6,
        maxLife: 1.6,
      });
    }
  }

  updateLostStars(delta) {
    if (!this.lostStars.length) return;
    for (const star of this.lostStars) {
      star.life -= delta;
      star.vy += 900 * delta;
      star.x += star.vx * delta;
      star.y += star.vy * delta;
      star.spin += star.spinRate * delta;
    }
    this.lostStars = this.lostStars.filter((star) => star.life > 0);
  }

  handleLanding(platformId) {
    const platform = this.level.platforms.find((item) => item.id === platformId);
    if (!platform) return;
    this.events.emit('audio:play', { name: 'land' });
    if (this.phase === 'voting') {
      if (platform.type === 'bounce-comment') { this.player.bounce(820); this.events.emit('audio:play', { name: 'bounce' }); }
      if (platform.type === 'skip-launch') { this.player.bounce(920); this.events.emit('audio:play', { name: 'bounce' }); }
      if (platform.id === 'scope-fishing') this.narration.play('descentFishing', { now: this.narrationClock, once: true });
      return;
    }
    this.speakPlatform(platform);
    const points = this.score.landPlatform(platform);
    if (points) this.ui.showFloatingScore(`+${points}`, this.player.x + 20, this.player.y - this.cameraY);
    // The companion answers the platform the player is standing on.
    this.companion?.react(platform.id);

    if (this.modeConfig.allowRespawnCheckpoints && (platform.checkpoint || !this.lastCheckpoint.platformId)) {
      this.lastCheckpoint = { x: platform.runtimeX + Math.min(170, platform.width * 0.35), y: platform.runtimeY - 78, platformId: platform.id };
      if (this.modeConfig.allowPersistentContinue) this.persistRun();
    }
    if (platform.type === 'bounce-comment') { this.player.bounce(970); this.events.emit('audio:play', { name: 'bounce' }); }
    if (platform.type === 'skip-launch') { this.player.bounce(1080); this.events.emit('audio:play', { name: 'bounce' }); }
    if (COLLAPSE_TYPES.has(platform.type) && platform.collapseTimer == null) {
      platform.collapseTimer = platform.collapseDelay * Number(this.modeConfig.collapseDelayMultiplier ?? 1);
      this.events.emit('audio:play', { name: 'collapse' });
    }
    if (platform.type === 'visibility-pin') {
      this.sortPins.add(platform.group);
      platform.pinned = true;
      this.level.sortPins = this.sortPins;
      this.queueClimbReaction('pin', { expiresIn: 5 });
      this.events.emit('audio:play', { name: 'pin' });
    }
    if (platform.type === 'refresh-pad') {
      this.level.sortPhase += Math.PI * 0.75;
      this.queueClimbReaction('refresh', { expiresIn: 5, replaceKey: 'refresh-reaction' });
      this.events.emit('audio:play', { name: 'reorder' });
    }
    if (platform.type === 'feature-stamp' && platform.collapseTimer == null) platform.collapseTimer = (platform.collapseDelay || 1.5) * Number(this.modeConfig.collapseDelayMultiplier ?? 1);
    if (platform.id === 'numbers-roller') { const add = this.score.score % 1000; platform.title = String((Number(platform.title || 42) + add) % 10000000).padStart(7, '0'); this.queueClimbReaction('roller', { priority: true, expiresIn: 4, replaceKey: 'roller-reaction' }); }
    if (platform.id === 'trends-sign-a' && !this.trendGateScored) {
      this.trendGateScored = true;
      const points = this.score.nearMiss({ id: 'opinion-gate' });
      this.events.emit('audio:play', { name: 'nearMiss' });
      this.ui.showFloatingScore(`OPINION GATE +${points}`, this.player.x, this.player.y - this.cameraY);
      this.persistRun();
    }
  }

  checkStars() {
    const activePhase = this.phase === 'voting' ? 'voting' : 'climb';
    for (const star of this.level.stars) {
      if (star.collected || star.runPhase !== activePhase) continue;
      const starX = star.runtimeX ?? star.x;
      const starY = star.runtimeY ?? star.y;
      const dx = this.player.x + this.player.width / 2 - starX;
      const dy = this.player.y + this.player.height / 2 - starY;
      if (dx * dx + dy * dy < 34 * 34) {
        star.collected = true;
        if (star.id === 'star-c3') {
          const ratioLift = this.level.platforms.find((platform) => platform.id === 'comments-ratio-lift');
          if (ratioLift) { ratioLift.ratioFlipped = true; ratioLift.title = '▲ 48 / ▼ 12'; }
          this.queueClimbReaction('ratio', { priority: true, expiresIn: 4, replaceKey: 'ratio-reaction' });
        }
        if (this.phase === 'voting') {
          this.votingStars += 1;
          const points = 100 + Number(star.bonus ?? 0);
          this.defenseBonus += points;
          this.events.emit('audio:play', { name: 'star' });
          this.ui.showFloatingScore(`DEFENSE +${points}`, starX, starY - this.cameraY);
          continue;
        }
        const points = this.score.collectStar(star);
        this.events.emit('audio:play', { name: this.score.multiplier >= 4 ? 'combo' : 'star' });
        this.ui.showFloatingScore(`+${points}`, starX, starY - this.cameraY);
        if (this.score.stars === 1) this.queueClimbReaction('firstStar', { once: true, expiresIn: 5, replaceKey: 'first-star-reaction' });
        if (this.score.multiplier >= 5) this.queueClimbReaction('combo', { expiresIn: 3, replaceKey: 'combo-reaction' });
        this.checkRatingBack();
      }
    }
  }

  checkHazards() {
    for (const hazard of this.level.hazards) {
      if (hazard.collisionEnabled === false) continue;
      const hx = hazard.runtimeX ?? hazard.x;
      const hy = hazard.runtimeY ?? hazard.y;
      const dx = this.player.x + this.player.width / 2 - hx;
      const dy = this.player.y + this.player.height / 2 - hy;
      const distanceSq = dx * dx + dy * dy;
      const collision = hazard.radius + 12;
      if (distanceSq < collision * collision) {
        hazard.nearMissed = true;
        if (this.phase === 'voting') { this.applyVotingHit('hazard'); break; }
        if (this.player.dashTimer > 0) {
          const points = this.score.nearMiss(hazard);
          this.events.emit('audio:play', { name: 'nearMiss' });
          this.ui.showFloatingScore(`DASH BY +${points}`, this.player.x, this.player.y - this.cameraY);
          continue;
        }
        this.applyHazardBump(hazard);
        break;
      }
      if (this.phase === 'voting') continue;
      const near = hazard.radius + 82;
      if (distanceSq < near * near && !hazard.nearMissed) {
        hazard.nearMissed = true;
        const points = this.score.nearMiss(hazard);
        this.events.emit('audio:play', { name: 'nearMiss' });
        this.ui.showFloatingScore(`NEAR +${points}`, this.player.x, this.player.y - this.cameraY);
      } else if (distanceSq > (near + 90) * (near + 90)) hazard.nearMissed = false;
    }
  }

  checkRecount() {
    if (!this.recount || this.hitGrace > 0) return;
    if (this.recount.y >= this.player.y + 18 || this.player.y > this.level.totalHeight + 120) this.applyVotingHit('recount');
  }

  applyVotingHit(source = 'recount') {
    if (this.hitGrace > 0) return;
    if (!this.invincible) this.player.ratings = Math.max(0, this.player.ratings - 1);
    this.spawnLostStars(1);
    this.player.respawn(this.descentCheckpoint.x, this.descentCheckpoint.y);
    this.player.stun = 0.7;
    this.hitGrace = 2.2;
    // Only a short breather, not a clean slate. Pushing the bar its full
    // distance back made getting caught the cheapest way to clear pressure, so
    // the optimal play was to stand still and take the hit.
    this.recount?.resetAbove(this.descentCheckpoint.y, VOTING_CAUGHT_REPRIEVE);
    // Both outcomes now go through the director, so the last subtitle that could
    // clobber a line mid-sentence is gone.
    this.narration.play(source === 'recount' ? 'recount' : 'audienceHit', {
      now: this.narrationClock,
      priority: true,
    });
    this.events.emit('audio:play', { name: 'hit' });
    this.ui.flashDamage();
    // Ratings were decremented here but nothing ever checked them, so the
    // Voting Period had no way to be lost.
    if (this.player.ratings <= 0) this.failVotingPeriod();
  }

  // Rival submissions patrol the descent. Swinging at one clears it and buys
  // time by shoving the recount back up; walking into one costs a rating, the
  // same as being caught by the bar.
  updateContestants(delta) {
    for (const rival of this.level.contestants) {
      if (rival.defeated) continue;
      rival.phase += delta * rival.speed;
      rival.runtimeX = rival.baseX + Math.sin(rival.phase) * rival.range;
      rival.runtimeY = rival.baseY;
    }
  }

  checkContestants() {
    if (this.phase !== 'voting') return;
    const playerLeft = this.player.x;
    const playerRight = this.player.x + this.player.width;
    const playerTop = this.player.y;
    const playerBottom = this.player.y + this.player.height;
    for (const rival of this.level.contestants) {
      if (rival.defeated) continue;
      // A swing reaches a little beyond the player's own body.
      const reach = this.player.isAttacking() ? ATTACK_REACH : 0;
      const left = rival.runtimeX - rival.width / 2;
      const right = rival.runtimeX + rival.width / 2;
      const top = rival.runtimeY - rival.height / 2;
      const bottom = rival.runtimeY + rival.height / 2;
      const overlaps = playerRight + reach > left && playerLeft - reach < right
        && playerBottom + reach > top && playerTop - reach < bottom;
      if (!overlaps) continue;
      if (this.player.isAttacking()) {
        rival.defeated = true;
        this.contestantsDefeated += 1;
        // Shoving the bar upward is the whole reward: it buys descent time.
        this.recount?.resetAbove(this.recount.y + CONTESTANT_PUSHBACK, 0);
        const points = this.score.nearMiss({ id: rival.id });
        this.defenseBonus += points;
        this.events.emit('audio:play', { name: 'stamp' });
        this.ui.showFloatingScore(`CLEARED +${points}`, this.player.x, this.player.y - this.cameraY);
        this.ui.pulseHud('dash');
      } else {
        this.applyVotingHit('contestant');
      }
      break;
    }
  }

  // Losing every rating during the descent ends the run as a defeat: the
  // placement is surrendered rather than scored.
  failVotingPeriod() {
    if (this.phase !== 'voting' || this.finished) return;
    this.finished = true;
    this.phase = 'complete';
    const game = this.saves.state?.game ?? {};
    game.votingAttempts = Number(game.votingAttempts ?? 0) + 1;
    game.activeRun = null;
    this.saves.save();
    this.result = {
      voting: true,
      failed: true,
      finalRank: SURRENDERED_RANK,
      votingTime: this.votingTime,
      votingStars: this.votingStars,
      votingStarTotal: this.level.stars.filter((star) => star.runPhase === 'voting').length,
      defenseBonus: this.defenseBonus,
      ratings: 0,
      isBestTime: false,
      isBestRank: false,
      climb: this.climbResultFrozen,
      bestTime: Number(game.votingBestTime ?? 0),
      bestRank: Number(game.votingBestRank ?? 0),
    };
    this.narration.reset();
    this.events.emit('audio:narration-stop');
    this.events.emit('audio:sting', { id: 'failure' });
    // A surrendered placement is a defeat: no celebration, and no route onward.
    this.ui.showVotingResults(this.result);
  }

  applyHazardBump(hazard) {
    if (this.player.stun > 0 || this.hitGrace > 0 || this.invincible) return;
    const scoreBefore = this.score.score;
    this.score.takeHit(this.currentZone);
    if (this.mode === 'rated') { this.player.ratings = 0; this.finish(false); return; }
    this.hitGrace = 1.15;
    const center = this.player.x + this.player.width / 2;
    const hazardX = hazard.runtimeX ?? hazard.x;
    this.player.stun = 0.42;
    // Knocked downward. This used to be an upward launch, which in a climbing
    // game rewarded taking the hit instead of punishing it.
    this.player.vy = HAZARD_KNOCKDOWN_VELOCITY;
    this.player.vx = center < hazardX ? -430 : 430;
    this.player.grounded = false;
    this.player.currentPlatformId = null;
    // Fall past a ledge or two rather than catching the very first one below.
    this.hazardFallTimer = HAZARD_FALL_THROUGH_SECONDS;
    // The score penalty existed but was invisible, so the hit read as harmless.
    const lost = scoreBefore - this.score.score;
    if (lost > 0) this.ui.showFloatingScore(`-${lost}`, this.player.x, this.player.y - this.cameraY);
    this.queueClimbReaction('hit', { priority: true, expiresIn: 4, replaceKey: 'hit-reaction' });
    this.events.emit('audio:play', { name: 'hit' });
    this.ui.flashDamage();
    this.persistRun();
  }

  checkFlood() {
    const distance = this.flood.y - (this.player.y + this.player.height);
    if (distance < 260 && !this.floodWarned) {
      this.floodWarned = true;
      this.queueClimbReaction('flood', { priority: true, expiresIn: 4, replaceKey: 'flood-reaction' });
      this.events.emit('audio:play', { name: 'flood' });
    }
    if (distance > 420) this.floodWarned = false;
    if (this.player.y + this.player.height > this.flood.y - 8 || this.player.y > this.level.totalHeight + 100) this.applyHit();
  }

  applyHit() {
    if (this.player.stun > 0 || this.hitGrace > 0) return;
    this.score.takeHit(this.currentZone);
    const ratingsBefore = this.player.ratings;
    const defeated = this.player.takeHit(this.lastCheckpoint) && !this.invincible;
    if (this.invincible) this.player.ratings = ratingsBefore;
    this.spawnLostStars(1);
    this.hitGrace = 2.75;
    this.flood.resetBelow(this.lastCheckpoint.y);
    this.queueClimbReaction('hit', { priority: true, expiresIn: 4, replaceKey: 'hit-reaction' });
    this.events.emit('audio:play', { name: 'hit' });
    this.ui.flashDamage();
    this.persistRun();
    if (defeated) this.finish(false);
  }

  checkZone() {
    const zoneInfo = getZoneForY(this.player.y);
    const zone = zoneInfo.id;
    if (zone === this.currentZone) return;
    const previous = this.currentZone;
    this.currentZone = zone;

    if (this.phase === 'voting') {
      const entry = this.level.platforms
        .filter((platform) => platform.zone === zone && platform.active !== false)
        .sort((a, b) => a.y - b.y)[0];
      if (entry) {
        this.descentCheckpoint = {
          x: (entry.runtimeX ?? entry.x) + Math.min(170, entry.width * 0.35),
          y: (entry.runtimeY ?? entry.y) - 88,
          platformId: entry.id,
        };
        // The recount deliberately keeps descending here. Resetting it above the
        // new checkpoint on every zone entry made the bar vanish off-screen and
        // removed all pressure: its 92px/s over the 7580-unit descent is paced
        // to arrive at VOTING_PAR_TIME, which only works as one unbroken chase.
        // It is only reset when the player is actually caught.
      }
      this.events.emit('audio:zone', { zone });
      this.ui.showZoneBanner(`VOTING · ${zoneInfo.name}`);
      return;
    }

    const climbingUp = zoneInfo.from < getZoneForY(this.lastCheckpoint.y).from || this.player.y < this.lastCheckpoint.y;
    if (climbingUp) {
      const entry = this.level.platforms
        .filter((platform) => platform.zone === zone && platform.active !== false)
        .sort((a, b) => b.y - a.y)[0];
      if (entry) this.lastCheckpoint = {
        x: (entry.runtimeX ?? entry.x) + Math.min(170, entry.width * 0.35),
        y: (entry.runtimeY ?? entry.y) - 88,
        platformId: entry.id,
      };
      // Entering a zone used to shove the flood 900px back down, eight times a
      // climb, which is most of why nobody ever saw it.
    }
    if (climbingUp && !this.completedZones.has(previous)) {
      this.completedZones.add(previous);
      this.score.sectionComplete(previous, Number(this.score.zoneHitCounts[previous] ?? 0) === 0);
    }
    this.enterClimbNarrationZone(zone, previous);
    this.queueClimbZoneIntro(zone);
    this.events.emit('audio:zone', { zone });
    if (zone === 'discovery') this.events.emit('audio:play', { name: 'reorder' });
    this.ui.showZoneBanner(zoneInfo.name);
    if (zone === 'visual-novel' && !this.level.vnChoice) this.ui.openVisualNovelChoice();
    // The relationship is resolved by a zone transition. Five-Star stops at the
    // border and the player keeps climbing, which is the entire arc.
    // Abandonment happens at the Trend District border: the relationship is
    // resolved by a zone transition.
    //
    // It was briefly moved earlier, into the upper office, because the companion
    // out-competed Trend District's spikes-and-street for attention and a blind
    // reviewer named that zone as the Visual Novel. That cost the companion a
    // fifth of its already short life — roughly 650px of climb — to work around a
    // zone that had no dominant object. Trend District now has one, so the
    // workaround is removed and the sprite gets its full run back.
    if (zone !== 'visual-novel') this.companion?.leave();
    this.persistRun();
  }

  chooseVisualNovel(choice) {
    this.level.vnChoice = choice;
    this.narration.enqueue('visualNovelChoice', {
      once: true,
      keep: true,
      critical: true,
      context: 'visual-novel',
      scope: 'climb',
      kind: 'visual-novel-choice',
      gap: SCRIPT_GAP_SECONDS,
      replaceKey: 'visual-novel-choice',
    });
    this.ui.closeOverlay();
    // One shared layout. The old code removed a platform per answer, but love
    // and average removed the same one, so two of the three answers were
    // identical. The answer is expressed by rewriting what the level says.
    applyVnOutcome(this.level, choice);
    this.spawnCompanion();
    this.player.bounce(choice === 'skip' ? 1120 : 860);
    this.score.addEvent('visual-novel-choice', choice === 'skip' ? 600 : 300, { choice });
    this.persistRun();
  }

  // Spawned behind the player so it walks in rather than appearing on top of
  // them. Never spawns during the descent: the Voting Period is a different run.
  spawnCompanion() {
    if (this.phase === 'voting' || !this.level.vnChoice) return;
    const companion = new VnCompanion(
      this.level.vnChoice,
      this.player.x + this.player.width / 2 - this.player.facing * 120,
      this.player.y + this.player.height / 2,
    );
    this.companion = companion.active ? companion : null;
  }

  beginFinale() {
    this.phase = 'summit';
    this.finished = false;
    this.ghostPlayback = null;
    // The finale is a scripted sequence, not a pool: restart it at its first
    // line so a persisted cursor cannot open it partway through.
    this.narration.resetGroup('final');
    this.narration.enqueue('final', { keep: true, gap: SCRIPT_GAP_SECONDS });
    this.narration.enqueue('final', { keep: true, gap: SCRIPT_GAP_SECONDS });
    this.persistRun();
    this.ui.openFirstPlaceSequence(vnOutcome(this.level.vnChoice)?.submissionTag ?? null);
    this.events.emit('audio:zone', { zone: 'final' });
  }

  // The card reaching the #1 mount is the middle beat of the finale script.
  noteFirstPlacePlaced() {
    if (this.phase !== 'summit') return false;
    this.narration.enqueue('final', { keep: true, gap: SCRIPT_GAP_SECONDS });
    this.narration.enqueue('final', { keep: true, gap: SCRIPT_GAP_SECONDS });
    return true;
  }

  finalizeFirstPlace() {
    if (this.practice || this.mode === 'remix' || this.mode === 'daily') { this.finish(true); return; }
    // The closing five lines land over the voting offer. A finished run stops
    // pumping the queue, so they are only scheduled on the path that keeps
    // running.
    for (let line = 0; line < 5; line += 1) this.narration.enqueue('final', { keep: true, gap: SCRIPT_GAP_SECONDS });
    this.climbResultFrozen = this.commitClimbCompletion(true);
    this.phase = 'summit';
    this.finished = false;
    this.result = null;
    this.ui.clearInteraction();
    this.ui.openVotingOffer();
  }

  // A ranked run is one run across three acts, so its score keeps climbing.
  //
  // The climb used to be the only act that wrote a competitive best score, and
  // the HUD froze at the climb total the moment the descent began — so points
  // earned in Acts 2 and 3 were invisible and never recorded. Beating your own
  // score therefore meant replaying Act 1 alone, which is exactly why rushing
  // felt like the whole game.
  //
  // Practice, Judge, Season 2, and menu-launched act runs are non-competitive
  // and deliberately excluded.
  commitCumulativeScore(actsCompleted) {
    if (!this.modeConfig.competitive) return null;
    const game = this.saves.state?.game;
    if (!game) return null;
    // Deliberately a separate record from the climb's.
    //
    // `bestScore` / `ratedBestScore` stay climb-only, so they remain comparable
    // between a player who takes the win at the summit and one who runs all
    // three acts. The full-run keys are the "played the whole thing" board, and
    // the act count is stored with the score because a two-act total and a
    // three-act total are not the same achievement.
    const scoreKey = this.mode === 'rated' ? 'ratedFullRunBestScore' : 'fullRunBestScore';
    const actsKey = this.mode === 'rated' ? 'ratedFullRunBestActs' : 'fullRunBestActs';
    const total = this.score.score;
    if (total > Number(game[scoreKey] ?? 0)) {
      game[scoreKey] = total;
      game[actsKey] = actsCompleted;
    }
    game.lastScore = total;
    return total;
  }

  commitClimbCompletion(won) {
    if (won) this.score.finish(this.time, this.player.ratings, { practice: this.practice });
    const save = this.saves.state;
    if (this.mode === 'daily') return this.commitDaily(won);
    const scoreKey = this.mode === 'rated' ? 'ratedBestScore' : this.mode === 'remix' ? 'remixBestScore' : this.practice ? 'practiceBestScore' : 'bestScore';
    const timeKey = this.mode === 'rated' ? 'ratedBestTime' : this.mode === 'remix' ? 'remixBestTime' : this.practice ? 'practiceBestTime' : 'bestTime';
    const completionKey = this.mode === 'rated' ? 'ratedCompletions' : this.mode === 'remix' ? 'remixCompletions' : this.practice ? 'practiceCompletions' : 'completions';
    const previousBestScore = Number(save.game[scoreKey] ?? 0);
    const previousBestTime = Number(save.game[timeKey] ?? 0);
    const isBestScore = won && this.score.score > previousBestScore;
    const isBestTime = won && (!previousBestTime || this.time < previousBestTime);
    if (isBestScore) save.game[scoreKey] = this.score.score;
    if (isBestTime) save.game[timeKey] = this.time;
    save.game.lastScore = this.score.score;
    save.game.lastTime = this.time;
    save.game.lastStars = this.score.stars;
    save.game.lastNearMisses = this.score.nearMisses;
    save.game.lastHits = this.score.hits;
    if (this.mode === 'clean' || this.mode === 'rated') save.game.lastCompetitiveMode = this.mode;
    if (this.mode === 'rated') save.game.ratedHighestMultiplier = Math.max(Number(save.game.ratedHighestMultiplier ?? 1), this.score.highestMultiplier);
    else if (this.mode === 'remix') save.game.remixHighestMultiplier = Math.max(Number(save.game.remixHighestMultiplier ?? 1), this.score.highestMultiplier);
    else save.game.highestMultiplier = Math.max(Number(save.game.highestMultiplier ?? 1), this.score.highestMultiplier);
    if (won) save.game[completionKey] = Number(save.game[completionKey] ?? 0) + 1;
    if (won && !this.practice) save.game.votingUnlocked = true;
    // One ghost for the climb, written by whichever serious run is fastest —
    // Clean or Rated. Compared against the stored ghost's own time rather than
    // the mode's record, because the two modes keep separate bests and the
    // ghost is now shared: a Rated best is not automatically faster than the
    // Clean run already saved.
    if (won && this.modeConfig.competitive && this.ghosts && this.ghostRecording.length > 1) {
      const stored = this.ghosts.load(CLIMB_GHOST);
      if (!stored || this.time < stored.time) {
        this.ghosts.save(CLIMB_GHOST, this.time, this.ghostRecording);
      }
    }
    save.game.lastZone = this.currentZone;
    save.game.activeRun = null;
    save.game.lastScoreLedger = this.score.events.slice(-40);
    this.saves.save();
    return {
      won, isBest: isBestScore, isBestScore, isBestTime, score: this.score.score, time: this.time,
      multiplier: this.score.highestMultiplier, stars: this.score.stars, nearMisses: this.score.nearMisses,
      hits: this.score.hits, ratings: this.player.ratings, practice: this.practice, mode: this.mode,
    };
  }

  // Today's Theme changes a rule, so it keeps its own record and touches no
  // Clean, Rated, or lifetime number, and never the ghost.
  commitDaily(won) {
    const { game } = this.saves.state;
    const daily = won ? recordDaily(game, this.dailyKey, this.score.score) : null;
    game.activeRun = null;
    this.saves.save();
    return {
      won, isBest: Boolean(daily?.isBest), isBestScore: Boolean(daily?.isBest), isBestTime: false,
      score: this.score.score, time: this.time,
      multiplier: this.score.highestMultiplier, stars: this.score.stars, nearMisses: this.score.nearMisses,
      hits: this.score.hits, ratings: this.player.ratings, practice: false, mode: 'daily',
      theme: this.modeConfig.theme, daily,
    };
  }

  finish(won) {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'complete';
    this.result = this.commitClimbCompletion(won);
    // The run is over, so nothing queued or mid-sentence is still relevant.
    // Clearing first also guarantees the result line is never blocked by an
    // equally-ranked finale line that is still playing.
    this.narration.reset();
    this.events.emit('audio:narration-stop');
    this.narration.play(this.result.isBestScore ? 'resultBest' : 'resultNormal', { now: this.narrationClock, priority: true });
    if (!won) this.events.emit('audio:play', { name: 'hit' });
    // The setback sting belongs to a run that actually ended, not to ordinary
    // rating damage, which keeps its procedural hit effect.
    if (!won) this.events.emit('audio:sting', { id: 'failure' });
    // A win is held on the character before the dialog covers it. The run is
    // already complete at this point, so nothing observing state has to wait.
    if (won) {
      this.player.celebrate(VICTORY_HOLD_SECONDS);
      this.events.emit('audio:play', { name: 'win' });
      this.victoryHold = { seconds: VICTORY_HOLD_SECONDS, complete: () => this.ui.showResults(this.result) };
      return;
    }
    this.ui.showResults(this.result);
  }

  finishVotingPeriod() {
    if (this.phase !== 'voting' || this.finished) return;
    this.finished = true;
    this.phase = 'complete';
    const finalRank = votingRankForTime(this.votingTime);
    const game = this.saves.state?.game ?? {};
    // Practice and Judge post nothing. docs/PLAY_FLOW.md has always said so;
    // the per-act records were simply never guarded, so an invincible review
    // run could set a best score and a best-run ghost.
    const records = !this.practice;
    const previousBestTime = Number(game.votingBestTime ?? 0);
    const previousBestRank = Number(game.votingBestRank ?? 0);
    const isBestTime = !previousBestTime || this.votingTime < previousBestTime;
    const isBestRank = !previousBestRank || finalRank < previousBestRank;
    if (records && isBestTime) game.votingBestTime = this.votingTime;
    // Same reasoning as Act 3: a defence kept a time and a rank but no score,
    // so there was nothing to chase beyond finishing.
    if (records && this.score.score > Number(game.votingBestScore ?? 0)) game.votingBestScore = this.score.score;
    const runTotal = this.commitCumulativeScore(2);
    if (records && isBestRank) game.votingBestRank = finalRank;
    if (records) game.votingCompletions = Number(game.votingCompletions ?? 0) + 1;
    game.lastVotingTime = this.votingTime;
    game.lastVotingRank = finalRank;
    game.lastVotingStars = this.votingStars;
    game.activeRun = null;
    this.saves.save();
    this.result = {
      voting: true,
      finalRank,
      votingTime: this.votingTime,
      votingStars: this.votingStars,
      votingStarTotal: this.level.stars.filter((star) => star.runPhase === 'voting').length,
      defenseBonus: this.defenseBonus,
      ratings: this.player.ratings,
      isBestTime,
      isBestRank,
      climb: this.climbResultFrozen,
      bestTime: Number(game.votingBestTime ?? this.votingTime),
      bestRank: Number(game.votingBestRank ?? finalRank),
      bestScore: Number(game.votingBestScore ?? this.score.score),
      score: this.score.score,
      actScore: Math.max(0, this.score.score - Number(this.actStartScore ?? 0)),
      runScore: runTotal ?? this.score.score,
    };
    // Gated exactly like the boss and feed ghosts, which it was not: this saved
    // on every completion regardless of mode, so a Practice or Judge descent
    // overwrote the ghost — and an invincible run is not a run to race — and a
    // slower honest one replaced a faster one, because no best-time check
    // guarded it either. `records` and `isBestTime` were already computed above
    // and used by every other write in this function.
    if (records && isBestTime && this.ghosts && this.ghostRecording.length > 1) {
      this.ghosts.save('voting', this.votingTime, this.ghostRecording);
    }
    // The descent is no longer the end of the game. Reaching the bottom offers
    // the route into the Trending Feed, where the page rearranges sideways.
    this.result.feedUnlocked = true;
    this.player.celebrate(VICTORY_HOLD_SECONDS);
    this.events.emit('audio:play', { name: 'win' });
    this.victoryHold = { seconds: VICTORY_HOLD_SECONDS, complete: () => this.ui.showVotingResults(this.result) };
  }

  // ---- Trending Feed (third act) -------------------------------------------

  // The player-facing route into Act 3. The scene ends by calling
  // startFeedLevel, so the feed is entered through exactly one code path whether
  // the rearrangement is watched, skipped, or bypassed by a tool.
  startRearrange() {
    this.rearrange = new RearrangeScene(
      this.level,
      { x: this.cameraX, y: this.cameraY },
      this.player,
    );
    this.phase = 'rearrange';
    this.finished = false;
    this.result = null;
    this.victoryHold = null;
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.ui.setRearrangeMode?.(true);
    // The feed's music starts under the rearrangement rather than after it, so
    // Act 3 is already audible by the time its geometry lands.
    this.events.emit('audio:zone', { zone: 'feed' });
    return this.rearrange;
  }

  updateRearrange(delta) {
    if (!this.rearrange) { this.startFeedLevel(); return; }
    this.rearrange.update(delta);
    for (const cue of this.rearrange.takeAudioCues()) {
      if (cue === 'detach') this.events.emit('audio:play', { name: 'collapse' });
      if (cue === 'reflow') this.events.emit('audio:play', { name: 'reorder' });
      if (cue === 'assemble') this.events.emit('audio:play', { name: 'pin' });
    }
    if (this.rearrange.done) {
      // The wreckage outlives the scene that placed it.
      const debris = this.rearrange.debris ?? [];
      this.rearrange = null;
      this.startFeedLevel(debris);
    }
  }

  // Any action skips once the scene has armed. The end state is identical either
  // way, so skipping never changes where Act 3 begins.
  skipRearrange() {
    return Boolean(this.rearrange?.skip());
  }

  // `debris` is Act 2 wreckage carried in by the rearrangement. It is scenery
  // only and deliberately kept out of this.feed.platforms, so it can never
  // become collidable, never block a gate, and never change the act's routes.
  startFeedLevel(debris = []) {
    this.rearrange = null;
    this.ui.setRearrangeMode?.(false);
    this.feedDebris = Array.isArray(debris) ? debris : [];
    this.phase = 'feed';
    this.finished = false;
    this.result = null;
    this.victoryHold = null;
    this.feed = createFeedLevel();
    this.currentZone = 'feed';
    this.feedEdgeX = FEED_START_X - 640;
    this.feedFurthestX = FEED_START_X;
    this.feedCheckpoint = this.feed.checkpoints[0];
    this.feedDefeated = 0;
    this.feedTime = 0;
    this.feedSpoke = {};
    this.spokenRivals = new Set();
    this.hasBoomerang = false;
    this.boomerang = null;
    this.feedTutorial = null;
    this.actStartScore = this.score.score;
    // Act 3 races its own ghost, on its own key, recorded from its own clock.
    this.ghostRecording = [];
    this.nextGhostSampleAt = 0;
    this.ghostPlayback = null;
    this.ghostAheadTime = 0;
    this.ghostNarrated = false;
    this.ghostData = this.settings.showLocalGhost !== false && !this.settings.reducedMotion
      ? this.ghosts?.load('feed') ?? null
      : null;
    // The feed is far wider than one screen, so the player bound has to widen
    // with it or movement is clamped back to the right-hand edge.
    this.player.worldWidth = FEED_LENGTH;
    this.player.respawn(FEED_START_X, this.feed.groundY - 84);
    this.player.ratings = Math.max(1, Number(this.player.ratings) || 3);
    this.cameraX = 0;
    this.cameraY = 0;
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.narration.reset();
    this.narration.enqueue('feed', { once: true, keep: true });
    this.events.emit('audio:zone', { zone: 'feed' });
    this.ui.showZoneBanner('THE TRENDING FEED');
  }

  // Judge access suppresses damage rather than easing the world, so the level
  // plays at its authored pacing while a review cannot be cut short by a death.
  // Recovery still runs: a judge who falls into a pit is still put back on the
  // level, they simply do not pay for it.
  /**
   * True while the player is driving with on-screen controls.
   *
   * Everything gated on this widens a timing or a radius; nothing gated on it
   * changes damage, speed, or what the level does. Fingers are less precise
   * than keys, and the compensation should stop exactly there.
   */
  get touchAssist() {
    const assist = this.input?.method === 'touch';
    // The controller owns the coyote window, so it has to be told too.
    if (this.player && this.player.touchAssist !== assist) this.player.touchAssist = assist;
    return assist;
  }

  /** How close the ZIP must stand to work a prop. Wider on touch. */
  get workReach() { return this.touchAssist ? 150 : 110; }

  get invincible() { return Boolean(this.modeConfig.invincible); }

  // Whether a LOAD MORE gate has been opened by clearing its group.
  //
  // The renderer asked for this through optional chaining against a method that
  // never existed, so the expression was always undefined and every gate drew as
  // locked forever. Cleared gates stayed on screen as solid-looking walls the
  // player could already walk through, which is the worst possible version of
  // the readability problem: the world lying about what is solid.
  feedGateOpen(group) {
    return gateIsOpen(this.feed, group);
  }

  // Entry point for Act 4. The playable fake-update slice runs first; the
  // rejection cutscene is triggered by reaching the bottleneck, not by a timer.
  startUpdateSlice() {
    // The act's entry score, for the retry in restart(). Captured here rather
    // than at the boss because `actStartScore` is overwritten by startBossAct
    // and so holds the fight's entry total, not the act's. Re-entering through
    // a retry re-captures the same restored value, so repeated attempts stay
    // anchored to one number instead of ratcheting.
    this.act4EntryScore = this.score.snapshot();
    this.bossEntryCheckpoint = null;
    this.phase = 'update';
    this.finished = false;
    this.result = null;
    this.victoryHold = null;
    this.arena = null;
    this.coldOpen = null;
    this.currentZone = 'update';
    this.slice = createUpdateSlice();
    this.sliceTime = 0;
    this.sliceToast = null;
    this.feedSpoke = {};
    this.sliceGatherPrompt = null;
    this.sliceSwingTimer = 0;
    this.pendingStrike = null;
    this.doorScene = null;
    this.doorSceneDone = false;
    this.doorDeleteSounded = false;
    this.refusalScene = null;
    this.refusalNarrated = {};
    // The act opens with nothing. Both are granted by the backpack and both are
    // taken away again when the ZIP throws it.
    this.packIntro = new PackIntroScene({ groundY: SLICE_GROUND_Y });
    this.packIntroSpoke = false;
    this.packLandedSounded = false;
    this.hasPack = false;
    this.player.hasTool = false;
    this.craftPoseTimer = 0;
    this.hasStarBurst = false;
    this.burst = 0;
    this.player.worldWidth = this.slice.length;
    this.player.respawn(120, SLICE_GROUND_Y - 92);
    // Act 4 is a new act, not a continuation of whatever health survived the
    // feed. Every run enters the update with the full allowance for its mode.
    this.player.ratings = Math.max(1, Number(this.modeConfig.ratings) || 3);
    this.hitGrace = 0;
    this.lostStars.length = 0;
    this.player.stun = 0;
    this.cameraX = 0;
    this.cameraY = 0;
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.narration.reset();
    this.narration.resetGroup('sliceRecipe');
    this.events.emit('audio:zone', { zone: 'update' });
    this.ui.showZoneBanner('MAJOR UPDATE FOUND');
  }

  updateSlicePhase(delta) {
    const slice = this.slice;
    this.sliceTime += delta;
    this.narration.update(this.narrationClock);

    // The opening. Control is held until the backpack is taken, because the pack
    // is what grants the act's verb and a player who wanders off during the
    // hand-over arrives at the first tree with nothing to chop it with.
    // Guarded on the scene existing, NOT on it being unfinished. `skip()` jumps
    // time straight to the done beat, so a `!done` guard skipped the very frame
    // that grants the pack, releases the pose and tears the scene down — the
    // player arrived with no pack, no gathering verb, and frozen in a run pose.
    // Natural completion only worked because the crossing happens inside this
    // call. updatePackIntro nulls the scene itself once it is done.
    if (this.packIntro) {
      this.updatePackIntro(delta);
      return;
    }
    // Once a cinematic has begun it is serviced before any ordinary physics or
    // held-input polling. The old order applied one movement/jump frame first,
    // which let a player walk the ZIP out of its authored shot every frame.
    if (this.doorScene) {
      this.updateDoorScene(delta);
      return;
    }
    if (this.refusalScene) {
      this.updateRefusal(delta);
      return;
    }

    const horizontal = this.input.getHorizontal();
    if (this.input.isJumpHeld?.() && this.player.grounded) this.player.requestJump(this.touchAssist);
    this.player.update(delta, { horizontal }, slice.platforms);
    this.updateLostStars(delta);

    // UI layers in by distance travelled, so the overload is paced by the player.
    for (const layer of slice.layers) {
      if (slice.unlocked.has(layer.id) || this.player.x < layer.at) continue;
      slice.unlocked.add(layer.id);
      this.sliceToast = { text: layer.toast, seconds: 2.6 };
      this.events.emit('audio:play', { name: 'pin' });
      // The narrator explains the systems sincerely while they pile up. Ordered,
      // because the joke is the accumulation: sticks, handles, tools, durability,
      // and then the admission. Only layers that add a system speak.
      if (layer.id !== 'hotbar' && layer.id !== 'inventory') {
        this.narration.play('sliceRecipe', { now: this.narrationClock, priority: true });
      }
    }
    if (this.sliceToast) {
      this.sliceToast.seconds -= delta;
      if (this.sliceToast.seconds <= 0) this.sliceToast = null;
    }

    // Swing cooldown, strike recoil, felling, and debris. All of it decays on
    // the clock so a prop left half-harvested settles instead of holding a
    // struck pose forever.
    this.sliceSwingTimer = Math.max(0, this.sliceSwingTimer - delta);
    if (this.pendingStrike) {
      this.pendingStrike.timer -= delta;
      if (this.pendingStrike.timer <= 0) this.resolveStrike(slice);
    }
    // The brief hoist-the-axe pose from crafting. Held through its timer, then
    // released back to physics-driven animation.
    if (this.craftPoseTimer > 0) {
      this.craftPoseTimer -= delta;
      if (this.craftPoseTimer <= 0) this.player.poseAt(null);
    }
    for (const item of slice.props) {
      if (item.lean) item.lean *= Math.max(0, 1 - delta * 9);
      if (item.shake) item.shake = Math.max(0, item.shake - delta * 4);
      if (item.felled && !item.gathered) {
        item.fall = Math.min(1, item.fall + delta * 1.6);
        if (item.fall >= 1) this.completeHarvest(slice, item);
      }
    }
    for (let index = slice.chips.length - 1; index >= 0; index -= 1) {
      const chip = slice.chips[index];
      chip.life -= delta;
      if (chip.life <= 0) { slice.chips.splice(index, 1); continue; }
      chip.vy += 900 * delta;
      chip.x += chip.vx * delta;
      chip.y += chip.vy * delta;
      chip.rot += chip.spin * delta;
      if (chip.y > SLICE_GROUND_Y - 2) { chip.y = SLICE_GROUND_Y - 2; chip.vy *= -0.28; chip.vx *= 0.6; }
    }

    // Work prompts. Walking close enough shows the verb and how far along the
    // player is, because a strike that shows no progress reads as a strike that
    // did not land.
    const centre = this.player.x + this.player.width / 2;
    let nearest = null;
    for (const item of slice.props) {
      if (item.gathered || item.felled) continue;
      if (Math.abs(item.x - centre) < this.workReach) { nearest = item; break; }
    }
    this.sliceGatherPrompt = nearest
      ? {
        x: nearest.x, kind: nearest.kind, yield: nearest.yield, count: nearest.count,
        verb: (HARVEST[nearest.kind] ?? HARVEST.grass).verb,
        hits: nearest.hits, required: nearest.required,
        ready: this.sliceSwingTimer <= 0,
      }
      : null;

    // Falling into a jump gap has to recover. Without this the player drops
    // out of the world and the act simply stops, which the probe hit at the
    // first gap.
    // Judge mode suppresses damage everywhere, including here: a reviewer must
    // not be able to lose the act while looking at it.
    if (this.player.y > SLICE_GROUND_Y + 300) {
      const landing = slice.platforms
        .filter((item) => item.y <= SLICE_GROUND_Y && item.x <= this.player.x)
        .sort((a, b) => b.x - a.x)[0] ?? slice.platforms[0];
      this.player.respawn(landing.x + 60, landing.y - 92);
      // A traversal fall is a reset, not a permanent health tax. The previous
      // build respawned the ZIP while preserving the broken rating count, so a
      // player could reach the boss already doomed. Restore the act allowance
      // and clear all transient damage state with the position reset.
      this.player.ratings = Math.max(1, Number(this.modeConfig.ratings) || 3);
      this.hitGrace = 0;
      this.lostStars.length = 0;
      this.player.stun = 0;
      this.events.emit('audio:play', { name: 'hit' });
    }

    // Camera leads slightly, as in the feed.
    const targetX = this.player.x - 460;
    this.cameraX += (targetX - this.cameraX) * Math.min(1, delta * 6);
    this.cameraX = Math.max(0, Math.min(slice.length - 1280, this.cameraX));

    // The bottleneck. The door scene runs first — the ZIP points, the narrator
    // defends the locked door and then deletes it — and control RETURNS after:
    // the player walks through the doorway that no longer exists and keeps
    // playing. The refusal comes later, as an interruption to that walk.
    if (this.player.x >= BENCH_X - 60 && !this.doorScene && !this.doorSceneDone) {
      this.doorScene = createDoorScene();
      this.player.vx = 0;
      // Stand clear of the crafting bench. Triggering on arrival left the ZIP
      // standing on top of it, which muddied the silhouette in the one shot
      // where the character's gesture has to be readable.
      this.player.x = BENCH_X - 190;
    }
    if (this.doorScene) {
      this.updateDoorScene(delta);
      return;
    }

    // The refusal, in the level it happens to. Past the deleted door the
    // narrator starts pitching the next system into a live game, and the ZIP
    // throws the backpack — the real one, with the real interface — away.
    if (this.doorSceneDone && !this.refusalScene && this.player.x >= REFUSAL_TRIGGER_X) {
      this.refusalScene = new RefusalScene({ playerX: this.player.x });
      this.player.vx = 0;
      this.player.facing = 1;
    }
    if (this.refusalScene) {
      this.updateRefusal(delta);
    }
  }

  /**
   * The throw-away, staged in the slice. The scene owns control; the world and
   * interface it tears down are the live ones, not a reconstruction.
   */
  updateRefusal(delta) {
    const scene = this.refusalScene;
    scene.update(delta);
    this.player.x = scene.playerX;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.jumpBuffer = 0;
    this.player.dashTimer = 0;

    const spoken = this.refusalNarrated;
    const at = (seconds, key) => scene.time > seconds && !spoken[key] && (spoken[key] = true);
    // Beat edges mirror RefusalScene's NARRATION_WINDOWS; `verify:pacing` holds
    // the two in agreement.
    if (at(REFUSAL_BEATS.oneMore, 'coldOpenOneMore')) this.narration.playSequence('coldOpenOneMore');
    if (at(REFUSAL_BEATS.claimCredit, 'packDiscard')) this.narration.playSequence('packDiscard');
    // The fake update's theme stops the instant the backpack leaves the ZIP's
    // hand, so the collapse plays in silence.
    if (at(REFUSAL_BEATS.discard, 'musicCut')) this.events.emit('audio:stop');

    // The refusal is the ZIP's, so it has to be visible as an action.
    const refusal = scene.refusal;
    if (refusal?.throwing) this.player.poseAt('throw', refusal.progress);
    else if (refusal) this.player.poseAt('point', 0);
    else this.player.poseAt('idle', 0);

    // The pack and the axe leave together, at the throw.
    if (scene.discarded && this.hasPack) {
      this.hasPack = false;
      this.player.hasTool = false;
    }

    if (scene.done) {
      this.refusalScene = null;
      this.player.poseAt(null);
      this.startColdOpen();
    }
  }

  /**
   * The backpack arrival.
   *
   * Narration is keyed to the scene's beats rather than queued, matching the door
   * and the refusal, so a skip cannot strand a line behind the sequence. The
   * group is named literally at the call site because `verify:narration` scans
   * this file for it.
   */
  updatePackIntro(delta) {
    const scene = this.packIntro;
    scene.update(delta);

    if (scene.time > PACK_INTRO_BEATS.offer && !this.packIntroSpoke) {
      this.packIntroSpoke = true;
      this.narration.playSequence('packOffer');
    }

    // The scene owns the position for its whole length, so the pose is driven
    // explicitly rather than read off the physics state.
    this.player.x = scene.playerX;
    this.player.facing = 1;
    const receiving = scene.receiving;
    if (receiving) this.player.poseAt('receive', receiving.progress);
    else this.player.poseAt(scene.walking ? 'run' : 'idle', 0);

    if (scene.pack && !this.packLandedSounded && scene.time >= PACK_INTRO_BEATS.packLanded) {
      this.packLandedSounded = true;
      this.events.emit('audio:play', { name: 'hit' });
    }

    // The pack grants hand-gathering only. The axe is not in it — that has to be
    // crafted at the station further along, which is the whole point of this
    // restructure: the tool is earned, not handed over.
    if (scene.granted && !this.hasPack) {
      this.hasPack = true;
      this.player.hasTool = false;
      this.events.emit('audio:play', { name: 'star' });
    }

    if (scene.done) {
      this.player.poseAt(null);
      this.player.vx = 0;
      this.packIntro = null;
    }

    this.cameraX = 0;
  }

  /**
   * One strike against the nearest prop.
   *
   * Returns true when the swing connected, not when the prop was harvested —
   * those are different events now, and conflating them is how a gate ends up
   * proving a tree fell in one hit.
   */
  gatherNearby() {
    const slice = this.slice;
    if (!slice || !this.sliceGatherPrompt) return false;
    if (this.sliceSwingTimer > 0) return false;
    // Nothing can be worked before the backpack grants the verb. The prompt is
    // suppressed during the intro too, but the action is bound directly to a
    // key, so refusing it here is what actually holds.
    if (!this.hasPack) return false;
    const centre = this.player.x + this.player.width / 2;
    // A tree that is already coming down is no longer a target. Without the
    // felled check it stays strikeable through its whole fall animation, and
    // the hit count runs away.
    const item = slice.props.find((entry) => !entry.gathered && !entry.felled
      && Math.abs(entry.x - centre) < this.workReach);
    if (!item) return false;

    const profile = HARVEST[item.kind] ?? HARVEST.grass;
    // Trees and rock cannot be worked by hand. Refusing here is what makes the
    // axe worth crafting: without it the felling stretch is inert, and the
    // prompt over the prop tells the player why.
    if (profile.tool && this.player.hasTool !== true) {
      this.sliceToast = { text: 'NEED AN AXE', seconds: 1.2 };
      return false;
    }
    this.sliceSwingTimer = profile.swing;
    this.player.startWork(WORK_ANIMATION[item.kind] ?? 'pick', profile.swing);

    // The swing starts here; it does not land here. Everything the strike does —
    // the hit, the debris, the recoil, the payout — waits for the tool to reach
    // the material, or the tree loses a chunk while the axe is still overhead.
    this.pendingStrike = {
      item,
      timer: profile.swing * IMPACT_AT,
      away: item.x >= centre ? 1 : -1,
    };
    return true;
  }

  /**
   * The door scene's clock.
   *
   * The player has no control here; the ZIP is posed by the scene. Narration
   * groups are named literally at each call site because `verify:narration`
   * reads this file to work out what a run can actually reach, and routing them
   * through a variable would hide them from that scan and from anyone reading
   * for reachability.
   */
  updateDoorScene(delta) {
    const scene = this.doorScene;
    advanceDoorScene(scene, delta);
    // The ZIP holds the accusation until the door is gone, then drops the arm.
    this.player.posedState = isPointing(scene) ? 'point' : null;
    this.player.x = BENCH_X - 190;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.jumpBuffer = 0;
    this.player.dashTimer = 0;

    if (!scene.spoke.refusal && scene.time >= DOOR_BEATS.refusal) {
      scene.spoke.refusal = true;
      this.narration.playSequence('doorRefusal');
    }
    if (!scene.spoke.relent && scene.time >= DOOR_BEATS.relent) {
      scene.spoke.relent = true;
      this.narration.playSequence('doorDelete');
    }
    if (!scene.spoke.gone && scene.time >= DOOR_BEATS.goneTalk) {
      scene.spoke.gone = true;
      this.narration.playSequence('doorGone');
    }
    if (scene.doorRemoved && !this.doorDeleteSounded) {
      this.doorDeleteSounded = true;
      this.events.emit('audio:play', { name: 'reorder' });
    }

    // The camera holds the door and the ZIP in frame together; the argument is
    // between them and cutting either one out of it loses the joke.
    const target = BENCH_X - 250;
    this.cameraX += (target - this.cameraX) * Math.min(1, delta * 4);
    this.cameraX = Math.max(0, Math.min(this.slice.length - 1280, this.cameraX));

    if (scene.finished) {
      // Control returns. The player walks through the doorway that no longer
      // exists and keeps playing — the refusal interrupts that walk later,
      // rather than following the door as a second cutscene back to back.
      this.player.poseAt(null);
      this.doorScene = null;
      this.doorSceneDone = true;
    }
  }

  /** Skipping lands on the same end state the timeline reaches. */
  skipDoor() {
    if (!this.doorScene) return false;
    skipDoorScene(this.doorScene);
    this.player.poseAt(null);
    this.doorScene = null;
    this.doorSceneDone = true;
    return true;
  }

  /** Skipping the refusal lands on the dungeon, exactly as the timeline does. */
  skipRefusal() {
    if (!this.refusalScene) return false;
    this.refusalScene = null;
    this.hasPack = false;
    this.player.hasTool = false;
    this.player.poseAt(null);
    this.events.emit('audio:stop');
    this.startColdOpen();
    return true;
  }

  /** The moment the tool connects. Called from the slice update, not from input. */
  resolveStrike(slice) {
    const strike = this.pendingStrike;
    if (!strike) return false;
    const item = strike.item;
    this.pendingStrike = null;
    if (!item || item.gathered) return false;

    item.hits += 1;
    // Recoil away from the player, so the strike reads as directional.
    item.lean = 0.09 * strike.away;
    item.shake = 1;
    this.spawnChips(slice, item, strike.away);

    if (item.hits < item.required) {
      this.events.emit('audio:play', { name: 'hit' });
      return true;
    }

    // Tall things fall before they pay out; everything else pays immediately.
    const profile = HARVEST[item.kind] ?? HARVEST.grass;
    if (profile.felling) {
      item.felled = true;
      item.fall = 0.0001;
    } else {
      this.completeHarvest(slice, item);
    }
    return true;
  }

  /** Yield, counter, score and toast. Fires once, on the last hit. */
  /**
   * Build the axe at the crafting station.
   *
   * A real transaction: the recipe's materials must have been gathered, they are
   * spent, and the tool is granted. It is the one thing in the fake update that
   * actually resolves — which is exactly what makes the door refusing the next
   * step land, and what makes throwing the axe away later a loss.
   *
   * Returns true only when an axe was crafted, so a press that cannot craft
   * falls through to a gather attempt rather than being swallowed.
   */
  tryCraftAxe() {
    const slice = this.slice;
    if (!slice || this.packIntro) return false;
    if (slice.axeCrafted || this.player.hasTool === true) return false;
    const centre = this.player.x + this.player.width / 2;
    if (Math.abs(slice.craftX - centre) > 130) return false;
    if (!canCraftAxe(slice.counts)) {
      this.sliceToast = { text: `NEED ${AXE_COST_LABEL}`, seconds: 1.6 };
      return false;
    }
    for (const [mat, need] of Object.entries(AXE_COST)) slice.counts[mat] -= need;
    slice.axeCrafted = true;
    this.player.hasTool = true;
    this.player.poseAt('receive', 1);
    this.craftPoseTimer = 0.5;
    this.sliceToast = { text: 'AXE CRAFTED', seconds: 1.8 };
    this.events.emit('audio:play', { name: 'star' });
    this.score.addEvent('craft-axe', GATHER_SCORE * 4, { id: 'axe' });
    this.narration.play('craftAxe', { now: this.narrationClock, priority: true });
    return true;
  }

  completeHarvest(slice, item) {
    if (item.gathered) return;
    item.gathered = true;
    slice.counts[item.yield] = (slice.counts[item.yield] ?? 0) + item.count;
    this.sliceToast = { text: `+${item.count} ${item.yield}`, seconds: 1.5 };
    this.events.emit('audio:play', { name: 'star' });
    this.score.addEvent('fake-gather', GATHER_SCORE, { id: item.id });
  }

  spawnChips(slice, item, away) {
    const count = item.kind === 'rock' ? 5 : 4;
    for (let index = 0; index < count; index += 1) {
      slice.chips.push({
        x: item.x + away * 14,
        y: SLICE_GROUND_Y - 40 - Math.random() * 26,
        vx: away * (60 + Math.random() * 130),
        vy: -110 - Math.random() * 120,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 14,
        life: 0.7 + Math.random() * 0.35,
        kind: item.kind,
      });
    }
  }

  startColdOpen() {
    this.phase = 'prologue';
    this.finished = false;
    this.result = null;
    this.victoryHold = null;
    this.arena = null;
    this.currentZone = 'boss';
    this.bossTime = 0;
    this.burst = 0;
    this.burstFlash = 0;
    this.hasStarBurst = false;
    // Cleared on entry so a retry cannot inherit a half-finished callback and
    // freeze the fight it was supposed to interrupt.
    this.axeBlame = null;
    this.player.poseAt(null);
    this.coldOpen = new ColdOpenScene();
    // One latch map for everything the cold open fires once — narration beats
    // and the story-mode cards alike.
    this.coldOpenNarrated = {};
    this.letterbox.open();
    this.cards.clear();
    this.updateNotesTimer = 0;
    this.player.worldWidth = 1280;
    this.player.respawn(190, DUNGEON_FLOOR_Y - 92);
    this.cameraX = 0;
    this.cameraY = 0;
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.narration.reset();
    // Silence on entry: the update's music was cut at the throw, in the refusal.
    // The dungeon's own theme comes in once the room settles.
  }

  updateColdOpen(delta) {
    const scene = this.coldOpen;
    // The scene nulls itself when it hands over to the first fight.
    if (!scene) return;
    this.narration.update(this.narrationClock);
    scene.update(delta);

    // The pitch, the throw, and the collapse all happened in the slice, in
    // RefusalScene. This scene opens on the bare dungeon with the ZIP walking in
    // carrying nothing.
    if (scene.walking) this.player.poseAt('run', 0);
    else if (!scene.interactive) this.player.poseAt('idle', 0);

    // Narration is keyed to beats rather than a queue, so a skip cannot leave
    // lines stranded behind the sequence.
    //
    // Each group is named literally at its call site rather than passed through a
    // helper. `verify:narration` scans this file for the group a cue belongs to,
    // and a helper taking the group as an argument hides the call site from that
    // scan — and from anyone reading for reachability, which is the whole point
    // of the check.
    const spoken = this.coldOpenNarrated;
    const at = (seconds, key) => scene.time > seconds && !spoken[key] && (spoken[key] = true);
    // Story mode. The bars answer to control, not to the scene: closed while the
    // sequence is running, open the instant the player can move. Held bars over
    // live play are an automatic rejection in the visual gate.
    const story = scene.storyMode;
    if (story) {
      if (story.barsClosed) this.letterbox.close();
      else this.letterbox.open();
      if (!spoken.storyAnnounce) {
        spoken.storyAnnounce = true;
        for (const card of ENABLE_CARDS) this.cards.push(card.text, 1.5, { kind: 'system' });
        this.events.emit('audio:play', { name: 'reorder' });
      }
      if (story.chapter && !spoken.storyChapterCard) {
        spoken.storyChapterCard = true;
        this.cards.pushChapter(story.chapter);
      }
    }
    this.letterbox.update(delta);
    this.cards.update(delta);

    // The room settles into the straight-faced final-boss theme. The music cut
    // itself happened at the throw, back in the refusal.
    if (at(COLD_OPEN_BEATS.dungeonSettled, 'dungeonMusic')) this.events.emit('audio:zone', { zone: 'boss' });

    if (at(COLD_OPEN_BEATS.relent, 'coldOpenRelent')) this.narration.play('coldOpenRelent', { now: this.narrationClock, priority: true });
    if (at(COLD_OPEN_BEATS.storyChapter, 'storyChapter')) this.narration.play('storyChapter', { now: this.narrationClock, priority: true });
    // The dungeon is quiet on purpose. One callback, then nothing until the star.
    if (at(COLD_OPEN_BEATS.quiet, 'dungeonQuiet')) this.narration.play('dungeonQuiet', { now: this.narrationClock, priority: true });
    if (at(COLD_OPEN_BEATS.offer, 'coldOpenOffer')) this.narration.play('coldOpenOffer', { now: this.narrationClock, priority: true });

    if (scene.interactive) {
      // Control is back: release the scripted pose so physics animation resumes.
      // Nothing else poses during the prologue, so clearing every frame is safe.
      this.player.poseAt(null);
      // The lore lands over live play rather than in another held beat.
      //
      // It is the same two objects `dungeonQuiet` already dismissed — the pack
      // and the recipe pages — narrated a second time, portentously, now that
      // the game thinks it is a prestige story. Playing it over an ordinary walk
      // is funnier than stopping the player to hear it, and it keeps this out of
      // the cutscene, which is long enough.
      if (!spoken.storyLore) {
        spoken.storyLore = true;
        this.narration.play('storyLore', { now: this.narrationClock, priority: true });
      }
      // Control returns for the one thing the player actually does.
      const horizontal = this.input.getHorizontal();
      if (this.input.isJumpHeld?.() && this.player.grounded) this.player.requestJump(this.touchAssist);
      this.player.update(delta, { horizontal }, [{
        id: 'cold-floor', x: 0, y: DUNGEON_FLOOR_Y, runtimeX: 0, runtimeY: DUNGEON_FLOOR_Y,
        width: 1280, height: 44, active: true, collisionEnabled: true,
      }]);
      const star = scene.starPosition;
      if (star && !scene.starCollected
        && Math.abs((this.player.x + this.player.width / 2) - STAR_REST_X) < 96
        && Math.abs((this.player.y + this.player.height / 2) - STAR_REST_Y) < 130) {
        scene.starCollected = true;
        this.hasStarBurst = true;
        this.updateNotesTimer = 3.4;
        this.events.emit('audio:play', { name: 'win' });
        this.ui.showZoneBanner('SUPER SPECIAL STAR ACQUIRED');
        this.score.addEvent('star-burst-unlocked', BURST_UNLOCK_SCORE, {});
      }
    } else {
      // Scripted walk-in.
      this.player.x = scene.playerX;
      this.player.y = DUNGEON_FLOOR_Y - 92;
      this.player.vx = 0;
      this.player.vy = 0;
    }

    if (this.updateNotesTimer > 0) {
      this.updateNotesTimer -= delta;
      if (this.updateNotesTimer <= 0) {
        this.coldOpen = null;
        this.startBossAct();
      }
    }
  }

  startBossAct({ retry = false } = {}) {
    const fullRatings = Math.max(1, Number(this.modeConfig.ratings) || 3);
    // The boss is a checkpointed encounter. Entering it and retrying it both
    // begin from the same full allowance instead of snapshotting damage carried
    // in from the fake update or the previous attempt.
    this.player.ratings = fullRatings;
    this.hitGrace = 0;
    this.lostStars.length = 0;
    this.player.stun = 0;
    if (!retry) {
      this.bossEntryCheckpoint = {
        scoreState: this.score.snapshot(),
        ratings: fullRatings,
        hasStarBurst: this.hasStarBurst !== false,
        hasBoomerang: true,
        vnChoice: this.level?.vnChoice ?? null,
      };
    }
    this.rearrange = null;
    this.coldOpen = null;
    this.slice = null;
    this.ui.setRearrangeMode?.(false);
    this.phase = 'boss';
    this.finished = false;
    this.result = null;
    this.victoryHold = null;
    this.arena = createBossArena();
    this.currentZone = 'boss';
    this.bossTime = 0;
    this.burst = 0;
    this.burstFlash = 0;
    this.burstShake = 0;
    this.playerStrikeCooldown = 0;
    this.firstBurstUsed = false;
    this.bossSpokeNearDeath = false;
    this.actStartScore = this.score.score;
    this.hasStarBurst = this.hasStarBurst !== false;
    // The disc is Act 3's verb and Act 4 inherits it: the arena's damage table
    // has a disc entry and the boss is balanced expecting three damage sources.
    // Reaching the fight through the boss unlock skips Act 3's powerup, so
    // without this the disc branch is unreachable and the fight is star-burst
    // only - which is how it shipped to a play-test.
    this.hasBoomerang = true;
    this.boomerang = null;
    // The fight opens as a character entrance rather than a spawn. Bars stay
    // shut for the introduction and retract when the fight actually starts.
    this.bossIntro = retry ? null : { seconds: BOSS_INTRO_SECONDS, carded: false, spoke: false };
    this.cinematicMoment = null;
    this.finisherDone = false;
    this.finisherRecovers = 0;
    this.vnReunion = null;
    if (retry) this.letterbox.open();
    else this.letterbox.close();
    this.storyPhaseCarded = {};
    this.player.worldWidth = 1280;
    this.player.respawn(180, ARENA_FLOOR_Y - 92);
    this.player.ratings = fullRatings;
    // The fight races its own ghost, on its own key, timed by its own clock.
    // The update slice deliberately has none: it is a walk through a joke, not a
    // skill test, and its 3600px space would need its own bounds for nothing.
    this.ghostRecording = [];
    this.nextGhostSampleAt = 0;
    this.ghostPlayback = null;
    this.ghostAheadTime = 0;
    this.ghostNarrated = false;
    this.ghostData = this.settings.showLocalGhost !== false && !this.settings.reducedMotion
      ? this.ghosts?.load('boss') ?? null
      : null;
    this.cameraX = 0;
    this.cameraY = 0;
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.narration.reset();
    if (!retry) this.narration.enqueue('boss', { once: true, keep: true });
    else this.speakTaunt(this.arena.boss, 'positive', 0, 4.2);
    this.events.emit('audio:zone', { zone: 'boss' });
    this.ui.showZoneBanner(retry ? `RETRY · ${this.arena.boss.name}` : this.arena.boss.name);
  }

  bossCollidables() {
    return this.arena.platforms.filter((item) => item.active !== false);
  }

  updateBoss(delta) {
    this.bossTime += delta;
    this.narration.update(this.narrationClock);
    this.letterbox.update(delta);
    this.cards.update(delta);

    this.updateGhost(delta);
    this.hitGrace = Math.max(0, this.hitGrace - delta);
    this.burstFlash = Math.max(0, this.burstFlash - delta);
    this.burstShake = Math.max(0, this.burstShake - delta);
    this.burst = Math.max(0, Math.min(1, this.burst - BURST_DECAY_PER_SECOND * delta));
    this.playerStrikeCooldown = Math.max(0, this.playerStrikeCooldown - delta);

    // The character entrance. Holds the fight — the boss does not act and the
    // player cannot — but only the fight. It sits below the housekeeping above
    // on purpose: an earlier version returned before `updateGhost`, which meant
    // the act's ghost recorder never started and the run banked zero samples.
    // Presentation must not switch off the systems it is standing in front of.
    if (this.bossIntro) {
      const intro = this.bossIntro;
      intro.seconds -= delta;
      const elapsed = BOSS_INTRO_SECONDS - intro.seconds;
      if (!intro.carded && elapsed >= BOSS_REVEAL_AT) {
        intro.carded = true;
        this.cards.pushChapter(CHAPTERS.boss);
        this.events.emit('audio:play', { name: 'reorder' });
      }
      if (!intro.spoke && elapsed >= BOSS_REVEAL_AT + 0.8) {
        intro.spoke = true;
        this.narration.play('storyBossIntro', { now: this.narrationClock, priority: true });
      }
      if (intro.seconds <= 0) {
        this.bossIntro = null;
        // Control returns, so the bars go. They are never held over live play.
        this.letterbox.open();
        this.speakTaunt(this.arena.boss, 'positive', 0, 4.2);
      }
      return;
    }

    // The axe callback holds the whole fight: no input, no boss brain, no
    // hazards. Everything else in this act can be argued over while dodging;
    // this line cannot, because it is the payoff for the abandoned update.
    if (this.axeBlame) {
      this.player.update(delta, { horizontal: 0 }, this.bossCollidables());
      this.updateAxeBlame(delta);
      return;
    }

    // The reunion. The boss is already dead, so nothing is being held back from
    // the player except the ending, which this hands over to when it finishes.
    if (this.vnReunion) {
      this.player.update(delta, { horizontal: 0 }, this.bossCollidables());
      this.updateVnReunion(delta);
      return;
    }

    // The one quick-time event. Holds the fight the same way the axe callback
    // does — the boss stops, the hazards stop, and the only live input is the
    // attack button, which is caught in `handleAction`.
    if (this.cinematicMoment) {
      this.player.update(delta, { horizontal: 0 }, this.bossCollidables());
      this.updateCinematicMoment(delta);
      return;
    }

    const horizontal = this.input.getHorizontal();
    if (this.input.isJumpHeld?.() && this.player.grounded) this.player.requestJump(this.touchAssist);
    this.player.update(delta, { horizontal }, this.bossCollidables());
    this.updateBoomerang(delta);
    this.updateLostStars(delta);

    const target = this.arena.boss;
    if (!target.defeated) this.updateBossBrain(delta, target);
    this.updateBossHazards(delta);

    if (this.player.ratings === 1 && !this.bossSpokeNearDeath) {
      this.bossSpokeNearDeath = true;
      this.narration.play('bossNearDeath', { now: this.narrationClock, priority: true });
    }
    if (this.player.y > this.arena.height + 160) this.applyBossHit('pit');
    if (this.player.ratings <= 0 && !this.finished) this.finishBossAct(false);
  }

  updateBossBrain(delta, target) {
    const phase = currentPhase(target);
    target.phase += delta;
    target.stunTimer = Math.max(0, target.stunTimer - delta);
    target.tauntTimer = Math.max(0, target.tauntTimer - delta);
    if (target.tauntTimer <= 0) target.taunt = null;

    // Slamming overrides drift: the boss commits to the floor and is punishable
    // on the way back up, which is the fight's main attack window.
    if (target.slamTimer > 0) {
      target.slamTimer -= delta;
      const t = Math.max(0, target.slamTimer);
      target.runtimeY = t > 0.55
        ? target.y + (1 - (t - 0.55) / 0.45) * 190
        : target.y + Math.max(0, t / 0.55) * 190;
      if (target.slamTimer <= 0) target.runtimeY = target.y;
    } else {
      target.runtimeX = target.x + Math.sin(target.phase * phase.driftSpeed) * phase.drift;
      target.runtimeY = target.y + Math.sin(target.phase * 0.9) * 14;
    }

    // Phase 1 into the shield.
    if (target.phaseIndex === 0 && target.rating <= PHASES[0].until) this.enterAcclaim(target);

    if (target.stunTimer <= 0 && target.slamTimer <= 0) {
      target.attackTimer -= delta;
      if (target.attackTimer <= 0) {
        target.attackTimer = phase.interval;
        const attack = phase.attacks[target.comboStep % phase.attacks.length];
        target.comboStep += 1;
        this.fireBossAttack(target, attack);
      }
    }
    this.checkBossStrike(target);
  }

  enterAcclaim(target) {
    target.phaseIndex = 1;
    target.shielded = true;
    target.shieldHits = 0;
    target.attackTimer = 0.9;
    this.speakTaunt(target, 'acclaim', 0, 4.4);
    this.score.addEvent('boss-phase', BOSS_PHASE_SCORE, { phase: 'acclaim' });
    this.events.emit('audio:play', { name: 'stamp' });
    this.ui.showZoneBanner('CRITICAL ACCLAIM');
    this.narration.play('bossShield', { now: this.narrationClock, priority: true });
    this.frameBossPhase('acclaim');
  }

  enterDesperate(target) {
    target.phaseIndex = 2;
    target.attackTimer = 1.0;
    // The arena gives way: both outer ledges break, tightening the fight.
    for (const item of this.arena.platforms) {
      if (item.breakable) item.active = false;
    }
    this.speakTaunt(target, 'desperate', 0, 4.2);
    this.score.addEvent('boss-phase', BOSS_PHASE_SCORE, { phase: 'desperate' });
    this.ui.showZoneBanner('DESPERATE');
    this.narration.play('bossDesperate', { now: this.narrationClock, priority: true });
    this.frameBossPhase('desperate');
  }

  /**
   * Phase-transition framing: a card naming the act, as though three parameter
   * changes were structured drama.
   *
   * Deliberately does NOT close the letterbox. The fight is live here — the boss
   * is still attacking and the player is still dodging — and bars over live play
   * are an automatic rejection in the visual gate. The card alone carries it, and
   * the joke survives: the game is narrating its own acts while you are busy.
   */
  frameBossPhase(phaseId) {
    if (this.storyPhaseCarded[phaseId]) return;
    this.storyPhaseCarded[phaseId] = true;
    const text = PHASE_CARDS[phaseId];
    if (text) this.cards.push(text, PHASE_CARD_SECONDS, { kind: 'phase' });
    // Only the first transition gets a line; the second would make a running gag
    // out of something that works once.
    if (phaseId === 'acclaim') {
      this.narration.play('storyPhase', { now: this.narrationClock, priority: true });
    }
  }

  speakTaunt(target, phaseId, lineIndex = 0, seconds = 3.8) {
    const pool = TAUNTS[phaseId] ?? [];
    if (!pool.length) return false;
    const index = Math.max(0, Math.min(pool.length - 1, Number(lineIndex) || 0));
    target.taunt = pool[index];
    target.tauntTimer = Math.max(2.6, Number(seconds) || 3.8);
    target.tauntHistory ??= [];
    if (!target.tauntHistory.includes(target.taunt)) target.tauntHistory.push(target.taunt);
    // The axe taunt is the one line in the fight that lands on the narrator
    // rather than the player, so the ZIP stops fighting and says so. Everything
    // else the boss says is just trash talk.
    if (target.taunt === AXE_TAUNT && !this.axeBlame) this.startAxeBlame();
    return true;
  }

  /**
   * The mid-fight callback.
   *
   * The boss asks whether the axe was ever crafted, and the honest answer is
   * that the narrator threw it away. The ZIP turns out of the fight and puts
   * that on record, the same way it did at the door.
   *
   * The fight genuinely stops for this: projectiles are cleared and the boss
   * holds. Running an argument over an active bullet pattern means the player is
   * dodging instead of reading, and the line is the payoff for an act's worth of
   * abandoned crafting.
   */
  startAxeBlame() {
    this.axeBlame = createAxeBlame();
    this.arena.projectiles.length = 0;
    this.arena.axes.length = 0;
    this.player.vx = 0;
    this.player.posedState = 'point';
  }

  updateAxeBlame(delta) {
    const scene = this.axeBlame;
    advanceAxeBlame(scene, delta);
    if (!scene.spoke && scene.time >= AXE_BLAME_BEATS.reply) {
      scene.spoke = true;
      this.narration.playSequence('axeBlame');
    }
    // The boss waits. Its attack timer is held rather than reset so the fight
    // resumes on the same rhythm it paused on.
    this.arena.boss.attackTimer = Math.max(this.arena.boss.attackTimer, 0.9);
    if (scene.finished) {
      this.axeBlame = null;
      this.player.poseAt(null);
      // The question belonged to the held exchange; do not let it float over
      // resumed combat after the ZIP and narrator have answered it.
      this.arena.boss.taunt = null;
      this.arena.boss.tauntTimer = 0;
    }
  }

  startCinematicMoment() {
    // Once the player has missed enough times the prompt becomes unfailable, so
    // the fight cannot become an unwinnable recover loop.
    const forced = (this.finisherRecovers ?? 0) >= MAX_RECOVERS;
    this.cinematicMoment = createCinematicMoment({ forced });
    // Clear the air. A prompt competing with three review projectiles is not a
    // cinematic moment, it is a hit the player could not avoid.
    this.arena.projectiles.length = 0;
    this.arena.axes.length = 0;
    this.player.vx = 0;
    // Bars in. There is no gameplay to box here — the fight is held and the only
    // live input is one button — so this is the one place in the act where the
    // letterbox sits over something the player can interact with.
    this.letterbox.close();
    this.events.emit('audio:play', { name: 'stamp' });
    // "Use the star" belongs here — the moment it is actually usable — not back
    // in the shield phase where it used to fire far too early.
    this.narration.play('bossFinisherPrompt', { now: this.narrationClock, priority: true });
  }

  updateCinematicMoment(delta) {
    const moment = this.cinematicMoment;
    advanceCinematicMoment(moment, delta);

    // A landed prompt fires the Star Burst finisher, once, the instant it
    // resolves. A missed one lets the boss recover instead.
    if (moment.outcome === 'clash' && !moment.executed) {
      moment.executed = true;
      this.executeFinisher();
    }

    if (moment.outcome === 'clash' && !moment.spoke && clashProgress(moment) >= 0.45) {
      moment.spoke = true;
      this.narration.play('storyQte', { now: this.narrationClock, priority: true });
    }

    this.arena.boss.attackTimer = Math.max(this.arena.boss.attackTimer, 0.9);

    if (moment.finished) {
      if (moment.outcome === 'recover') this.recoverBoss();
      this.cinematicMoment = null;
      this.player.poseAt(null);
      // Control returns, so the bars go.
      this.letterbox.open();
    }
  }

  /**
   * The Star Burst, cashed in as the scripted finisher. Clears the arena, marks
   * the finisher spent so it cannot re-arm, and deals the killing damage the
   * floor otherwise holds back.
   */
  executeFinisher() {
    const target = this.arena?.boss;
    if (!target || target.defeated) return;
    this.finisherDone = true;
    this.burstFlash = Math.max(this.burstFlash, 0.34);
    if (this.settings.reducedMotion !== true) this.burstShake = Math.max(this.burstShake, 0.45);
    this.events.emit('audio:play', { name: 'win' });
    this.arena.projectiles.length = 0;
    this.arena.axes.length = 0;
    if (!this.firstBurstUsed) {
      this.firstBurstUsed = true;
      this.narration.play('bossFirstBurst', { now: this.narrationClock, priority: true });
    }
    this.damageBoss(target, target.rating, 'finisher');
  }

  /**
   * A missed finisher. The boss shrugs it off and its rating springs back above
   * the floor, so the player has to earn another prompt. After MAX_RECOVERS the
   * next prompt is created unfailable, so this cannot loop forever.
   */
  recoverBoss() {
    const target = this.arena?.boss;
    if (!target || target.defeated) return;
    this.finisherRecovers = (this.finisherRecovers ?? 0) + 1;
    target.rating = Math.max(target.rating, RECOVER_TO);
    target.stunTimer = 0;
    this.ui.showZoneBanner('IT SHRUGGED IT OFF');
    this.events.emit('audio:play', { name: 'bounce' });
  }

  fireBossAttack(target, kind) {
    const cx = target.runtimeX + target.width / 2;
    const cy = target.runtimeY + target.height;
    if (kind === 'reviews') {
      const lanes = target.shielded ? 4 : 3;
      for (let index = 0; index < lanes; index += 1) {
        const spread = (index - (lanes - 1) / 2) * 180;
        this.arena.projectiles.push({
          x: cx + spread, y: cy, vx: spread * 0.32, vy: 200 + (index % 2) * 55, radius: 15,
        });
      }
      this.events.emit('audio:play', { name: 'opinion' });
      return;
    }
    if (kind === 'slam') {
      target.slamTimer = 1.0;
      this.arena.shockwaves.push({ x: cx, life: 1.0, delay: 0.55 });
      this.events.emit('audio:play', { name: 'stamp' });
      return;
    }
    if (kind === 'axe') {
      // The axe from the recipe the player abandoned, thrown back at them.
      const direction = (this.player.x + this.player.width / 2) < cx ? -1 : 1;
      this.arena.axes.push({ x: cx, y: cy - 40, vx: direction * 330, vy: -120, spin: 0, life: 4 });
      if (!target.desperateFollowupShown) {
        target.desperateFollowupShown = true;
        this.speakTaunt(target, 'desperate', 1, 4.2);
      }
      this.events.emit('audio:play', { name: 'dash' });
    }
  }

  updateBossHazards(delta) {
    const arena = this.arena;
    const target = arena.boss;

    for (let index = arena.projectiles.length - 1; index >= 0; index -= 1) {
      const shot = arena.projectiles[index];
      shot.x += shot.vx * delta;
      shot.vy += 240 * delta;
      shot.y += shot.vy * delta;
      if (shot.y > arena.height + 60 || shot.x < -80 || shot.x > arena.width + 80) {
        arena.projectiles.splice(index, 1);
        continue;
      }
      if (this.hitsPlayer(shot.x, shot.y, shot.radius)) {
        arena.projectiles.splice(index, 1);
        this.applyBossHit('review');
      }
    }

    for (let index = arena.axes.length - 1; index >= 0; index -= 1) {
      const axe = arena.axes[index];
      axe.life -= delta;
      axe.spin += delta * 14;
      axe.vy += 190 * delta;
      axe.x += axe.vx * delta;
      axe.y += axe.vy * delta;
      // Bounces once off the floor, so it stays a threat across the arena.
      if (axe.y > ARENA_FLOOR_Y - 20 && axe.vy > 0) { axe.y = ARENA_FLOOR_Y - 20; axe.vy = -290; }
      if (axe.life <= 0 || axe.x < -120 || axe.x > arena.width + 120) {
        arena.axes.splice(index, 1);
        continue;
      }
      if (this.hitsPlayer(axe.x, axe.y, 22)) {
        arena.axes.splice(index, 1);
        this.applyBossHit('axe');
      }
    }

    for (let index = arena.shockwaves.length - 1; index >= 0; index -= 1) {
      const wave = arena.shockwaves[index];
      wave.life -= delta;
      wave.delay -= delta;
      if (wave.delay <= 0 && wave.delay > -0.3 && this.player.grounded
        && Math.abs((this.player.x + this.player.width / 2) - wave.x) < 340) {
        this.applyBossHit('slam');
      }
      if (wave.life <= 0) arena.shockwaves.splice(index, 1);
    }

    // The disc flies at the height it was thrown from, and the boss floats near
    // the top of the arena — so a throw connects from a jump or a ledge, not from
    // standing on the floor, which is the "skillfully jump and fight" the act is
    // meant to ask for. The vertical band is padded so a well-timed jump-throw
    // from the floor clips the boss's lower edge rather than missing by a few
    // pixels; the horizontal column still has to be aimed.
    const disc = this.boomerang;
    if (disc && target && !target.defeated && !disc.struck.has(target.id)
      && disc.x > target.runtimeX && disc.x < target.runtimeX + target.width
      && disc.y > target.runtimeY - 30 && disc.y < target.runtimeY + target.height + 60) {
      disc.struck.add(target.id);
      this.damageBoss(target, 0.28, 'disc');
    }
  }

  hitsPlayer(x, y, radius) {
    if (this.hitGrace > 0) return false;
    return x > this.player.x - radius && x < this.player.x + this.player.width + radius
      && y > this.player.y - radius && y < this.player.y + this.player.height + radius;
  }

  addBurst(amount) {
    this.burst = Math.max(0, Math.min(1, this.burst + amount));
    if (this.burst >= 1) this.events.emit('audio:play', { name: 'pin' });
  }


  damageBoss(target, amount, source) {
    if (target.defeated) return false;
    const isFinisher = source === 'finisher';

    // The Critical Acclaim shield is worn down by the disc and nothing else.
    // Melee bounces; the disc chips it; when the chips add up the acclaim comes
    // off and the fight opens up.
    if (target.shielded && !isFinisher) {
      if (source === 'disc') {
        target.shieldHits = (target.shieldHits ?? 0) + 1;
        this.events.emit('audio:play', { name: 'bounce' });
        // The axe question is an authored fight beat, not a parity accident in a
        // rotating pool. It lands on the second shield chip, before the third
        // breaks the shield, so every ordinary fight gets the complete callback.
        if (target.shieldHits === 2 && !target.axeTauntShown) {
          target.axeTauntShown = true;
          this.speakTaunt(target, 'acclaim', 1, 8.0);
        }
        if (target.shieldHits >= SHIELD_DISC_HITS) this.breakShield(target);
        else this.ui.showZoneBanner(`ACCLAIM HOLDING (${target.shieldHits}/${SHIELD_DISC_HITS})`);
      } else {
        this.events.emit('audio:play', { name: 'bounce' });
      }
      return false;
    }

    // Ordinary damage floors at the finisher threshold in the final phase: the
    // last of the rating can only come off through the scripted finisher.
    const raw = Number((target.rating - amount).toFixed(2));
    const floored = !isFinisher && currentPhase(target).id === TRIGGER_PHASE
      ? Math.max(FINISHER_FLOOR, raw)
      : Math.max(0, raw);
    const dealt = Number((target.rating - floored).toFixed(2));
    target.rating = floored;
    if (dealt > 0) {
      this.score.addEvent('boss-damage', Math.round(dealt * BOSS_DAMAGE_SCORE), { id: target.id });
      if (!isFinisher) this.addBurst(BURST_PER_HIT);
    }
    this.events.emit('audio:play', { name: isFinisher ? 'stamp' : 'strike' });
    if (target.rating <= 0) this.defeatBoss(target);

    // Arm the finisher prompt when ordinary damage has brought the boss to the
    // floor in the final phase. Not while one is already up, not after the kill,
    // and only if the star was actually earned in the cold open.
    if (!isFinisher
      && !this.cinematicMoment
      && !this.finisherDone
      && this.hasStarBurst
      && !target.defeated
      && currentPhase(target).id === TRIGGER_PHASE
      && target.rating <= FINISHER_FLOOR) {
      this.startCinematicMoment();
    }
    return true;
  }

  /** Take the acclaim shield off and move the fight into its final phase. */
  breakShield(target) {
    if (!target.shielded) return;
    target.shielded = false;
    target.shieldBroken = true;
    this.ui.showZoneBanner('CRITICAL ACCLAIM REMOVED');
    this.narration.play('bossShieldBreak', { now: this.narrationClock, priority: true });
    this.enterDesperate(target);
  }

  defeatBoss(target) {
    target.defeated = true;
    target.rating = 0;
    this.arena.projectiles.length = 0;
    this.arena.axes.length = 0;
    this.score.addEvent('boss-cleared', BOSS_CLEARED_SCORE, { id: target.id });
    this.ui.showFloatingScore(`CLEARED +${BOSS_CLEARED_SCORE}`, target.runtimeX, target.runtimeY);
    this.narration.play('bossDown', { now: this.narrationClock, priority: true });
    // The romance subplot gets its cooldown beat before the finale. It hands over
    // to the ending itself rather than running alongside it, so the two payoffs
    // do not compete.
    this.startVnReunion();
  }

  startVnReunion() {
    this.vnReunion = createVnReunion(this.level.vnChoice);
    this.arena.projectiles.length = 0;
    this.arena.axes.length = 0;
    this.player.vx = 0;
    // Story mode is still running, and this is a cutscene, so the bars come back.
    this.letterbox.close();
  }

  /**
   * Narration is keyed to the scene's beats. Each variant group is named
   * literally at its own call site rather than resolved from `scene.lines.group`
   * — `verify:narration` scans this file for group names, and a lookup would
   * hide all three from that scan and from anyone reading for reachability.
   */
  updateVnReunion(delta) {
    const scene = this.vnReunion;
    advanceVnReunion(scene, delta);
    // Derived state is written onto the scene rather than recomputed by every
    // reader. The renderer and the Act 4 gate both need the companion's position
    // and its bubbles, and two independent recomputations are two things that
    // can disagree about what is on screen.
    scene.companion = reunionCompanion(scene);
    scene.bubbles = reunionBubbles(scene);

    if (!scene.spokeVariant && scene.time >= VN_REUNION_BEATS.narrator) {
      scene.spokeVariant = true;
      if (scene.choice === 'love') this.narration.play('vnReunionLove', { now: this.narrationClock, priority: true });
      else if (scene.choice === 'average') this.narration.play('vnReunionAverage', { now: this.narrationClock, priority: true });
      else this.narration.play('vnReunionSkip', { now: this.narrationClock, priority: true });
    }
    if (!scene.spokeClose && scene.time >= VN_REUNION_BEATS.close) {
      scene.spokeClose = true;
      this.narration.play('vnReunionClose', { now: this.narrationClock, priority: true });
    }

    this.player.poseAt(isBaffled(scene) ? 'point' : 'idle', 0);

    if (scene.finished) {
      this.vnReunion = null;
      this.player.poseAt(null);
      this.letterbox.open();
      this.startEnding();
    }
  }

  checkBossStrike(target) {
    const reach = 30;
    const px = this.player.x - reach;
    const pw = this.player.width + reach * 2;
    const py = this.player.y - reach;
    const ph = this.player.height + reach * 2;
    const hit = px + pw > target.runtimeX && px < target.runtimeX + target.width
      && py + ph > target.runtimeY && py < target.runtimeY + target.height;
    if (!hit) return;
    if (this.player.isAttacking() && this.playerStrikeCooldown <= 0) {
      this.playerStrikeCooldown = 0.32;
      this.damageBoss(target, this.player.dashTimer > 0 ? 0.36 : 0.22, 'strike');
    }
  }

  applyBossHit(source) {
    if (this.hitGrace > 0) return;
    // Judge access suppresses damage. Act 4 was the one act whose damage path
    // never checked this, so an invincible review run could still be killed.
    if (this.invincible) {
      this.hitGrace = 1.2;
      this.events.emit('audio:play', { name: 'bounce' });
      if (source === 'pit') this.player.respawn(180, ARENA_FLOOR_Y - 92);
      return;
    }
    this.player.ratings = Math.max(0, this.player.ratings - 1);
    this.spawnLostStars(1);
    this.hitGrace = 1.9;
    this.player.stun = 0.42;
    this.score.takeHit('boss');
    this.events.emit('audio:play', { name: 'hit' });
    if (source === 'pit') this.player.respawn(180, ARENA_FLOOR_Y - 92);
  }

  startEnding() {
    this.phase = 'ending';
    // The ending owns the whole frame. Reuses the rearrangement's cutscene mode
    // so the rank, score and timer are not sitting over the finale still
    // counting a run that has already been won.
    this.ui.setRearrangeMode?.(true);
    this.ending = new EndingScene({
      reducedMotion: this.settings.reducedMotion === true,
      submissionTag: vnOutcome(this.level?.vnChoice)?.submissionTag ?? '',
    });
    this.endingSpoken = {};
    this.ui.clearInteraction();
    this.ui.closeOverlay();
    this.narration.reset();
    this.events.emit('audio:sting', { id: 'victory' });
  }

  updateEnding(delta) {
    const scene = this.ending;
    if (!scene) return;
    this.narration.update(this.narrationClock);
    scene.update(delta);

    // Named literally, for the same reason as the cold open above.
    const spoken = this.endingSpoken;
    const at = (seconds, key) => scene.time > seconds && !spoken[key] && (spoken[key] = true);
    if (at(4.6, 'endingWon')) this.narration.play('endingWon', { now: this.narrationClock, priority: true });
    if (at(9.1, 'endingHold')) this.narration.play('endingHold', { now: this.narrationClock, priority: true });
    if (at(13.4, 'endingTwist')) this.narration.playSequence('endingTwist');

    if (scene.done) {
      this.ending = null;
      this.ui.setRearrangeMode?.(false);
      this.phase = 'boss';
      this.finishBossAct(true);
    }
  }

  finishBossAct(won) {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'complete';
    const save = this.saves.state?.game ?? {};
    // Same rule as every other act: Practice and Judge post nothing.
    if (won && !this.practice) {
      save.bossCompletions = Number(save.bossCompletions ?? 0) + 1;
      if (this.score.score > Number(save.bossBestScore ?? 0)) save.bossBestScore = this.score.score;
      const bestTime = Number(save.bossBestTime ?? 0);
      const isBestTime = !bestTime || this.bossTime < bestTime;
      if (isBestTime) save.bossBestTime = this.bossTime;
      if (isBestTime && this.ghosts && this.ghostRecording.length > 1) {
        this.ghosts.save('boss', this.bossTime, this.ghostRecording);
      }
    }
    save.activeRun = null;
    this.saves.save();
    // Four acts. Called with no argument this wrote `fullRunBestActs: undefined`,
    // so a complete run recorded a score with no idea how much game it covered.
    if (won) {
      const bossTimeBonus = Math.max(0, Math.round(BOSS_TIME_BONUS_BASE - this.bossTime * 90));
      this.score.addEvent('boss-complete',
        BOSS_COMPLETE_SCORE + bossTimeBonus + this.player.ratings * ACT_RATING_BONUS,
        { timeBonus: bossTimeBonus });
    }
    const runTotal = won ? this.commitCumulativeScore(4) : null;
    this.result = {
      boss: true,
      won,
      failed: !won,
      seconds: this.bossTime,
      cleared: won ? 1 : 0,
      totalBosses: 1,
      ratings: this.player.ratings,
      score: this.score.score,
      actScore: Math.max(0, this.score.score - Number(this.actStartScore ?? 0)),
      runScore: runTotal ?? this.score.score,
      bestScore: Number(save.bossBestScore ?? this.score.score),
      bestTime: Number(save.bossBestTime ?? this.bossTime),
    };
    this.narration.reset();
    this.events.emit('audio:narration-stop');
    this.events.emit('audio:sting', { id: won ? 'victory' : 'failure' });
    this.ui.showResults(this.result);
  }

  // Solid geometry for the feed, minus any gate whose group has been cleared.
  feedCollidables() {
    return this.feed.platforms.filter((p) => (p.gateGroup ? !gateIsOpen(this.feed, p.gateGroup) : true));
  }

  updateFeed(delta) {
    this.feedTime += delta;
    // The feed runs its own loop and does not pass through stepSimulation, which
    // is the only other place this timer was decremented. Without this line the
    // first hit of any kind left hitGrace latched at 2.1 for the rest of the
    // act, and every later projectile, scroll-edge, and pit check returned early
    // on it. One hit disabled the whole third act's threat model, including the
    // pit recovery that puts a fallen player back on the level.
    this.hitGrace = Math.max(0, this.hitGrace - delta);
    this.narration.update(this.narrationClock);
    this.updateFeedTutorial(delta);
    // The pickup beat holds the player still so the throw and the return are
    // both legible before control returns.
    const horizontal = this.feedTutorial ? 0 : this.input.getHorizontal();
    if (!this.feedTutorial && this.input.isJumpHeld?.() && this.player.grounded) this.player.requestJump(this.touchAssist);
    this.player.update(delta, { horizontal }, this.feedCollidables());

    // The page scrolls whether the player moves or not, and never trails more
    // than a window behind the furthest point reached, so pausing is always felt.
    this.feedFurthestX = Math.max(this.feedFurthestX, this.player.x);
    this.feedEdgeX = Math.max(this.feedEdgeX + FEED_SCROLL_SPEED * delta, this.feedFurthestX - FEED_EDGE_WINDOW);
    // Reactive commentary on what Act 3 actually adds. One shot each per run, so
    // the narrator notices a thing once rather than repeating himself at it.
    for (const rival of this.feed.rivals) {
      if (rival.defeated) continue;
      const ahead = rival.runtimeX - this.player.x;
      if (ahead < 0 || ahead > 640) continue;
      if (rival.advert) {
        if (!this.feedSpoke.advert) {
          this.feedSpoke.advert = true;
          this.narration.play('popupAd', { now: this.narrationClock, priority: true });
        }
      } else this.speakRival(rival);
    }
    if (!this.feedSpoke.combat && this.feed.platforms.some((item) => item.gateGroup && !item.advert
      && !gateIsOpen(this.feed, item.gateGroup) && Math.abs(item.x - this.player.x) < 320)) {
      this.feedSpoke.combat = true;
      this.narration.play('feedCombat', { now: this.narrationClock, priority: true });
    }
    if (!this.feedSpoke.ranged && this.feed.projectiles.length) {
      this.feedSpoke.ranged = true;
      this.narration.play('feedRanged', { now: this.narrationClock, priority: true });
    }
    if (!this.feedSpoke.edge
      && this.player.x + this.player.width < this.feedEdgeX + FEED_EDGE_GRACE + 150) {
      this.feedSpoke.edge = true;
      this.narration.play('feedEdge', { now: this.narrationClock, priority: true });
    }
    this.updateFeedRivals(delta);
    this.updateFeedProjectiles(delta);
    this.checkFeedStrike();
    this.updateBoomerang(delta);
    this.updateGhost(delta);
    this.score.update(delta);
    this.checkFeedStars();
    this.checkFeedPowerup();
    this.updateFeedCheckpoint();
    this.checkFeedEdge();
    this.updateLostStars(delta);

    // Camera leads slightly so the player can see what is coming.
    const targetX = this.player.x - 420;
    this.cameraX += (targetX - this.cameraX) * Math.min(1, delta * 6);
    this.cameraX = Math.max(0, Math.min(FEED_LENGTH - 1280, this.cameraX));
    this.cameraY = 0;

    if (this.player.y > this.feed.height + 200) this.applyFeedHit('pit');
    if (this.player.x > feedFinishX() && !this.finished) this.finishFeed(true);
  }

  updateFeedRivals(delta) {
    for (const rival of this.feed.rivals) {
      if (rival.defeated) continue;
      rival.phase += delta;
      rival.runtimeY = rival.baseY + Math.sin(rival.phase * 1.6) * rival.bob;
      if (!rival.ranged) continue;
      // Only rivals near the player bother shooting, so the level does not open
      // with a wall of projectiles from off screen.
      const distance = rival.runtimeX - (this.player.x + this.player.width / 2);
      if (distance < -260 || distance > 1180) continue;
      rival.fireTimer += delta;
      if (rival.fireTimer < rival.fireInterval) continue;
      rival.fireTimer = 0;
      this.feed.projectiles.push({
        id: rival.id + '-shot-' + Math.round(this.feedTime * 100),
        x: rival.runtimeX,
        y: rival.runtimeY + rival.height / 2,
        vx: -PROJECTILE_SPEED,
        life: 6,
      });
      this.events.emit('audio:play', { name: 'nearMiss' });
    }
  }

  updateFeedProjectiles(delta) {
    if (!this.feed.projectiles.length) return;
    for (const shot of this.feed.projectiles) {
      shot.life -= delta;
      shot.x += shot.vx * delta;
      if (this.hitGrace > 0 || shot.spent) continue;
      const withinX = shot.x > this.player.x - 10 && shot.x < this.player.x + this.player.width + 10;
      const withinY = shot.y > this.player.y - 10 && shot.y < this.player.y + this.player.height + 10;
      if (withinX && withinY) {
        shot.spent = true;
        this.applyFeedHit('opinion');
      }
    }
    this.feed.projectiles = this.feed.projectiles.filter((shot) => shot.life > 0 && !shot.spent && shot.x > this.cameraX - 400);
  }

  // A plain strike has the usual reach; a strike thrown during a dash reaches
  // further, which is the one new combat verb the Trending Feed adds.
  checkFeedStrike() {
    if (!this.player.isAttacking()) return;
    const dashing = this.player.dashTimer > 0;
    const reach = dashing ? DASH_STRIKE_REACH : ATTACK_REACH;
    const left = this.player.x - reach;
    const right = this.player.x + this.player.width + reach;
    const top = this.player.y - reach;
    const bottom = this.player.y + this.player.height + reach;
    for (const rival of this.feed.rivals) {
      if (rival.defeated) continue;
      const rx = rival.runtimeX;
      const ry = rival.runtimeY;
      if (rx + rival.width < left || rx > right || ry + rival.height < top || ry > bottom) continue;
      this.defeatRival(rival);
    }
  }

  // The ranged verb. One button: attack throws the disc if one is not already
  // out, and the existing strike arc doubles as the throw wind-up, so no new
  // control has to be taught mid-act.
  throwBoomerang() {
    if (!this.hasBoomerang || this.boomerang) return false;
    const facing = this.player.facing || 1;
    this.boomerang = {
      x: this.player.x + this.player.width / 2,
      y: this.player.y + this.player.height / 2,
      originX: this.player.x + this.player.width / 2,
      vx: facing * BOOMERANG_SPEED,
      spin: 0,
      returning: false,
      // A rival is struck at most once per throw, on the way out or the way back.
      struck: new Set(),
    };
    this.events.emit('audio:play', { name: 'dash' });
    return true;
  }

  updateBoomerang(delta) {
    const disc = this.boomerang;
    if (!disc) return;
    disc.spin += delta * 18;
    const centreX = this.player.x + this.player.width / 2;
    const centreY = this.player.y + this.player.height / 2;
    if (!disc.returning) {
      // Constant speed out to exactly its authored reach, then back.
      //
      // A first version decelerated instead, which meant the disc actually
      // stopped around 130px rather than the 430px the design called for, and
      // the turnaround test (`Math.sign(vx) === 0`) could never be true — the
      // sign flipped straight from 1 to -1, so it would have flown backwards
      // past the player instead of returning.
      disc.x += disc.vx * delta;
      if (Math.abs(disc.x - disc.originX) >= BOOMERANG_RANGE) disc.returning = true;
    } else {
      // Homes on the player rather than retracing, so it is always catchable
      // even if the player moved while it was out.
      const dx = centreX - disc.x;
      const dy = centreY - disc.y;
      const distance = Math.hypot(dx, dy) || 1;
      disc.x += (dx / distance) * BOOMERANG_SPEED * delta;
      disc.y += (dy / distance) * BOOMERANG_SPEED * delta;
      if (distance < 46) { this.boomerang = null; return; }
    }
    this.checkBoomerangHits();
  }

  checkBoomerangHits() {
    const disc = this.boomerang;
    if (!disc) return;
    // Guarded: in the boss fight there is no feed, and the boss is struck by the
    // disc in updateBossHazards instead. Without this the disc update threw the
    // moment it was used against the boss.
    for (const rival of this.feed?.rivals ?? []) {
      if (rival.defeated || disc.struck.has(rival.id)) continue;
      const rx = rival.runtimeX;
      const ry = rival.runtimeY;
      if (disc.x < rx - 18 || disc.x > rx + rival.width + 18) continue;
      if (disc.y < ry - 18 || disc.y > ry + rival.height + 18) continue;
      disc.struck.add(rival.id);
      this.defeatRival(rival);
    }
  }

  // Shared by the strike and the boomerang so a rival cleared at range scores
  // and reads exactly like one cleared up close.
  defeatRival(rival) {
    rival.hits -= 1;
    if (rival.hits > 0) { this.events.emit('audio:play', { name: 'bounce' }); return false; }
    rival.defeated = true;
    if (rival.advert) {
      this.score.addEvent('advert-closed', FEED_ADVERT_SCORE, { id: rival.id });
      this.events.emit('audio:play', { name: 'pin' });
      this.ui.showFloatingScore(`AD CLOSED +${FEED_ADVERT_SCORE}`, rival.runtimeX - this.cameraX, rival.runtimeY);
      if (!this.feedSpoke?.advertClosed) {
        if (this.feedSpoke) this.feedSpoke.advertClosed = true;
        this.narration.play('popupClosed', { now: this.narrationClock, priority: true });
      }
      return true;
    }
    this.feedDefeated += 1;
    this.score.rivalCombo();
    this.score.addEvent('rival-cleared', FEED_RIVAL_SCORE, { id: rival.id });
    this.events.emit('audio:play', { name: 'stamp' });
    this.ui.showFloatingScore(`CLEARED +${FEED_RIVAL_SCORE}`, rival.runtimeX - this.cameraX, rival.runtimeY);
    this.narration.play('feed', { now: this.narrationClock, priority: true });
    return true;
  }

  checkFeedStars() {
    const centreX = this.player.x + this.player.width / 2;
    const centreY = this.player.y + this.player.height / 2;
    for (const star of this.feed.stars) {
      if (star.collected || Math.hypot(centreX - star.x, centreY - star.y) > 48) continue;
      star.collected = true;
      const points = this.score.collectStar(star);
      this.events.emit('audio:play', { name: this.score.multiplier >= 4 ? 'combo' : 'star' });
      this.ui.showFloatingScore(`+${points}`, star.x - this.cameraX, star.y);
      this.checkRatingBack();
    }
  }

  checkFeedPowerup() {
    const powerup = this.feed.powerup;
    if (!powerup || powerup.collected) return;
    if (this.player.x + this.player.width < powerup.x || this.player.x > powerup.x + powerup.width) return;
    if (this.player.y + this.player.height < powerup.y || this.player.y > powerup.y + powerup.height) return;
    powerup.collected = true;
    this.hasBoomerang = true;
    // A scripted beat rather than a pickup jingle: the player has to see what
    // the thing does, because the rivals it answers were going unnoticed.
    this.feedTutorial = { seconds: 2.8, thrown: false };
    // Plant the character. Suppressing input alone left the run velocity intact,
    // so the ZIP slid several feet into its own scripted moment.
    this.player.vx = 0;
    this.events.emit('audio:play', { name: 'pin' });
    this.ui.showZoneBanner('RANGED ATTACK ACQUIRED');
    this.narration.play('feedPowerup', { now: this.narrationClock, priority: true });
  }

  // Holds the player still and throws once, so the arc and the return are both
  // seen before control comes back.
  updateFeedTutorial(delta) {
    const beat = this.feedTutorial;
    if (!beat) return;
    beat.seconds -= delta;
    if (!beat.thrown && beat.seconds < 2.2) {
      beat.thrown = true;
      this.player.requestAttack();
      this.throwBoomerang();
    }
    if (beat.seconds <= 0) this.feedTutorial = null;
  }

  checkFeedEdge() {
    if (this.hitGrace > 0) return;
    if (this.player.x + this.player.width > this.feedEdgeX - FEED_EDGE_GRACE) return;
    this.applyFeedHit('edge');
  }

  applyFeedHit(source) {
    if (this.hitGrace > 0) return;
    if (!this.invincible) this.player.ratings = Math.max(0, this.player.ratings - 1);
    this.score.takeHit('feed');
    this.spawnLostStars(1);
    this.hitGrace = 2.1;
    this.player.stun = 0.5;
    const resume = this.feedCheckpoint ?? this.feed.checkpoints[0];
    this.player.respawn(resume.x, resume.y);
    // The edge is pushed back behind the checkpoint. Without this the player
    // respawns already behind it and loses every rating within seconds.
    // Put the edge behind the checkpoint AND pull the furthest-point marker back
    // with it, or the recovery is undone on the very next frame.
    //
    // The edge floor is `feedFurthestX - FEED_EDGE_WINDOW`, and feedFurthestX
    // only ever grew. A player who reached 5200 and was caught respawned at the
    // 4290 checkpoint while the floor sat at 4340 — ahead of the checkpoint — so
    // the edge snapped straight back on top of them. They respawned already
    // behind the wall, were hit again the moment grace expired, and lost every
    // rating without ever being able to get back in front of it.
    this.feedEdgeX = Math.min(this.feedEdgeX, resume.x - 620);
    this.feedFurthestX = Math.min(this.feedFurthestX, resume.x);
    this.events.emit('audio:play', { name: 'hit' });
    this.ui.flashDamage();
    const group = source === 'edge' ? 'feed' : 'hit';
    this.narration.play(group, { now: this.narrationClock, priority: true });
    if (this.player.ratings <= 0) this.finishFeed(false);
  }

  updateFeedCheckpoint() {
    // Only a player standing on the level may claim a checkpoint. This used to
    // test x alone, which opened a bypass around every LOAD MORE gate: falling
    // into the pit in front of a gate carried the player's x past the checkpoint
    // beyond it while they dropped below the world, so the pit respawn then
    // placed them on the far side of a gate they never opened. The feed was
    // completable having cleared zero rivals, and the gate check could not see
    // it because the gate itself was solid and closed the whole time.
    if (!this.player.grounded) return;
    for (const point of this.feed.checkpoints) {
      if (this.player.x >= point.x && (!this.feedCheckpoint || point.x > this.feedCheckpoint.x)) {
        this.feedCheckpoint = point;
      }
    }
  }

  finishFeed(won = true) {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'complete';
    const save = this.saves.state?.game ?? {};
    if (won && !this.practice) {
      save.feedCompletions = Number(save.feedCompletions ?? 0) + 1;
      // Clearing the feed is what makes Act 4 available. Nothing else unlocks it,
      // so the acts stay in order for anyone playing straight through.
      save.bossUnlocked = true;
      const best = Number(save.feedBestTime ?? 0);
      const isBestTime = !best || this.feedTime < best;
      if (isBestTime) save.feedBestTime = this.feedTime;
      // Score is the boastable number. Act 3 kept only a time, which is why
      // rushing it felt like the whole game: there was nothing else to beat.
      const bestScore = Number(save.feedBestScore ?? 0);
      if (this.score.score > bestScore) save.feedBestScore = this.score.score;
      if (isBestTime && this.ghosts && this.ghostRecording.length > 1) {
        this.ghosts.save('feed', this.feedTime, this.ghostRecording);
      }
      // Completing the act is worth what completing an act is worth. Without
      // this the whole of Act 3 scored about 2,800 against the climb's 135,000,
      // so a player who stopped two acts early was barely behind one who
      // finished everything.
      const feedTimeBonus = Math.max(0, Math.round(FEED_TIME_BONUS_BASE - this.feedTime * 90));
      this.score.addEvent('feed-complete',
        FEED_COMPLETE_SCORE + feedTimeBonus + this.player.ratings * ACT_RATING_BONUS,
        { timeBonus: feedTimeBonus });
    }
    const feedRunTotal = won ? this.commitCumulativeScore(3) : null;
    save.activeRun = null;
    this.saves.save();
    this.result = {
      feed: true,
      won,
      failed: !won,
      seconds: this.feedTime,
      cleared: this.feedDefeated,
      totalRivals: this.feed.rivals.filter((rival) => !rival.advert).length,
      stars: this.feed.stars.filter((star) => star.collected).length,
      totalStars: this.feed.stars.length,
      ratings: this.player.ratings,
      bestTime: Number(save.feedBestTime ?? this.feedTime),
      bossUnlocked: Boolean(save.bossUnlocked),
      score: this.score.score,
      actScore: Math.max(0, this.score.score - Number(this.actStartScore ?? 0)),
      runScore: feedRunTotal ?? this.score.score,
      bestScore: Number(save.feedBestScore ?? this.score.score),
      climb: this.climbResultFrozen,
    };
    this.narration.reset();
    this.events.emit('audio:narration-stop');
    if (!won) {
      this.events.emit('audio:sting', { id: 'failure' });
      this.ui.showFeedResults(this.result);
      return;
    }
    this.player.celebrate(VICTORY_HOLD_SECONDS);
    this.events.emit('audio:play', { name: 'win' });
    this.victoryHold = { seconds: VICTORY_HOLD_SECONDS, complete: () => this.ui.showFeedResults(this.result) };
  }

  // Stored as soon as a line is spoken rather than through persistRun, which
  // skips the voting and summit phases and the non-continuable run modes. A
  // replay should open on fresh narration even if this run is abandoned.
  rememberNarrationVariants(line = null) {
    if (line?.id) this.heardLines?.add(line.id);
    if (!this.saves?.state?.game) return false;
    this.saves.state.game.narrationVariants = this.narration.variantSnapshot();
    this.saves.state.game.heardLines = [...(this.heardLines ?? [])];
    return this.saves.save();
  }

  persistRun() {
    if (!this.modeConfig.allowPersistentContinue || this.phase === 'voting' || this.phase === 'summit') return false;
    if (!this.saves.state || this.finished && this.result) return false;
    this.lastPersistAt = this.time;
    this.saves.state.game.activeRun = {
      assisted: true,
      zone: this.currentZone,
      checkpoint: this.lastCheckpoint,
      elapsed: this.time,
      ratings: this.player.ratings,
      scoreState: this.score.snapshot(),
      collectedStars: this.level.stars.filter((star) => star.collected).map((star) => star.id),
      completedZones: [...this.completedZones],
      sortPins: [...this.sortPins],
      sortPhase: this.level.sortPhase,
      vnChoice: this.level.vnChoice,
      trendGateScored: this.trendGateScored,
    };
    this.saves.state.game.lastZone = this.currentZone;
    return this.saves.save();
  }

  /**
   * What the on-screen contextual button should currently be, or null to hide
   * it. One button, never more than one meaning at a time — the whole reason
   * the touch layout stays inside five controls.
   */
  get touchContext() {
    if (this.phase === 'update') {
      if (this.doorScene || this.refusalScene || this.packIntro) return null;
      if (this.slice && !this.slice.axeCrafted && this.player.hasTool !== true) {
        const centre = this.player.x + this.player.width / 2;
        if (Math.abs(this.slice.craftX - centre) <= 130) return { action: 'interact', label: 'CRAFT', tone: 'gold' };
      }
      if (this.sliceGatherPrompt) return { action: 'interact', label: 'GATHER', tone: 'plain' };
      return null;
    }
    if (this.phase === 'boss') {
      if (this.cinematicMoment) return { action: 'attack', label: 'FINISH', tone: 'danger' };
      // The gold STAR button used to live here. The free special was removed
      // when the Star Burst became the scripted finisher, and `burstReady` was
      // never defined anywhere in the source — so this advertised a move that
      // could not fire, on a flag that was permanently undefined. The unlock
      // banner promised the same thing. Both are gone.
      return null;
    }
    if (this.phase === 'prologue' && this.coldOpen?.interactive) {
      return { action: 'interact', label: 'TAKE', tone: 'gold' };
    }
    if (this.currentZone === 'visual-novel' && !this.level?.vnChoice) {
      return { action: 'interact', label: 'TALK', tone: 'plain' };
    }
    return null;
  }

  /**
   * The HUD state. Wraps the per-phase builder so the touch context is attached
   * to whichever branch returns — a new phase cannot forget to carry it.
   */
  snapshot() {
    const state = this.buildSnapshot();
    state.touchContext = this.touchContext;
    // Same reasoning as touchContext: attached to whichever branch returns, so
    // the finisher prompt can name the right control in every phase.
    state.inputMethod = this.inputMethod;
    state.board = this.board?.chip(this.score.score) ?? null;
    state.ratingMax = Number(this.modeConfig.ratings ?? 3);
    state.starsToRating = STARS_PER_RATING - (this.score.stars % STARS_PER_RATING);
    return state;
  }

  buildSnapshot() {
    // Act 4 runs in a fixed arena, so the climb's derived values are meaningless
    // here: rank was computed from the player's arena Y against the world height
    // and read #74 during a boss fight, and the zone resolved to whichever climb
    // zone happened to share that coordinate. Same defect the feed had.
    if (this.phase === 'update' && this.slice) {
      return {
        rank: 1, score: this.score.score, multiplier: this.score.multiplier,
        ratings: this.player.ratings, time: this.sliceTime,
        zone: { id: 'update', name: 'THE UPDATE', accent: '#7fbf5a', bg: '#1a2c18', from: 0, to: 720 },
        practice: this.practice, mode: this.mode, phase: 'update',
        floodDistance: 9999, animation: this.player.animationState(9999), pins: 0,
        showRunTimer: false, ghostPlayback: null,
        votingStars: 0, defenseBonus: 0, votingStarTotal: 0, votingProgress: 0,
      };
    }
    if (this.phase === 'prologue') {
      return {
        rank: 1, score: this.score.score, multiplier: this.score.multiplier,
        ratings: this.player.ratings, time: 0,
        zone: { id: 'boss', name: 'BOSS FIGHT UPDATE', accent: '#f3c85b', bg: '#12100a', from: 0, to: 720 },
        practice: this.practice, mode: this.mode, phase: 'prologue',
        floodDistance: 9999, animation: this.player.animationState(9999), pins: 0,
        showRunTimer: false, ghostPlayback: null,
        votingStars: 0, defenseBonus: 0, votingStarTotal: 0, votingProgress: 0,
      };
    }
    if (this.phase === 'boss' && this.arena) {
      const target = this.arena.boss;
      return {
        // You are the one being challenged now, so the rank is the one you took.
        rank: 1,
        score: this.score.score,
        multiplier: this.score.multiplier,
        ratings: this.player.ratings,
        time: this.bossTime,
        zone: { id: 'boss', name: target?.name ?? 'BOSS', accent: '#f3c85b', bg: '#12100a', from: 0, to: 720 },
        practice: this.practice,
        mode: this.mode,
        phase: 'boss',
        floodDistance: 9999,
        animation: this.player.animationState(9999),
        pins: 0,
        showRunTimer: this.settings.showRunTimer !== false,
        ghostPlayback: null,
        votingStars: 0,
        defenseBonus: 0,
        votingStarTotal: 0,
        votingProgress: 0,
        bossRating: target?.rating ?? 0,
        bossShielded: Boolean(target?.shielded),
        burst: this.burst ?? 0,
        bossIndex: this.arena.index,
        bossTotal: this.arena.total,
      };
    }
    const progress = 1 - Math.max(0, Math.min(1, this.player.y / this.level.totalHeight));
    const votingDisplay = this.phase === 'voting' || Boolean(this.result?.voting);
    const pressureDistance = votingDisplay
      ? this.player.y - (this.recount?.y ?? -9999)
      : this.flood.y - this.player.y;
    return {
      rank: votingDisplay ? Number(this.result?.finalRank ?? this.projectedRank) : Math.max(2, Math.round(1061 - progress * 1059)),
      // Always the live running total. This used to show the frozen climb score
      // for the whole descent, so points earned there never appeared.
      score: this.score.score,
      multiplier: votingDisplay ? 1 : this.score.multiplier,
      ratings: this.player.ratings,
      // The feed has its own clock. Falling through to the climb's left the HUD
      // frozen on a time from two acts ago.
      time: votingDisplay
        ? Number(this.result?.votingTime ?? this.votingTime)
        : this.phase === 'feed' || this.result?.feed ? this.feedTime : this.time,
      zone: getZoneForY(this.player.y), practice: this.practice, mode: votingDisplay ? 'voting' : this.mode,
      phase: this.phase, floodDistance: pressureDistance,
      animation: this.player.animationState(pressureDistance), pins: this.sortPins.size,
      showRunTimer: this.settings.showRunTimer !== false, ghostPlayback: this.phase === 'summit' ? null : this.ghostPlayback,
      votingStars: this.votingStars, defenseBonus: this.defenseBonus,
      // Derived, not hardcoded: the HUD used to claim a fixed total that went
      // stale the moment descent pickups were added.
      votingStarTotal: this.level.stars.filter((star) => star.runPhase === 'voting').length,
      // How far down the descent the player has come, so the Voting Period can
      // state its objective and show progress toward it.
      votingProgress: votingDisplay
        ? Math.max(0, Math.min(1, this.player.y / getWorldBottomTriggerY()))
        : 0,
      // The Trending Feed measures distance travelled, not height. Without these
      // the HUD kept reporting the descent it had already left: a PROJECTED RANK
      // derived from climb height, a VOTING star tally, and a hint still telling
      // the player to descend.
      feedProgress: this.phase === 'feed' ? feedProgress(this.player.x) : 0,
      feedCleared: this.phase === 'feed' ? this.feedDefeated : 0,
      feedRivalTotal: this.phase === 'feed' ? (this.feed?.rivals?.filter((rival) => !rival.advert).length ?? 0) : 0,
    };
  }
}
