// Thumbnail Review Board: the stretch of the page where the submission is judged
// on its cover image rather than its contents. Hanging frames, a review rail, and
// star placards that never quite fill in.
export function drawThumbnailScenery(ctx, zone) {
  ctx.save();

  // Gallery hanging rail with drop wires for the framed thumbnails.
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#7c4f61';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, zone.from + 58);
  ctx.lineTo(1280, zone.from + 58);
  ctx.stroke();

  ctx.lineWidth = 2;
  let alternate = 0;
  for (let y = zone.from + 150; y < zone.to - 40; y += 236) {
    const x = alternate % 2 === 0 ? 168 : 1042;
    const frameWidth = alternate % 2 === 0 ? 176 : 148;
    const frameHeight = Math.round(frameWidth * 0.62);

    // Drop wire back up to the rail.
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = '#7c4f61';
    ctx.beginPath();
    ctx.moveTo(x, zone.from + 58);
    ctx.lineTo(x, y - frameHeight / 2);
    ctx.stroke();

    // Empty frame, tilted just enough to look hung by hand.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(alternate % 2 === 0 ? -0.045 : 0.038);
    ctx.globalAlpha = 0.46;
    ctx.fillStyle = '#3a1f2a';
    ctx.fillRect(-frameWidth / 2, -frameHeight / 2, frameWidth, frameHeight);
    ctx.strokeStyle = '#c96f8b';
    ctx.lineWidth = 4;
    ctx.strokeRect(-frameWidth / 2, -frameHeight / 2, frameWidth, frameHeight);

    // The image itself is always still rendering.
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#c96f8b';
    ctx.fillRect(-frameWidth / 2 + 12, frameHeight / 2 - 18, frameWidth * 0.42, 6);

    // Rating placard underneath: five slots, never more than two filled.
    ctx.globalAlpha = 0.4;
    for (let slot = 0; slot < 5; slot += 1) {
      const slotX = -frameWidth / 2 + 10 + slot * 15;
      ctx.fillStyle = slot < 2 ? '#e2a4b6' : '#5c3442';
      ctx.fillRect(slotX, frameHeight / 2 + 10, 10, 10);
    }
    ctx.restore();
    alternate += 1;
  }

  ctx.restore();
}
