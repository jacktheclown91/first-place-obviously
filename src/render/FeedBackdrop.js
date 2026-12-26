// The endless page behind Act 3.
//
// Two parallax rows of posts nobody will ever read. Every card was the same grey
// block, so ten screens of running looked like one. Each card now picks its
// cover from its own position, which keeps it stable while it scrolls. The
// colours stay far darker than anything the player can stand on or be hit by.
const COVERS = ['#3f4f63', '#5a4350', '#40594a', '#5c5139', '#4a4568', '#37585e'];

const LAYERS = [
  { rate: 0.24, spacing: 330, top: 62, height: 170, card: '#1e262e', line: '#36434e', dim: 0.75 },
  { rate: 0.48, spacing: 262, top: 262, height: 132, card: '#26313a', line: '#43525f', dim: 1 },
];

// Small integer hash, so neighbouring cards do not cycle in an obvious order.
const pick = (n) => ((n * 2654435761) >>> 0) >>> 4;

function cover(ctx, kind, x, y, w, h) {
  ctx.fillStyle = 'rgba(226,220,204,.3)';
  ctx.strokeStyle = 'rgba(226,220,204,.3)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (kind === 0) { ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.4, y + h * 0.35); ctx.lineTo(x + w * 0.62, y + h * 0.7); ctx.lineTo(x + w * 0.8, y + h * 0.5); ctx.lineTo(x + w, y + h); ctx.fill(); }
  else if (kind === 1) { ctx.arc(x + w / 2, y + h / 2, h * 0.27, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === 2) { for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 8 + (i * (w - 16)) / 3, y + h * (0.7 - i * 0.2), (w - 16) / 3 - 3, 8); }
  else if (kind === 3) { ctx.moveTo(x + w * 0.36, y + h * 0.28); ctx.lineTo(x + w * 0.72, y + h * 0.5); ctx.lineTo(x + w * 0.36, y + h * 0.72); ctx.fill(); }
  else if (kind === 4) { ctx.arc(x + w * 0.34, y + h * 0.42, 5, 0, Math.PI * 2); ctx.arc(x + w * 0.66, y + h * 0.42, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + w * 0.3, y + h * 0.66, w * 0.4, 5); }
  else { ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + w - 6, y + h - 6); ctx.moveTo(x + w - 6, y + 6); ctx.lineTo(x + 6, y + h - 6); ctx.stroke(); }
}

export function drawFeedBackdropCards(ctx, cameraX, viewWidth) {
  for (const layer of LAYERS) {
    const shift = cameraX * (1 - layer.rate);
    const first = Math.floor((cameraX - shift - 340) / layer.spacing);
    const last = Math.ceil((cameraX - shift + viewWidth + 40) / layer.spacing);
    ctx.globalAlpha = layer.dim;
    for (let index = first; index <= last; index += 1) {
      const seed = pick(index + layer.top * 7);
      const x = index * layer.spacing + shift;
      const y = layer.top + (seed % 3) * 9;
      const width = layer.spacing - 44;
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.fillRect(x + 6, y + 7, width, layer.height);
      ctx.fillStyle = layer.card;
      ctx.fillRect(x, y, width, layer.height);
      const art = layer.height - 28;
      ctx.fillStyle = COVERS[seed % COVERS.length];
      ctx.fillRect(x + 14, y + 14, 84, art);
      cover(ctx, (seed >> 3) % 6, x + 14, y + 14, 84, art);
      ctx.fillStyle = layer.line;
      const text = width - 124;
      ctx.fillRect(x + 110, y + 20, text, 10);
      ctx.fillRect(x + 110, y + 42, text * (0.55 + (seed % 4) * 0.1), 7);
      ctx.fillRect(x + 110, y + 58, text * (0.4 + (seed % 5) * 0.1), 7);
      const lit = 1 + (seed % 5);
      for (let pip = 0; pip < 5; pip += 1) {
        ctx.fillStyle = pip < lit ? '#7d6a35' : layer.line;
        ctx.fillRect(x + 110 + pip * 15, y + layer.height - 26, 10, 10);
      }
    }
  }
  ctx.globalAlpha = 1;
}
