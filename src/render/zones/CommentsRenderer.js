export function drawCommentsScenery(ctx, zone, state) {
  const top = zone.from;
  const bottom = zone.to;
  ctx.save();
  ctx.strokeStyle = 'rgba(224,168,93,.22)';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 10]);
  const rails = [118, 158, 198, 238, 278, 318];
  for (let i = 0; i < rails.length; i += 1) {
    const x = rails[i];
    const y1 = bottom - 118 - i * 120;
    const y2 = Math.max(top + 70, y1 - 150);
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.lineTo(x + 34, y2); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(224,168,93,.08)';
  ctx.fillRect(1040, top + 90, 120, bottom - top - 180);
  ctx.fillStyle = '#e0a85d';
  ctx.font = '1000 12px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.save(); ctx.translate(1100, top + 470); ctx.rotate(Math.PI / 2); ctx.fillText('REPLIES CONTINUE BELOW', 0, 0); ctx.restore();
  ctx.restore();
}
