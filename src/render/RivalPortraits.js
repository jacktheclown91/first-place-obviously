// The other submissions, with faces.
//
// Every rival in Acts 2 and 3 was the same dark box. Each one is now a cover
// that looks like the game its title promises, with a face stuck on it. Flat
// shapes and hard edges only, to stay inside the printed-paper look.
const INK = '#241a20';

const DESIGNS = Object.freeze({
  // Act 3
  'feed-rival-a': { paper: '#c9553f', emblem: 'film', mouth: 'shout' },
  'feed-rival-b': { paper: '#e0a13a', emblem: 'cone', mouth: 'wobble' },
  'feed-rival-c': { paper: '#7fa860', emblem: 'barn', mouth: 'smile' },
  'feed-rival-d': { paper: '#4f8fb8', emblem: 'thumb', mouth: 'grin' },
  'feed-rival-e': { paper: '#8a63a8', emblem: 'two', mouth: 'smirk' },
  'feed-rival-f': { paper: '#d3a83c', emblem: 'medal', mouth: 'grin' },
  'feed-rival-g': { paper: '#5fa79a', emblem: 'tag', mouth: 'smile' },
  // Act 2
  'rival-discovery': { paper: '#5f93b5', emblem: 'steps', mouth: 'smile' },
  'rival-scope': { paper: '#8d6f56', emblem: 'cone', mouth: 'wobble' },
  'rival-comments': { paper: '#b98a3c', emblem: 'bubble', mouth: 'shout' },
  'rival-trends': { paper: '#4c8f9c', emblem: 'fish', mouth: 'smile' },
  'rival-vn': { paper: '#c97898', emblem: 'heart', mouth: 'smirk' },
  'rival-numbers': { paper: '#76a552', emblem: 'coin', mouth: 'wobble' },
  'rival-thumbnails': { paper: '#c9553f', emblem: 'arrow', mouth: 'shout' },
  'rival-upload': { paper: '#9a90a8', emblem: 'clock', mouth: 'smirk' },
});
const FALLBACK = { paper: '#a8707f', emblem: 'thumb', mouth: 'smirk' };

function shape(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function disc(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// Drawn standing on the card's top edge, centred on x = 0, up to ~26px tall.
const EMBLEMS = {
  film(ctx) {
    shape(ctx, [[-20, 0], [-20, -20], [20, -20], [20, 0]], '#efe6d4');
    shape(ctx, [[-6, -16], [9, -10], [-6, -4]], '#c9553f');
  },
  cone(ctx) {
    shape(ctx, [[-14, 0], [-4, -24], [4, -24], [14, 0]], '#ef8a3d');
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(-9, -13, 18, 5);
  },
  barn(ctx) {
    shape(ctx, [[-17, 0], [-17, -13], [0, -25], [17, -13], [17, 0]], '#b8402f');
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(-5, -11, 10, 11);
  },
  thumb(ctx) {
    shape(ctx, [[-13, 0], [-13, -13], [-3, -13], [1, -26], [8, -24], [6, -14], [15, -13], [13, 0]], '#f3c85b');
  },
  two(ctx) {
    shape(ctx, [[-14, 0], [-14, -26], [14, -26], [14, 0]], '#f3c85b');
    ctx.fillStyle = INK;
    ctx.font = '1000 24px Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2', 0, -5);
  },
  medal(ctx) {
    shape(ctx, [[-12, -26], [-2, -26], [4, -10], [-4, -10]], '#c9553f');
    shape(ctx, [[12, -26], [2, -26], [-4, -10], [4, -10]], '#4f8fb8');
    disc(ctx, 0, -8, 9, '#f3c85b');
  },
  tag(ctx) {
    shape(ctx, [[-20, -11], [-11, -22], [20, -22], [20, 0], [-11, 0]], '#efe6d4');
    ctx.fillStyle = '#2f7a4f';
    ctx.font = '1000 15px Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('$0', 6, -6);
  },
  steps(ctx) {
    shape(ctx, [[-20, 0], [-20, -8], [-7, -8], [-7, -16], [7, -16], [7, -24], [20, -24], [20, 0]], '#76a552');
  },
  bubble(ctx) {
    shape(ctx, [[-19, -24], [19, -24], [19, -8], [2, -8], [-5, 0], [-6, -8], [-19, -8]], '#efe6d4');
    ctx.fillStyle = INK;
    for (const x of [-10, -2, 6]) ctx.fillRect(x, -18, 4, 4);
  },
  fish(ctx) {
    shape(ctx, [[-17, -11], [-4, -21], [9, -13], [19, -21], [19, -2], [9, -9], [-4, -2]], '#ef9d62');
    ctx.fillStyle = INK;
    ctx.fillRect(-10, -13, 4, 4);
  },
  heart(ctx) {
    shape(ctx, [[0, 0], [-16, -14], [-14, -23], [-6, -25], [0, -18], [6, -25], [14, -23], [16, -14]], '#e0486b');
  },
  coin(ctx) {
    disc(ctx, 0, -12, 13, '#f3c85b');
    ctx.fillStyle = INK;
    ctx.fillRect(-2, -19, 4, 14);
  },
  arrow(ctx) {
    shape(ctx, [[-7, -26], [7, -26], [7, -13], [15, -13], [0, 1], [-15, -13], [-7, -13]], '#f3e23f');
  },
  clock(ctx) {
    disc(ctx, 0, -12, 13, '#efe6d4');
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -12);
    ctx.lineTo(6, -9);
    ctx.stroke();
  },
};

/**
 * A face, centred on the origin and sized in units of `size` (roughly half its
 * width). Shared with the boss, which has the same construction and a bigger ego.
 */
export function drawFace(ctx, size, { mouth = 'smile', eyes = 'open', brow = 0, look = 0 } = {}) {
  const eyeX = size * 0.42;
  const eyeR = size * 0.2;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.5, size * 0.085);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * eyeX, -size * 0.12);
    if (eyes === 'closed') {
      ctx.beginPath();
      ctx.arc(0, 0, eyeR, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    } else if (eyes === 'dizzy') {
      ctx.beginPath();
      ctx.moveTo(-eyeR, -eyeR); ctx.lineTo(eyeR, eyeR);
      ctx.moveTo(eyeR, -eyeR); ctx.lineTo(-eyeR, eyeR);
      ctx.stroke();
    } else {
      disc(ctx, 0, 0, eyeR, '#f8f3e6');
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(look * eyeR * 0.45, 0, eyeR * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    if (brow && eyes !== 'dizzy') {
      ctx.beginPath();
      ctx.moveTo(-eyeR * 1.2, -eyeR * 1.5 + side * brow * eyeR);
      ctx.lineTo(eyeR * 1.2, -eyeR * 1.5 - side * brow * eyeR);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.translate(0, size * 0.36);
  ctx.beginPath();
  if (mouth === 'smile') ctx.arc(0, -size * 0.1, size * 0.26, Math.PI * 0.15, Math.PI * 0.85);
  else if (mouth === 'smirk') { ctx.moveTo(-size * 0.2, size * 0.04); ctx.quadraticCurveTo(size * 0.12, size * 0.12, size * 0.28, -size * 0.1); }
  else if (mouth === 'wobble') { for (let i = 0; i <= 4; i += 1) ctx.lineTo((i - 2) * size * 0.13, (i % 2 ? -1 : 1) * size * 0.05); }
  else if (mouth === 'flat') { ctx.moveTo(-size * 0.22, 0); ctx.lineTo(size * 0.22, 0); }
  if (mouth === 'grin' || mouth === 'shout') {
    const deep = mouth === 'shout' ? 0.34 : 0.22;
    ctx.moveTo(-size * 0.3, -size * 0.08);
    ctx.lineTo(size * 0.3, -size * 0.08);
    ctx.quadraticCurveTo(size * 0.24, size * deep, 0, size * deep);
    ctx.quadraticCurveTo(-size * 0.24, size * deep, -size * 0.3, -size * 0.08);
    ctx.closePath();
    ctx.fillStyle = mouth === 'grin' ? '#f8f3e6' : '#7a2233';
    ctx.fill();
  }
  ctx.stroke();
  ctx.restore();
}

/** Draws one rival cover centred on the origin. `mood` is 0 calm to 1 about to fire. */
export function drawRivalCover(ctx, rival, mood = 0, look = -1) {
  const design = DESIGNS[rival.id] ?? FALLBACK;
  const { width, height } = rival;
  const left = -width / 2;
  const top = -height / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.fillRect(left + 6, top + 7, width, height);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(0, top + 2);
  EMBLEMS[design.emblem]?.(ctx);
  ctx.restore();
  ctx.fillStyle = '#efe6d4';
  ctx.fillRect(left, top, width, height);
  ctx.strokeRect(left, top, width, height);
  ctx.fillStyle = design.paper;
  ctx.fillRect(left + 6, top + 6, width - 12, height - 28);
  // Five filled rating slots: the joke is that they are all doing fine.
  ctx.fillStyle = '#d29a1f';
  const pip = 8;
  const step = 12;
  const pipLeft = -(step * 4 + pip) / 2;
  for (let slot = 0; slot < 5; slot += 1) ctx.fillRect(pipLeft + slot * step, height / 2 - 15, pip, pip);
  ctx.translate(0, top + 6 + (height - 28) / 2);
  drawFace(ctx, Math.min(width - 14, height - 26) * 0.52, {
    mouth: mood > 0.75 ? 'shout' : design.mouth, brow: mood > 0.45 ? 0.55 : 0, look,
  });
  ctx.restore();
}

/** The name, on a strip sized to the whole title. The full name is the joke. */
export function drawNameTag(ctx, title, x, y) {
  ctx.save();
  ctx.font = '900 13px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  const width = ctx.measureText(title).width + 16;
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.fillRect(x - width / 2 + 3, y + 3, width, 21);
  ctx.fillStyle = '#efe6d4';
  ctx.fillRect(x - width / 2, y, width, 21);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - width / 2, y, width, 21);
  ctx.fillStyle = '#2a2028';
  ctx.fillText(title, x, y + 15);
  ctx.restore();
}
