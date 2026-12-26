// The Number Goes Up Department is anchored by one colossal odometer drum.
//
// A blind reviewer looked at this zone with its title hidden and said "just
// shapes, no real identity". It was built from a dozen medium counter wheels and
// a flat background numeral — a texture rather than a place. One dominant object
// beats twelve medium props, which the Visual Novel zone had already proved by
// being identified from its companion alone.
//
// The drum is the only circle of this scale in the game, so the zone survives the
// grayscale and thumbnail tests on silhouette. It shows the player's live score,
// which makes the environment state the joke instead of a sign explaining it.
export function drawNumbersScenery(ctx, zone, state) {
  const centreX = 640;
  const centreY = zone.from + 470;
  const radius = 330;
  const score = Math.max(0, Math.floor(Number(state?.score?.score) || 0));
  // The drum turns as the score climbs, so the zone is visibly driven by play.
  const spin = score * 0.0009 + (Number(state?.time) || 0) * 0.05;

  ctx.save();
  // Set well back. The drum is the zone's identity, not its route: an earlier
  // pass drew it at full strength and the climbable platforms stopped reading
  // in front of it, which is the exact readability failure a playtester raised.
  ctx.globalAlpha = 0.5;

  // Mounting brackets: the drum is bolted to the page rather than floating.
  ctx.fillStyle = '#24331c';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(centreX + side * (radius + 26), centreY);
    ctx.fillRect(-30, -120, 60, 240);
    ctx.fillStyle = '#3d5730';
    ctx.fillRect(-16, -96, 32, 192);
    ctx.restore();
    ctx.fillStyle = '#24331c';
  }

  // Drum body.
  ctx.fillStyle = '#16220f';
  ctx.beginPath(); ctx.arc(centreX, centreY, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5f8c48';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = '#3d5730';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(centreX, centreY, radius - 30, 0, Math.PI * 2); ctx.stroke();

  // Rotating spokes and tick marks: the mechanism has to be visibly turning.
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(spin);
  ctx.strokeStyle = '#2f4723';
  ctx.lineWidth = 9;
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 78, Math.sin(angle) * 78);
    ctx.lineTo(Math.cos(angle) * (radius - 44), Math.sin(angle) * (radius - 44));
    ctx.stroke();
  }
  ctx.fillStyle = '#6ba550';
  for (let index = 0; index < 36; index += 1) {
    const angle = (index / 36) * Math.PI * 2;
    ctx.save();
    ctx.translate(Math.cos(angle) * (radius - 62), Math.sin(angle) * (radius - 62));
    ctx.rotate(angle);
    ctx.fillRect(-4, -11, 8, 22);
    ctx.restore();
  }
  ctx.restore();

  // Hub.
  ctx.fillStyle = '#3d5730';
  ctx.beginPath(); ctx.arc(centreX, centreY, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8bc96f'; ctx.lineWidth = 6; ctx.stroke();

  // The viewing window, where the count is actually read. Offset below the hub
  // so the moving PROGRESS lift does not sit across the digits.
  const windowY = centreY + 168;
  const windowWidth = 470;
  const windowHeight = 108;
  ctx.fillStyle = '#0c1408';
  ctx.fillRect(centreX - windowWidth / 2, windowY - windowHeight / 2, windowWidth, windowHeight);
  ctx.strokeStyle = '#8bc96f';
  ctx.lineWidth = 8;
  ctx.strokeRect(centreX - windowWidth / 2, windowY - windowHeight / 2, windowWidth, windowHeight);
  // Digit separators, so it reads as a mechanical counter and not a text box.
  ctx.strokeStyle = '#2f4723';
  ctx.lineWidth = 3;
  for (let index = 1; index < 7; index += 1) {
    const x = centreX - windowWidth / 2 + (windowWidth / 7) * index;
    ctx.beginPath(); ctx.moveTo(x, windowY - windowHeight / 2 + 6); ctx.lineTo(x, windowY + windowHeight / 2 - 6); ctx.stroke();
  }
  ctx.fillStyle = '#a2e27f';
  ctx.font = '1000 74px ui-monospace, Consolas, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // The count itself stays at full strength: it is the one thing meant to be read.
  ctx.globalAlpha = 0.95;
  ctx.fillText(String(score).padStart(7, '0').slice(-7), centreX, windowY + 3);
  ctx.globalAlpha = 0.5;
  ctx.textBaseline = 'alphabetic';

  // Faint mechanical rails above and below, tying the drum into the shaft.
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#547a44';
  ctx.lineWidth = 8;
  for (const y of [zone.from + 60, zone.to - 70]) {
    ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(1200, y); ctx.stroke();
  }
  ctx.restore();
}
