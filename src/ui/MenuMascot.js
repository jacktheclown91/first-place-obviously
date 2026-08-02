import { CharacterRenderer } from '../render/CharacterRenderer.js';
import { RiggedCharacterRenderer } from '../render/RiggedCharacterRenderer.js';

// The title screen used a CSS approximation of the character. This draws the
// actual gameplay sprite through the same renderers the run uses, so the menu
// can never drift away from what the player controls.
//
// It now shows both of them. The deformation ZIP of Acts 1-3 and the articulated
// ZIP of Act 4 take turns holding the poster, and the incoming one physically
// knocks the outgoing one off it. That is the act's joke — the update's one
// surviving promise — staged as an action rather than captioned as a claim.
//
// The routines are authored rather than randomised, because a 30-second loop
// needs to build and a shuffle cannot. They are still assembled strictly from
// real in-play animation states, which is what the old random cycle was
// protecting: a pose that appears here has to exist in the game.

const LEGACY_ROUTINE = Object.freeze([
  ['dance', 4], ['idle', 2.5], ['run', 3], ['jump', 1.2], ['fall', 1.3],
  ['land', 1], ['dash', 1.5], ['idle', 2], ['celebrate', 3], ['dance', 4],
  ['run', 2.5], ['dash', 1.5], ['celebrate', 2.5],
]);

// The articulated routine holds the dance longer: two full phrases, because the
// choreography is the thing being shown off and one pass reads as a fluke.
const RIGGED_ROUTINE = Object.freeze([
  ['idle', 2.5], ['dance', 8], ['run', 3.5], ['jump', 1.2], ['fall', 1.2],
  ['land', 1.1], ['dash', 1.5], ['panic', 2], ['celebrate', 3], ['dance', 4],
  ['idle', 2],
]);

// The first swap lands early. At 30 seconds the best gag on the title screen
// fires after most people have already pressed start.
const FIRST_SWAP_SECONDS = 11;
const MIN_SWAP_SECONDS = 30;
const MAX_SWAP_SECONDS = 45;
const KNOCK_SECONDS = 1.15;

const routineLength = (routine) => routine.reduce((total, entry) => total + entry[1], 0);

/** Which pose a routine is holding at a given time, looping. */
export function stateAt(routine, seconds) {
  const total = routineLength(routine);
  let cursor = seconds % total;
  for (const [state, hold] of routine) {
    if (cursor < hold) return state;
    cursor -= hold;
  }
  return routine[routine.length - 1][0];
}

export class MenuMascot {
  constructor({ windowRef }) {
    this.window = windowRef;
    this.legacy = new CharacterRenderer();
    this.rigged = new RiggedCharacterRenderer();
    this.frame = null;
    this.canvas = null;
    this.facing = 1;
    // Which character currently holds the poster. Legacy opens, because the
    // upgrade has to arrive to be an upgrade.
    this.activeIsRigged = false;
    this.swapAt = FIRST_SWAP_SECONDS;
    this.knockStartedAt = null;
    this.startedAt = 0;
  }

  // A stand-in for the player controller. The renderers only read six fields, so
  // the menu does not need a real simulation to show a real sprite.
  puppet(width, height, state, offsetX = 0) {
    // One reusable stand-in per mascot, mutated per frame: the menu draws two
    // characters at 60fps, and a fresh object plus closure per draw is pure
    // per-frame garbage. `animationState` reads the stored state field.
    if (!this.puppetObject) {
      this.puppetObject = {
        x: 0, y: 0, width: 66, height: 82, facing: 1, vx: 0, vy: 0,
        state: 'idle',
        animationState() { return this.state; },
      };
    }
    const stand = this.puppetObject;
    stand.x = width / 2 - 33 + offsetX;
    stand.y = height / 2 - 41;
    stand.facing = this.facing;
    stand.vx = state === 'run' ? 300 : state === 'dash' ? 900 : 0;
    stand.state = state;
    return stand;
  }

  scheduleNextSwap(now) {
    this.swapAt = now + MIN_SWAP_SECONDS + Math.random() * (MAX_SWAP_SECONDS - MIN_SWAP_SECONDS);
  }

  /**
   * The knock-off. The incoming character runs in from the side, connects, and
   * the outgoing one tumbles off the other edge. Progress is returned so the
   * draw step can place both without owning the timing.
   */
  knockFrame(now) {
    if (this.knockStartedAt == null) return null;
    const progress = (now - this.knockStartedAt) / KNOCK_SECONDS;
    if (progress >= 1) {
      this.knockStartedAt = null;
      this.activeIsRigged = !this.activeIsRigged;
      this.scheduleNextSwap(now);
      return null;
    }
    // Contact at the halfway point: before it, only the incoming moves; after
    // it, the outgoing is the one leaving at speed.
    const contact = 0.45;
    const incoming = progress < contact
      ? -420 * (1 - progress / contact)
      : 0;
    const outgoing = progress < contact
      ? 0
      : 620 * ((progress - contact) / (1 - contact)) ** 0.8;
    const tumble = progress < contact ? 0 : ((progress - contact) / (1 - contact)) * 2.4;
    return { progress, incoming, outgoing, tumble };
  }

  drawCharacter(ctx, renderer, width, height, state, time, offsetX, tumble = 0) {
    if (!tumble) {
      renderer.draw(ctx, this.puppet(width, height, state, offsetX), time, 999, true);
      return;
    }
    // The tumble rotates the whole character about its own centre, which the
    // renderers do not do themselves.
    ctx.save();
    ctx.translate(width / 2 + offsetX, height / 2);
    ctx.rotate(tumble);
    ctx.translate(-width / 2 - offsetX, -height / 2);
    renderer.draw(ctx, this.puppet(width, height, state, offsetX), time, 999, true);
    ctx.restore();
  }

  start(canvas, { reducedMotion = false } = {}) {
    this.stop();
    if (!canvas?.getContext) return false;
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    this.startedAt = this.window.performance?.now?.() ?? Date.now();

    // Reduced motion shows both characters standing, side by side. The
    // comparison is the point of the menu, so it survives; the shoving does not.
    if (reducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.drawCharacter(ctx, this.legacy, canvas.width, canvas.height, 'idle', 0, -52);
      this.drawCharacter(ctx, this.rigged, canvas.width, canvas.height, 'idle', 0, 52);
      return true;
    }

    const step = (timestamp) => {
      if (!this.canvas) return;
      const now = ((timestamp ?? this.window.performance?.now?.() ?? Date.now()) - this.startedAt) / 1000;
      if (this.knockStartedAt == null && now >= this.swapAt) this.knockStartedAt = now;
      const knock = this.knockFrame(now);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const holder = this.activeIsRigged ? this.rigged : this.legacy;
      const holderRoutine = this.activeIsRigged ? RIGGED_ROUTINE : LEGACY_ROUTINE;
      const challenger = this.activeIsRigged ? this.legacy : this.rigged;

      if (!knock) {
        // A gold sticker on the menu: the character has, technically, won before.
        this.drawCharacter(ctx, holder, canvas.width, canvas.height,
          stateAt(holderRoutine, now), now, 0);
      } else {
        // The one being knocked off is in its hit pose on the way out, which is
        // the same pose the game uses when anything else hurts the ZIP.
        this.drawCharacter(ctx, holder, canvas.width, canvas.height,
          knock.progress < 0.45 ? stateAt(holderRoutine, now) : 'hit',
          now, knock.outgoing, knock.tumble);
        this.drawCharacter(ctx, challenger, canvas.width, canvas.height,
          knock.progress < 0.45 ? 'dash' : 'land', now, knock.incoming);
      }

      this.frame = this.window.requestAnimationFrame(step);
    };
    this.frame = this.window.requestAnimationFrame(step);
    return true;
  }

  stop() {
    if (this.frame != null) this.window.cancelAnimationFrame?.(this.frame);
    this.frame = null;
    this.canvas = null;
  }
}

export const __test__ = { LEGACY_ROUTINE, RIGGED_ROUTINE, routineLength, stateAt };
