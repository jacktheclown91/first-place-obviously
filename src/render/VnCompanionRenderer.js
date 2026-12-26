// Five-Star is a game submission, not a person.
//
// The joke only works if the companion is obviously built out of a game
// thumbnail: a box with cover art, a filename tab, and two little legs. Making
// it look nicer than that would cost the gag, so this draws deliberately cheap
// cover art and lets the three variations differ only in what is printed on it.
const BOX_W = 62;
const BOX_H = 58;

export class VnCompanionRenderer {
  draw(ctx, companion) {
    if (!companion) return;
    const { spec, choice, time, x, y } = companion;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, companion.alpha));
    ctx.translate(x, y);
    // Leans toward the player on the love route and away on the others, which
    // is the entire body language budget.
    ctx.rotate(Math.sin(time * 2.4) * 0.05 + (choice === 'love' ? 0.06 : -0.03));

    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath();
    ctx.ellipse(0, BOX_H / 2 + 20, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs first so the box sits on top of them.
    const step = Math.sin(time * 6) * 6;
    ctx.strokeStyle = '#f1eadb';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13, BOX_H / 2 - 2); ctx.lineTo(-15 + step, BOX_H / 2 + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, BOX_H / 2 - 2); ctx.lineTo(15 - step, BOX_H / 2 + 16); ctx.stroke();

    // Cover art.
    ctx.fillStyle = choice === 'skip' ? '#8d9aa0' : '#4a2a63';
    ctx.fillRect(-BOX_W / 2, -BOX_H / 2, BOX_W, BOX_H);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-BOX_W / 2, -BOX_H / 2, BOX_W, BOX_H);

    if (choice === 'skip') {
      // A plain ZIP with the Five-Star thumbnail pasted on crooked.
      ctx.fillStyle = '#26343a';
      ctx.fillRect(-4, -BOX_H / 2, 8, BOX_H - 16);
      for (let index = 0; index < 4; index += 1) ctx.fillRect(4, -BOX_H / 2 + 4 + index * 10, 8, 4);
      ctx.save();
      ctx.translate(6, -4);
      ctx.rotate(0.22);
      ctx.fillStyle = '#d9cdb4';
      ctx.fillRect(-17, -15, 34, 30);
      ctx.strokeStyle = '#5c5245';
      ctx.lineWidth = 2;
      ctx.strokeRect(-17, -15, 34, 30);
      this.star(ctx, 0, -1, 10, '#f3c85b');
      ctx.restore();
    } else {
      this.star(ctx, 0, -5, 20, choice === 'average' ? '#f3c85b' : '#f7d874');
    }

    this.face(ctx, companion);
    this.decoration(ctx, companion);

    // Filename tab, hanging off the bottom of the box. The tab is sized to the
    // filename rather than the box: TECHNICALLY_A_VISUAL_NOVEL.zip is half again
    // as long as the others and was being cut off mid-word.
    ctx.font = '800 7px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    const tabW = Math.max(BOX_W + 12, ctx.measureText(spec.file).width + 12);
    ctx.fillStyle = '#f1eadb';
    ctx.fillRect(-tabW / 2, BOX_H / 2 - 12, tabW, 15);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-tabW / 2, BOX_H / 2 - 12, tabW, 15);
    ctx.fillStyle = '#26343a';
    ctx.fillText(spec.file, 0, BOX_H / 2 - 1);

    ctx.restore();
    this.reactionBubble(ctx, companion);
  }

  star(ctx, cx, cy, radius, fill) {
    ctx.beginPath();
    for (let index = 0; index < 10; index += 1) {
      const reach = index % 2 ? radius * 0.44 : radius;
      const angle = -Math.PI / 2 + index * Math.PI / 5;
      const px = cx + Math.cos(angle) * reach;
      const py = cy + Math.sin(angle) * reach;
      if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#6f5514';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Two dots and a mouth. The blink is what makes it read as alive at all.
  face(ctx, { choice, time }) {
    if (choice === 'skip') return;
    const blink = Math.sin(time * 1.7) > 0.965;
    const eyeY = choice === 'average' ? -8 : -9;
    ctx.fillStyle = '#3a2a08';
    if (blink) {
      ctx.fillRect(-8, eyeY + 2, 5, 2);
      ctx.fillRect(4, eyeY + 2, 5, 2);
    } else {
      ctx.fillRect(-8, eyeY, 5, 5);
      ctx.fillRect(4, eyeY, 5, 5);
    }
    ctx.strokeStyle = '#3a2a08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (choice === 'love') {
      // Smiling.
      ctx.moveTo(-6, 1); ctx.quadraticCurveTo(0, 6, 6, 1);
    } else {
      // Flat. It knows exactly what this is.
      ctx.moveTo(-6, 3); ctx.lineTo(6, 3);
    }
    ctx.stroke();
  }

  decoration(ctx, { choice, time }) {
    if (choice === 'love') {
      // Hearts pop on a slow cycle rather than every frame.
      const pop = (Math.sin(time * 1.9) + 1) / 2;
      if (pop > 0.55) {
        ctx.globalAlpha *= (pop - 0.55) / 0.45;
        this.heart(ctx, 22, -22 - pop * 10, 5, '#f0a6c0');
        this.heart(ctx, -24, -16 - pop * 6, 4, '#f0a6c0');
        ctx.globalAlpha = Math.min(1, ctx.globalAlpha / Math.max(0.01, (pop - 0.55) / 0.45));
      }
      return;
    }
    if (choice === 'average') {
      // A clipboard of five stars it is quietly keeping score on.
      ctx.fillStyle = '#e6ddc8';
      ctx.fillRect(-24, 8, 48, 12);
      ctx.strokeStyle = '#5c5245';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-24, 8, 48, 12);
      ctx.fillStyle = '#f3c85b';
      ctx.font = '800 8px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('★★★★★', 0, 17);
      return;
    }
    // Skip: a sticker asserting the requirement was met, and one dead heart.
    ctx.save();
    ctx.rotate(-0.12);
    ctx.fillStyle = '#f1eadb';
    ctx.fillRect(-30, 6, 46, 13);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 2;
    ctx.strokeRect(-30, 6, 46, 13);
    ctx.fillStyle = '#26343a';
    ctx.font = '800 7px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VISUAL NOVEL', -7, 15);
    ctx.restore();
    this.heart(ctx, 24, 14, 4, '#7d868a');
    ctx.strokeStyle = '#3a4145';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 8); ctx.lineTo(30, 20); ctx.stroke();
  }

  heart(ctx, cx, cy, size, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size);
    ctx.bezierCurveTo(cx - size * 2, cy - size * 0.4, cx - size * 0.5, cy - size * 1.6, cx, cy - size * 0.5);
    ctx.bezierCurveTo(cx + size * 0.5, cy - size * 1.6, cx + size * 2, cy - size * 0.4, cx, cy + size);
    ctx.fill();
  }

  // Sits above the box, unrotated, so a reaction stays readable at speed.
  reactionBubble(ctx, companion) {
    if (!companion.reaction) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, companion.alpha * companion.reactionFade));
    ctx.translate(companion.x, companion.y - BOX_H / 2 - 22);
    ctx.fillStyle = '#f1eadb';
    const width = Math.max(26, companion.reaction.length * 9 + 14);
    ctx.fillRect(-width / 2, -13, width, 22);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-width / 2, -13, width, 22);
    ctx.fillStyle = companion.spec.accent;
    ctx.font = '900 13px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(companion.reaction, 0, 4);
    ctx.restore();
  }
}
