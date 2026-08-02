import { createFeedLevel, FEED_DEBRIS_SLOTS, FEED_START_X } from './FeedLevel.js';
import { clamp01 } from './MathUtils.js';

// The page rearranging itself, live.
//
// Act 2 used to become Act 3 in a single frame: startFeedLevel swapped the
// level, camera, player, music and banner at once. The button that leads here is
// literally labelled THE PAGE IS REARRANGING, so the game was promising this
// scene and then hard-cutting instead.
//
// The whole scene runs in SCREEN SPACE rather than world space. Each piece
// starts at the screen position its platform currently occupies in the descent,
// and ends at the screen position its counterpart will occupy when the feed
// opens (the feed's camera starts at 0,0, so a feed platform's world position is
// its screen position). Interpolating between those two means the last frame of
// this scene is pixel-identical to the first frame of Act 3, with no camera
// reconciliation and no seam.
//
// Pieces are paired: descent platforms become feed platforms. Surplus descent
// pieces settle into Act 3 as wreckage on authored slots the feed owns, and
// surplus feed pieces fly in. Only pieces past the last wreckage slot leave the
// frame. Nothing is created or destroyed on screen without being seen to arrive
// or leave, and Act 3 is visibly built out of Act 2's remains.

export const REARRANGE_SECONDS = 6;
const SCREEN_W = 1280;
const SCREEN_H = 720;
// Pieces do not all move at once; the stagger is what makes it read as a page
// coming apart rather than a single crossfade.
const STAGGER_WINDOW = 0.24;
const PIECE_TRAVEL = 0.7;
// Input is ignored briefly so the skip cannot eat the button press that started
// the scene.
const SKIP_ARMS_AT = 0.9;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// A small overshoot on arrival so pieces snap into place with weight instead of
// gliding to a stop.
const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export class RearrangeScene {
  // `level` and `camera` describe the descent as the player last saw it.
  constructor(level, camera, player) {
    this.elapsed = 0;
    this.done = false;
    this.skipped = false;
    this.feed = createFeedLevel();
    this.audioCues = { detach: false, reflow: false, assemble: false };

    const cameraX = Number(camera?.x) || 0;
    const cameraY = Number(camera?.y) || 0;

    // A band wider than the screen, ordered nearest-to-view first.
    //
    // Two earlier versions of this were wrong in opposite directions. Taking
    // only on-screen platforms gave about ten moving pieces in an otherwise
    // empty frame, so the scene read as "things fly away". Widening the band but
    // still sorting by world Y was worse: the on-screen pieces all left in the
    // first beat while their replacements were still off screen waiting on a
    // stagger delay, so the middle played against nothing at all.
    //
    // Nearest-first fixes both. The geometry under the player's eye moves first,
    // and the off-screen pieces arrive to fill the space it leaves.
    const screenCentre = SCREEN_H / 2;
    const visible = level.platforms
      .filter((platform) => {
        const y = (platform.runtimeY ?? platform.y) - cameraY;
        return y > -1700 && y < SCREEN_H + 1700;
      })
      .sort((a, b) => {
        const da = Math.abs((a.runtimeY ?? a.y) - cameraY - screenCentre);
        const db = Math.abs((b.runtimeY ?? b.y) - cameraY - screenCentre);
        return da - db;
      });

    const targets = this.feed.platforms;
    this.pieces = [];

    const sourceOf = (platform) => ({
      x: (platform.runtimeX ?? platform.x) - cameraX,
      y: (platform.runtimeY ?? platform.y) - cameraY,
      w: platform.width,
      h: platform.height ?? 46,
      rot: platform.rotation ?? 0,
      type: platform.type,
      title: platform.title ?? '',
    });
    const targetOf = (platform) => ({
      x: platform.x,
      y: platform.y,
      w: platform.width,
      h: platform.height ?? 46,
      rot: platform.rotation ?? 0,
      type: platform.type,
      title: platform.title ?? '',
    });

    const paired = Math.min(visible.length, targets.length);
    for (let index = 0; index < paired; index += 1) {
      this.pieces.push({
        mode: 'transform',
        from: sourceOf(visible[index]),
        to: targetOf(targets[index]),
        delay: (index / Math.max(1, paired - 1)) * STAGGER_WINDOW,
        arc: (index % 2 ? 1 : -1) * (70 + (index % 5) * 34),
        spin: (index % 3 ? 1 : -1) * (0.5 + (index % 4) * 0.22),
      });
    }

    // Descent pieces with no counterpart settle into Act 3 as wreckage rather
    // than being thrown off screen.
    //
    // Throwing them clear was cheaper but wrong twice over: it emptied the
    // middle of the scene just as it should have been busiest, and it wasted the
    // one thing that makes the rearrangement mean something — Act 3 is visibly
    // built out of Act 2's remains. These come to rest on authored slots the
    // feed owns, and stay there as scenery for the rest of the act.
    this.debris = [];
    for (let index = paired; index < visible.length; index += 1) {
      const from = sourceOf(visible[index]);
      const slot = FEED_DEBRIS_SLOTS[index - paired];
      if (slot) {
        const to = { ...from, x: slot.x, y: slot.y, rot: slot.rot };
        this.pieces.push({
          mode: 'settle',
          from,
          to,
          // Settles late, so the wreckage lands after the level it is joining.
          delay: STAGGER_WINDOW * 0.5 + ((index - paired) / FEED_DEBRIS_SLOTS.length) * 0.26,
          arc: (index % 2 ? 1 : -1) * 90,
          spin: (index % 2 ? 1 : -1) * 1.4,
          depth: slot.depth,
        });
        // Flagged here rather than at draw time so the readability rule is a
        // property of the data: wreckage is not standable, so it must never wear
        // the solid-surface treatment that tells the player it is.
        this.debris.push({ ...to, depth: slot.depth, scenery: true });
        continue;
      }
      // Anything past the last slot still leaves; the alternative is a pile.
      this.pieces.push({
        mode: 'exit',
        from,
        to: {
          ...from,
          x: from.x + (index % 2 ? 1 : -1) * (SCREEN_W * 0.85),
          y: from.y + SCREEN_H * 0.5,
          rot: from.rot + (index % 2 ? 1.6 : -1.6),
        },
        delay: (index / Math.max(1, visible.length)) * STAGGER_WINDOW,
        arc: 0,
        spin: (index % 2 ? 1 : -1) * 1.1,
      });
    }

    // Feed pieces with no counterpart fly in from off screen rather than fading
    // up out of nothing.
    for (let index = paired; index < targets.length; index += 1) {
      const to = targetOf(targets[index]);
      this.pieces.push({
        mode: 'enter',
        from: { ...to, x: to.x + SCREEN_W * 0.9, y: to.y - 260, rot: to.rot - 1.2 },
        to,
        // Arrive in the back half, once there is a layout to join.
        delay: STAGGER_WINDOW + (index / Math.max(1, targets.length)) * 0.2,
        arc: 40,
        spin: 0.8,
      });
    }

    // The ZIP is carried through rather than teleported.
    this.player = {
      from: {
        x: (Number(player?.x) || 0) - cameraX,
        y: (Number(player?.y) || 0) - cameraY,
      },
      to: { x: FEED_START_X, y: this.feed.groundY - 84 },
    };
  }

  // Any input after the arming delay ends the scene early. The end state is
  // identical to letting it run, so skipping never changes where Act 3 begins.
  skip() {
    if (this.elapsed < SKIP_ARMS_AT || this.done) return false;
    this.skipped = true;
    this.elapsed = REARRANGE_SECONDS;
    this.done = true;
    return true;
  }

  get skipArmed() { return this.elapsed >= SKIP_ARMS_AT && !this.done; }

  update(delta) {
    if (this.done) return;
    this.elapsed = Math.min(REARRANGE_SECONDS, this.elapsed + delta);
    if (this.elapsed >= REARRANGE_SECONDS) this.done = true;
  }

  // Normalised progress a renderer can read without knowing the duration.
  get progress() { return clamp01(this.elapsed / REARRANGE_SECONDS); }

  // Which one-shot sounds are newly due this frame. Read once per update so a
  // cue cannot fire twice.
  takeAudioCues() {
    const t = this.progress;
    const due = [];
    if (!this.audioCues.detach && t > 0.04) { this.audioCues.detach = true; due.push('detach'); }
    if (!this.audioCues.reflow && t > 0.34) { this.audioCues.reflow = true; due.push('reflow'); }
    if (!this.audioCues.assemble && t > 0.78) { this.audioCues.assemble = true; due.push('assemble'); }
    return due;
  }

  // Screen-space state for every piece at the current time.
  frame() {
    const t = this.progress;
    const pieces = this.pieces.map((piece) => {
      const local = clamp01((t - piece.delay) / PIECE_TRAVEL);
      const eased = piece.mode === 'exit' ? easeInOutCubic(local) : easeOutBack(local);
      const arc = Math.sin(clamp01(local) * Math.PI) * piece.arc;
      return {
        x: piece.from.x + (piece.to.x - piece.from.x) * eased,
        y: piece.from.y + (piece.to.y - piece.from.y) * eased + arc,
        w: piece.from.w + (piece.to.w - piece.from.w) * easeInOutCubic(local),
        h: piece.from.h + (piece.to.h - piece.from.h) * easeInOutCubic(local),
        // Tumbles while travelling, lands flat on its target rotation.
        rot: piece.from.rot + (piece.to.rot - piece.from.rot) * eased
          + Math.sin(clamp01(local) * Math.PI) * piece.spin,
        type: local > 0.5 ? piece.to.type : piece.from.type,
        title: local > 0.6 ? piece.to.title : piece.from.title,
        mode: piece.mode,
        local,
        alpha: piece.mode === 'exit' ? 1 - clamp01((local - 0.45) / 0.55)
          : piece.mode === 'enter' ? clamp01(local / 0.25) : 1,
      };
    });
    const playerEase = easeInOutCubic(clamp01((t - 0.12) / 0.72));
    return {
      t,
      pieces,
      player: {
        x: this.player.from.x + (this.player.to.x - this.player.from.x) * playerEase,
        y: this.player.from.y + (this.player.to.y - this.player.from.y) * playerEase
          - Math.sin(clamp01(playerEase) * Math.PI) * 120,
        spin: Math.sin(clamp01(playerEase) * Math.PI) * 0.9,
      },
      skipArmed: this.skipArmed,
    };
  }
}
