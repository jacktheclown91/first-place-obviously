// The one mark that means "this will cost you a rating".
//
// Red outline around the thing itself, as playtesters asked for, but cut like a
// printed starburst: hard edges, an offset shadow, no glow.
export function drawDangerBurst(ctx, radiusX, radiusY) {
  const points = Math.max(9, Math.min(26, Math.round((radiusX + radiusY) / 6)));
  const spike = Math.max(5, Math.min(11, (radiusX + radiusY) * 0.09));
  const trace = () => {
    ctx.beginPath();
    for (let index = 0; index < points * 2; index += 1) {
      const out = index % 2 ? 0 : spike;
      const angle = (Math.PI * index) / points;
      const x = Math.cos(angle) * (radiusX + out);
      const y = Math.sin(angle) * (radiusY + out);
      if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.lineWidth = 4;
  ctx.translate(2, 3);
  ctx.strokeStyle = 'rgba(20,6,10,.7)';
  trace();
  ctx.stroke();
  ctx.translate(-2, -3);
  ctx.strokeStyle = '#ff4d4d';
  ctx.lineWidth = 3;
  trace();
  ctx.stroke();
  ctx.restore();
}
