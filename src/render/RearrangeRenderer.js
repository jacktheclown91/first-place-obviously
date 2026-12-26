import { WorldMaterialRenderer } from './WorldMaterialRenderer.js';

// Draws the Act 2 to Act 3 rearrangement.
//
// Pieces are drawn through the real WorldMaterialRenderer rather than as
// stand-in rectangles, so what comes apart is visibly the same paper the player
// was just standing on. A piece adopts its destination's type partway across,
// which is the moment a descent platform becomes a feed card.
//
// Everything here is screen space. The scene owner does not translate by a
// camera, because the scene's final frame has to line up exactly with the feed's
// opening frame.
const DESCENT_BG = '#0d0a12';
const FEED_BG = '#0f0a14';

export class RearrangeRenderer {
  constructor() {
    this.world = new WorldMaterialRenderer();
  }

  draw(ctx, frame, width, height, time) {
    const { t } = frame;
    ctx.save();

    // Backdrop settles from the descent's field to the feed's.
    ctx.fillStyle = t < 0.5 ? DESCENT_BG : FEED_BG;
    ctx.fillRect(0, 0, width, height);

    // The page grid tilts from vertical to horizontal across the scene, which is
    // the clearest single read that the world has turned on its side.
    this.drawTurningGrid(ctx, width, height, t);

    // A pale sweep travels left to right as the layout reflows.
    if (t > 0.28 && t < 0.86) {
      const sweep = (t - 0.28) / 0.58;
      const gradient = ctx.createLinearGradient(sweep * width - 260, 0, sweep * width + 120, 0);
      gradient.addColorStop(0, 'rgba(99,196,213,0)');
      gradient.addColorStop(0.6, 'rgba(99,196,213,.13)');
      gradient.addColorStop(1, 'rgba(99,196,213,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }

    const state = { time, level: null, phase: 'rearrange' };
    for (const piece of frame.pieces) {
      if (piece.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = piece.alpha;
      // A platform-shaped object, so the material renderer can draw it for real.
      this.world.drawPlatform(ctx, {
        runtimeX: piece.x,
        runtimeY: piece.y,
        x: piece.x,
        y: piece.y,
        width: Math.max(8, piece.w),
        height: Math.max(6, piece.h),
        rotation: piece.rot,
        type: piece.type,
        title: piece.title,
        active: true,
        collapseTimer: null,
      }, state);
      ctx.restore();
    }

    this.drawSkipHint(ctx, width, height, frame);
    ctx.restore();
  }

  // Grid lines rotate from vertical (the climb) to horizontal (the feed).
  drawTurningGrid(ctx, width, height, t) {
    const turn = Math.min(1, Math.max(0, (t - 0.1) / 0.7));
    ctx.save();
    ctx.globalAlpha = 0.12 + Math.sin(t * Math.PI) * 0.1;
    ctx.strokeStyle = '#5fc5bd';
    ctx.lineWidth = 2;
    ctx.translate(width / 2, height / 2);
    ctx.rotate(turn * Math.PI / 2);
    for (let offset = -1400; offset <= 1400; offset += 120) {
      ctx.beginPath();
      ctx.moveTo(offset, -1400);
      ctx.lineTo(offset, 1400);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSkipHint(ctx, width, height, frame) {
    if (!frame.skipArmed) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#e9e3d5';
    ctx.font = '800 13px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('PRESS ANY KEY TO SKIP', width - 28, height - 26);
    ctx.restore();
  }

  // The ZIP is drawn by the shared character renderer so it is the same
  // character, tumbling, rather than a special-case sprite.
  drawPlayer(ctx, character, frame, player, time) {
    ctx.save();
    ctx.translate(frame.player.x + player.width / 2, frame.player.y + player.height / 2);
    ctx.rotate(frame.player.spin);
    ctx.translate(-(frame.player.x + player.width / 2), -(frame.player.y + player.height / 2));
    character.draw(ctx, {
      ...player,
      x: frame.player.x,
      y: frame.player.y,
      vx: 0,
      vy: 0,
      facing: 1,
      attackTimer: 0,
      animationState: () => 'fall',
    }, time, 999, false);
    ctx.restore();
  }
}
