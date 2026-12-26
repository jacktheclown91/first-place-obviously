import { ENDING_BEATS } from '../game/EndingScene.js';

// The true ending, drawn in screen space.
//
// The page reassembles one last time — the game's one recurring visual idea —
// and builds the ranking board the ZIP has spent four acts climbing. Its card
// slides into #1 and gets stamped. Then somebody uploads something.
export class EndingRenderer {
  draw(ctx, scene, width, height, player) {
    const stage = scene.stage;

    // Background drains from dungeon stone to the warm gold of the summit as the
    // page rebuilds, so the ending visibly leaves Act 4 behind.
    const warm = scene.assembly;
    ctx.fillStyle = `rgb(${Math.round(20 + warm * 8)},${Math.round(23 + warm * 5)},${Math.round(26 - warm * 12)})`;
    ctx.fillRect(0, 0, width, height);

    if (warm > 0.05) this.drawArch(ctx, width, height, warm);
    this.drawShards(ctx, scene);
    if (scene.assembly > 0.9) this.drawBoard(ctx, scene, width, height);
    if (scene.notified) this.drawNotification(ctx, scene, width);
    if (scene.time >= ENDING_BEATS.usurp) this.drawUsurper(ctx, scene, width);
    this.drawCaption(ctx, scene, width, height);
  }

  drawArch(ctx, width, height, amount) {
    ctx.save();
    ctx.globalAlpha = amount * 0.5;
    ctx.strokeStyle = '#8a6f21';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(width / 2, height + 120, 520, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  // Paper flying back in to rebuild the ranking board.
  drawShards(ctx, scene) {
    for (const shard of scene.shardsNow()) {
      if (shard.alpha <= 0.02) continue;
      ctx.save();
      ctx.globalAlpha = shard.alpha * 0.7;
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.rot);
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(4, 5, shard.w, shard.h);
      ctx.fillStyle = '#e6dcc6';
      ctx.fillRect(0, 0, shard.w, shard.h);
      ctx.fillStyle = '#b9ad92';
      ctx.fillRect(8, 8, shard.w * 0.55, 4);
      ctx.restore();
    }
  }

  // The board itself: an empty #1 mount with the player's card rising into it.
  drawBoard(ctx, scene, width, height) {
    const mount = scene.mount;
    const cardW = 620;
    const cardX = (width - cardW) / 2;
    const slotY = 250;

    // #1 mount.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(cardX + 8, slotY + 9, cardW, 84);
    ctx.fillStyle = '#241d09';
    ctx.fillRect(cardX, slotY, cardW, 84);
    ctx.strokeStyle = '#f3c85b';
    ctx.lineWidth = 5;
    ctx.strokeRect(cardX, slotY, cardW, 84);
    ctx.fillStyle = '#f3c85b';
    ctx.font = '1000 34px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`#${scene.displayedRank}`, cardX + 22, slotY + 54);
    ctx.restore();

    // The player's card, sliding up into it.
    const fromY = height - 30;
    const cardY = fromY + (slotY + 4 - fromY) * mount;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(cardX + 96 + 7, cardY + 8, cardW - 110, 76);
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(cardX + 96, cardY, cardW - 110, 76);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 4;
    ctx.strokeRect(cardX + 96, cardY, cardW - 110, 76);
    ctx.fillStyle = '#63c4d5';
    ctx.fillRect(cardX + 110, cardY + 14, 52, 48);
    ctx.fillStyle = '#123039';
    ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ZIP', cardX + 136, cardY + 44);
    ctx.fillStyle = '#172126';
    ctx.font = '1000 21px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FIRST PLACE, OBVIOUSLY', cardX + 180, cardY + 36);
    ctx.fillStyle = '#6b6355';
    ctx.font = '1000 12px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(scene.submissionTag || 'high-score · platformer', cardX + 180, cardY + 58);

    if (scene.stamped) {
      ctx.save();
      ctx.translate(cardX + cardW - 96, cardY + 38);
      ctx.rotate(-0.22);
      ctx.strokeStyle = '#b4483a';
      ctx.lineWidth = 4;
      ctx.strokeRect(-58, -22, 116, 44);
      ctx.fillStyle = '#b4483a';
      ctx.font = '1000 17px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FIRST', 0, 6);
      ctx.restore();
    }
    ctx.restore();
  }

  drawNotification(ctx, scene, width) {
    const age = scene.time - ENDING_BEATS.notify;
    const slide = Math.min(1, age / 0.4);
    ctx.save();
    ctx.globalAlpha = Math.min(1, age * 2);
    const w = 300;
    const x = width - w - 24 + (1 - slide) * 340;
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(x, 96, w, 62);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, 96, w, 62);
    ctx.fillStyle = '#b4483a';
    ctx.beginPath(); ctx.arc(x + 30, 127, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#172126';
    ctx.font = '1000 17px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1 NEW SUBMISSION', x + 52, 133);
    ctx.restore();
  }

  // Something lands above the ZIP, and the board renumbers without comment.
  drawUsurper(ctx, scene, width) {
    const drop = scene.usurp;
    const cardW = 620;
    const cardX = (width - cardW) / 2;
    const targetY = 148;
    const y = -110 + (targetY + 110) * drop;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(cardX + 96 + 7, y + 8, cardW - 110, 76);
    ctx.fillStyle = '#e8e0cb';
    ctx.fillRect(cardX + 96, y, cardW - 110, 76);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 4;
    ctx.strokeRect(cardX + 96, y, cardW - 110, 76);
    ctx.fillStyle = '#9a8f7a';
    ctx.fillRect(cardX + 110, y + 14, 52, 48);
    ctx.fillStyle = '#172126';
    ctx.font = '1000 21px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('UNTITLED_JAM_GAME', cardX + 180, y + 36);
    ctx.fillStyle = '#6b6355';
    ctx.font = '1000 12px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText('submitted 4 seconds ago', cardX + 180, y + 58);
    // The new #1 marker.
    ctx.fillStyle = '#f3c85b';
    ctx.font = '1000 34px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText('#1', cardX + 22, y + 52);
    ctx.restore();
  }

  drawCaption(ctx, scene, width, height) {
    let text = null;
    if (scene.stage === 'held') text = 'FIRST PLACE';
    if (scene.stage === 'usurped') text = 'OBVIOUSLY';
    if (!text) return;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#f3c85b';
    ctx.font = '1000 46px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, width / 2, height - 92);
    ctx.restore();
  }
}
