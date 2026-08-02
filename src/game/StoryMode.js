// Act 4's second fake update: CINEMATIC STORY MODE.
//
// The crafting update collapses and the game immediately overcorrects. Having
// failed to be a survival RPG it decides it is a prestige narrative experience
// instead, and starts treating "I threw away a backpack" as a character study.
//
// This is presentation only. There is no story mode — there are letterbox bars,
// chapter cards, a boss introduced like a character, and a narrator playing it
// completely straight. That is the whole joke, and it costs no new gameplay
// logic because the act was already heavily scripted.
//
// THE BARS ARE THE DANGEROUS PART. `docs/AI_TELL_SCAN.md` rejects a pass when
// "gameplay is boxed inside permanent browser chrome, footer controls, or
// stacked panels", and letterbox bars held over live play are exactly that. So
// they are not decoration that stays on: they slam in for a beat and retract the
// instant the player has control. That is also the better joke — the game keeps
// trying to be cinematic and the gameplay keeps interrupting it.

// Fraction of screen height each bar occupies when fully closed.
export const BAR_FRACTION = 0.115;
// Bars close fast and open faster. Closing is a decision; opening is the game
// losing its nerve.
const CLOSE_SECONDS = 0.42;
const OPEN_SECONDS = 0.26;

/**
 * The announcement, delivered as three system cards with the same flat chrome
 * the crafting update used — the game reusing its own toast style for a genre
 * change is funnier than a bespoke title treatment.
 */
export const ENABLE_CARDS = Object.freeze([
  { at: 0.0, text: 'SYSTEMS REDUCED' },
  { at: 1.5, text: 'FOCUS INCREASED' },
  { at: 3.0, text: 'CINEMATIC STORY MODE ENABLED' },
]);
export const ENABLE_SECONDS = 4.8;

// Chapter cards. Numbered from 8 because a prestige narrative game would never
// be on its first chapter, and nothing earlier in this game was a chapter.
export const CHAPTERS = Object.freeze({
  dungeon: { number: 'CHAPTER 8', title: 'THE THINGS WE LEAVE BEHIND' },
  boss: { number: 'CHAPTER 9', title: 'A ZIP FILE ALONE' },
});
export const CHAPTER_SECONDS = 3.6;

/**
 * The boss entrance.
 *
 * A prestige narrative game does not spawn a boss, it introduces a character:
 * shadow first, slow rise, then a title card with a subtitle nobody asked for.
 * The subtitle is the joke — this rival is defined entirely by having finished.
 *
 * Long enough to hold "We meet at last." with room, and no longer: the fight is
 * the payoff and a player waiting through a second cutscene stops finding the
 * framing funny.
 */
export const BOSS_INTRO_SECONDS = 4.6;
export const BOSS_CARD = Object.freeze({
  eyebrow: 'BOSS ENCOUNTER',
  subtitle: 'THE ACTUALLY FINISHED ONE',
});
// The shadow rises over the first stretch, then the card lands.
export const BOSS_REVEAL_AT = 2.2;

/**
 * Phase-transition framing. The bars pinch in for a moment and a card names the
 * act, as though the fight were structured drama rather than three parameter
 * changes. Short, because it interrupts live combat.
 */
export const PHASE_CARDS = Object.freeze({
  acclaim: 'ACT II OF THIS CUTSCENE BOSS BATTLE',
  desperate: 'ACT III: THE RECKONING (SHORT)',
});
export const PHASE_CARD_SECONDS = 2.2;

/**
 * Letterbox state.
 *
 * Held as a target plus an eased current value rather than a timeline, because
 * the bars have to answer to whoever is in charge at the time: a scene closes
 * them, and control returning opens them regardless of what the scene wanted.
 */
export class Letterbox {
  constructor() {
    this.target = 0;
    this.value = 0;
  }

  close() { this.target = 1; }
  open() { this.target = 0; }

  update(delta) {
    const closing = this.target > this.value;
    const rate = delta / (closing ? CLOSE_SECONDS : OPEN_SECONDS);
    if (closing) this.value = Math.min(this.target, this.value + rate);
    else this.value = Math.max(this.target, this.value - rate);
  }

  /** Pixel height of each bar for a given viewport. */
  height(viewportHeight) {
    return Math.round(viewportHeight * BAR_FRACTION * this.value);
  }

  // Named `isClosed`/`isOpen` rather than `closed`/`open`: a getter named `open`
  // silently shadows the `open()` method above, and the failure only shows up at
  // the call site as "open is not a function".
  get isClosed() { return this.value >= 0.999; }
  get isOpen() { return this.value <= 0.001; }
}

/**
 * A card queue. Cards are pushed with a duration and drain in order, so a scene
 * can fire three announcements at one beat without owning their timing.
 */
export class CardQueue {
  constructor() {
    this.current = null;
    this.pending = [];
  }

  push(text, seconds, { kind = 'system' } = {}) {
    this.pending.push({ text, seconds, kind });
  }

  pushChapter(chapter) {
    this.pending.push({
      text: chapter.title, number: chapter.number, seconds: CHAPTER_SECONDS, kind: 'chapter',
    });
  }

  update(delta) {
    if (!this.current) {
      this.current = this.pending.shift() ?? null;
      if (this.current) this.current.elapsed = 0;
      return;
    }
    this.current.elapsed += delta;
    if (this.current.elapsed >= this.current.seconds) this.current = null;
  }

  /** 0 to 1 across the card's life, for fades and slides. */
  get progress() {
    if (!this.current) return 0;
    return Math.max(0, Math.min(1, this.current.elapsed / this.current.seconds));
  }

  get active() { return this.current !== null || this.pending.length > 0; }

  clear() { this.current = null; this.pending.length = 0; }
}
