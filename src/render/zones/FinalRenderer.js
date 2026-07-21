export function drawFinalScenery(ctx, zone) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#a57f25'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(640, zone.from + 460, 480, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#312813'; ctx.fillRect(140, zone.from + 75, 1000, 345);
  ctx.strokeStyle = '#6c561b'; ctx.lineWidth = 4;
  for (let x = 210; x < 1120; x += 120) { ctx.beginPath(); ctx.moveTo(x, zone.from + 75); ctx.lineTo(x, zone.from + 420); ctx.stroke(); }
  ctx.restore();
}
