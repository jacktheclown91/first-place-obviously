export function drawVisualNovelScenery(ctx, zone) {
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#815c92';
  ctx.lineWidth = 7;
  ctx.strokeRect(70, zone.from + 85, 260, 690);
  ctx.strokeRect(950, zone.from + 125, 260, 650);
  ctx.setLineDash([22, 12]);
  ctx.beginPath(); ctx.moveTo(330, zone.from + 210); ctx.lineTo(950, zone.from + 210); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(330, zone.from + 655); ctx.lineTo(950, zone.from + 655); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#cda9da';
  ctx.beginPath(); ctx.arc(198, zone.from + 340, 76, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1080, zone.from + 355, 76, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
