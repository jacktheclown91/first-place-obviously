// The Trend District is anchored by one colossal hashtag.
//
// A blind reviewer looked at this zone with its title hidden and named it the
// Visual Novel, because the companion package was still in frame and beat the
// zone outright. Spikes and a dashed street are a texture, not an object, so
// they lost to the single most characterful thing on screen.
//
// A hashtag is the rare case where the recognisable object and the level
// architecture are the same shape: four enormous intersecting beams, a
// silhouette of crossing diagonals that appears nowhere else in the game.
//
// The supporting props keep it inside this game's vocabulary — submissions,
// rankings and percentages — so it reads as a jam page trending board rather
// than generic social media. They are context, not identification crutches:
// the hashtag stays dominant.
export function drawTrendScenery(ctx, zone, state) {
  const centreX = 640;
  const centreY = zone.from + 460;
  const time = Number(state?.time) || 0;

  ctx.save();

  // Background stalls, dimmed well back so they never compete with the beams.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#4a1832';
  for (let y = zone.from + 30; y < zone.to; y += 300) {
    for (const x of [26, 1050]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(x > 500 ? 0.025 : -0.02);
      ctx.fillRect(0, 0, 205, 140);
      ctx.fillStyle = '#b44e7c';
      for (let tab = 0; tab < 205; tab += 46) ctx.fillRect(tab, -22, 21, 22);
      ctx.fillStyle = '#4a1832';
      ctx.restore();
    }
  }

  // The hashtag. Two uprights leaning like a real # plus two crossbars.
  const beam = 74;
  const reach = 430;
  ctx.globalAlpha = 0.74;
  ctx.strokeStyle = '#e07fae';
  ctx.lineCap = 'butt';
  ctx.lineWidth = beam;
  for (const offset of [-150, 150]) {
    ctx.beginPath();
    ctx.moveTo(centreX + offset + 54, centreY - reach);
    ctx.lineTo(centreX + offset - 54, centreY + reach);
    ctx.stroke();
  }
  for (const offset of [-160, 160]) {
    ctx.beginPath();
    ctx.moveTo(centreX - reach, centreY + offset);
    ctx.lineTo(centreX + reach, centreY + offset);
    ctx.stroke();
  }

  // Edge highlight so the beams read as constructed rather than painted on.
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = '#ffd8e9';
  ctx.lineWidth = 6;
  for (const offset of [-160, 160]) {
    ctx.beginPath();
    ctx.moveTo(centreX - reach, centreY + offset - beam / 2 + 4);
    ctx.lineTo(centreX + reach, centreY + offset - beam / 2 + 4);
    ctx.stroke();
  }

  // A physical TRENDING tab bolted to the upper crossbar.
  ctx.globalAlpha = 0.72;
  ctx.save();
  ctx.translate(centreX + 210, centreY - 160);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#f2d7e4';
  ctx.fillRect(-92, -34, 184, 60);
  ctx.strokeStyle = '#8d2f57'; ctx.lineWidth = 4;
  ctx.strokeRect(-92, -34, 184, 60);
  ctx.fillStyle = '#8d2f57';
  ctx.font = '1000 25px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TRENDING', 0, 6);
  ctx.restore();

  // Climbing rank markers and absurd percentages, drifting upward.
  ctx.globalAlpha = 0.4;
  const markers = [
    { x: 250, y: centreY - 330, text: '↑ 9,842%' },
    { x: 1010, y: centreY - 90, text: '↑ 412%' },
    { x: 205, y: centreY + 250, text: '#3 ↑' },
    { x: 995, y: centreY + 375, text: '↑ 1,204%' },
    { x: 430, y: centreY + 430, text: '#7 ↑' },
  ];
  ctx.fillStyle = '#f0a6c0';
  ctx.font = '1000 30px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  for (const marker of markers) {
    const drift = ((time * 14 + marker.x) % 90) - 45;
    ctx.fillText(marker.text, marker.x, marker.y + drift);
  }

  // Rising trend arrows behind everything.
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#d76fa1';
  ctx.lineWidth = 10;
  for (const base of [zone.from + 120, zone.from + 640]) {
    ctx.beginPath();
    ctx.moveTo(90, base + 210);
    ctx.lineTo(330, base + 90);
    ctx.lineTo(560, base + 150);
    ctx.lineTo(880, base - 40);
    ctx.lineTo(1180, base - 130);
    ctx.stroke();
  }
  ctx.restore();
}
