export function drawScopeScenery(ctx, zone) {
  ctx.save();
  ctx.globalAlpha = 0.46;
  ctx.strokeStyle = '#a86139';
  ctx.lineWidth = 9;
  const towers = [[100, 350], [840, 1080]];
  for (const [left, right] of towers) {
    ctx.beginPath(); ctx.moveTo(left, zone.to); ctx.lineTo((left + right) / 2, zone.from + 10); ctx.lineTo(right, zone.to); ctx.stroke();
    for (let y = zone.from + 95; y < zone.to; y += 170) {
      ctx.beginPath(); ctx.moveTo(left + 20, y); ctx.lineTo(right - 20, y); ctx.stroke();
    }
  }
  ctx.setLineDash([20, 15]); ctx.strokeStyle = '#e29b65';
  for (let y = zone.from + 70; y < zone.to; y += 245) { ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(1235, y); ctx.stroke(); }
  ctx.restore();
}
