export function drawDiscoveryScenery(ctx, zone, state) {
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = '#3f8982';
  ctx.lineWidth = 10;
  for (let y = zone.from + 85; y < zone.to; y += 225) {
    const slide = Math.sin(state.time * 0.45 + y * 0.01) * 28;
    ctx.beginPath(); ctx.moveTo(60 + slide, y); ctx.lineTo(1220 + slide, y); ctx.stroke();
    for (let x = 130; x < 1200; x += 245) {
      ctx.fillStyle = '#285956'; ctx.fillRect(x + slide, y - 64, 13, 64);
      ctx.fillRect(x + slide + 20, y - 50, 145, 50);
    }
  }
  ctx.fillStyle = '#72c9c2';
  ctx.font = '1000 40px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(['MOST RECENT', 'NEW & RISING', 'SORT SOMEHOW'][Math.floor(state.time / 2.2) % 3], 640, zone.from + 430);
  ctx.restore();
}
