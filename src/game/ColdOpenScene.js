// The dungeon reveal: what is left after the update is thrown away.
//
// This scene used to be much bigger. It rebuilt the entire fake update — its
// own grass, trees, and copies of every interface panel — walked the ZIP into
// that reconstruction, and played the pitch, the refusal, and the throw against
// a duplicate of the level the player had just left. All of that moved into
// RefusalScene, which stages the throw in the real slice against the real
// interface, because throwing away a reconstruction of the thing is not the
// same joke as throwing away the thing.
//
// What remains here is only what the collapse reveals: a bare stone dungeon —
// the simplest space in the entire game — the prestige-story overcorrection,
// two quiet lines, and the star. The ZIP walks in from the wreckage of the
// slice with nothing, which is the point of everything that just happened.
//
// Scripted in its own scene for the same reasons as the rearrangement: it owns
// a timeline, it is skippable, and its end state is identical either way.

import { CHAPTERS } from './StoryMode.js';
import { groupSpeechSeconds } from './NarrationTiming.js';
import { clamp01, smooth } from './MathUtils.js';



// Chained from the real recordings, same contract as every scripted scene.
const SETTLED = 0.5;
const STORY_ON = 1.2;
// "Fair." lands inside the story-mode announcement, conceding over the cards.
const RELENT = STORY_ON + 3.2;
const CHAPTER_CARD = RELENT + groupSpeechSeconds('coldOpenRelent') + 1.6;
const CHAPTER_LINE = CHAPTER_CARD + 0.2;
const QUIET = CHAPTER_LINE + groupSpeechSeconds('storyChapter') + 1.6;
// The stillness after the quiet lines is deliberate — the recording manifest
// promises silence here so the next line lands harder. Two seconds, authored.
const OFFER = QUIET + groupSpeechSeconds('dungeonQuiet') + 2.0;

const BEATS = Object.freeze({
  dungeonSettled: SETTLED,
  // Having failed at survival crafting, the game overcorrects into a prestige
  // narrative experience. Three system cards, then the bars come in.
  storyModeOn: STORY_ON,
  // "Fair." — one word, but it is the narrator conceding, so it gets air.
  relent: RELENT,
  chapterCard: CHAPTER_CARD,
  storyChapter: CHAPTER_LINE,
  quiet: QUIET,
  // "Here. Have this instead." lands while the star is descending.
  offer: OFFER,
  starStart: OFFER + 0.2,
  starLanded: OFFER + 3.0,
  done: OFFER + 4.8,
});

export const COLD_OPEN_SECONDS = BEATS.done;
export { BEATS as COLD_OPEN_BEATS };

export const NARRATION_WINDOWS = Object.freeze([
  { group: 'coldOpenRelent', from: BEATS.relent, until: BEATS.chapterCard },
  { group: 'storyChapter', from: BEATS.storyChapter, until: BEATS.quiet },
  { group: 'dungeonQuiet', from: BEATS.quiet, until: BEATS.offer },
  { group: 'coldOpenOffer', from: BEATS.offer, until: BEATS.done },
]);

export const STAR_REST_X = 640;
export const STAR_REST_Y = 460;
export const DUNGEON_FLOOR_Y = 610;

// Where the thrown backpack and the torn recipe pages lie. The dungeonQuiet
// lines point at them, and the boss arena carries the same wreckage, so the
// spaces agree about where everything landed.
export const DUNGEON_PACK_X = 1080;
export const DUNGEON_PAGES = Object.freeze([
  { x: 300, rot: -0.24 }, { x: 470, rot: 0.18 }, { x: 840, rot: 0.35 },
]);

const WALK_END = 1.6;

export class ColdOpenScene {
  constructor() {
    this.time = 0;
    this.done = false;
    this.starCollected = false;
  }

  skip() { this.time = Math.max(this.time, BEATS.starLanded); }

  update(delta) {
    if (this.done) return;
    this.time += delta;
    if (this.starCollected) this.done = true;
  }

  /** The scene opens in the dungeon. There is no earlier stage any more. */
  get stage() { return 'dungeon'; }

  /**
   * When story mode takes over, and whether its bars should currently be shut.
   * They are never held over live play: `AI_TELL_SCAN.md` rejects gameplay
   * boxed inside permanent chrome, and control returning opens them.
   */
  get storyMode() {
    if (this.time < BEATS.storyModeOn) return null;
    return {
      barsClosed: !this.interactive,
      chapter: this.time >= BEATS.chapterCard ? CHAPTERS.dungeon : null,
    };
  }

  get interactive() {
    return this.time >= BEATS.starLanded && !this.done;
  }

  get starPosition() {
    if (this.time < BEATS.starStart) return null;
    const progress = clamp01((this.time - BEATS.starStart) / (BEATS.starLanded - BEATS.starStart));
    const eased = smooth(progress);
    return {
      x: STAR_REST_X,
      y: -140 + (STAR_REST_Y + 140) * eased,
      landed: progress >= 1,
      scale: 1 + (1 - eased) * 0.9,
    };
  }

  /** Walks in from the left with nothing, then stands in the quiet. */
  get playerX() {
    const walk = smooth(clamp01(this.time / WALK_END));
    return 60 + walk * 130;
  }

  get walking() {
    return this.time < WALK_END;
  }
}
