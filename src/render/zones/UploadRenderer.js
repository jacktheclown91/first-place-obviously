// The Upload Queue is anchored by one colossal cloud-and-arrow.
//
// A blind reviewer looked at this zone with its title hidden and called it the
// Comments Section. Both were built from long pale filled horizontal cards on a
// dark field: same silhouette, different hue, which is most of the way to the
// "two zones look like recolored versions of the same composition" rejection.
//
// Two earlier anchors failed here, and measuring the route explains why. This
// zone is five platforms spaced roughly 120px apart, each spanning 430-1090px
// wide: the whole screen is horizontal bands with 120px gaps. A rectangular drop
// target sliced into those gaps is just more horizontal bars, reinforcing the
// exact silhouette that caused the confusion.
//
// A curve and a vertical stroke survive that slicing. The cloud is readable from
// arcs glimpsed between platforms — the same reason the Numbers drum works — and
// the arrow's shaft runs with the climb, cutting against the banding instead of
// joining it. Nothing in the Comments Section is curved or vertical.
export function drawUploadScenery(ctx, zone, state) {
  const centreX = 640;
  const centreY = zone.from + 430;
  const time = Number(state?.time) || 0;

  ctx.save();

  // Cables, kept so the shaft still reads as machinery behind the icon.
  ctx.globalAlpha = 0.26;
  ctx.strokeStyle = '#5b8698';
  ctx.lineWidth = 6;
  for (const x of [78, 1202]) {
    ctx.beginPath();
    ctx.moveTo(x, zone.from - 40);
    ctx.bezierCurveTo(x + 44, zone.from + 230, x - 50, zone.from + 720, x + 14, zone.to + 40);
    ctx.stroke();
  }

  // The drop-target framing survives as supporting context, well back.
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#7fb9cd';
  ctx.lineWidth = 12;
  ctx.setLineDash([46, 30]);
  ctx.lineDashOffset = -(time * 22) % 76;
  ctx.strokeRect(150, zone.from + 110, 980, 620);
  ctx.setLineDash([]);

  // The cloud, built rim-first.
  //
  // Chaining arcs into one path produced a stray tail where the lobes failed to
  // meet. Drawing every lobe oversized in the rim colour and then the same lobes
  // at true size on top gives a clean union silhouette with a uniform outline and
  // no internal seams, which is what has to survive being crossed by the route.
  const scale = 1.5;
  const lobes = [
    [centreX - 168 * scale, centreY + 16 * scale, 76 * scale],
    [centreX - 62 * scale, centreY - 48 * scale, 106 * scale],
    [centreX + 82 * scale, centreY - 20 * scale, 92 * scale],
    [centreX + 176 * scale, centreY + 26 * scale, 66 * scale],
  ];
  const baseTop = centreY + 16 * scale;
  const baseBottom = centreY + 92 * scale;
  const baseLeft = centreX - 168 * scale;
  const baseRight = centreX + 176 * scale;

  const cloud = (grow, colour) => {
    ctx.fillStyle = colour;
    for (const [x, y, r] of lobes) {
      ctx.beginPath(); ctx.arc(x, y, r + grow, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(baseLeft - grow, baseTop - grow, (baseRight - baseLeft) + grow * 2, (baseBottom - baseTop) + grow * 2);
  };

  ctx.globalAlpha = 0.72;
  cloud(13, '#8fcbe0');
  ctx.globalAlpha = 0.62;
  cloud(0, '#123645');

  // The arrow, rising out of the cloud. Its shaft is the one strong vertical in a
  // zone made entirely of horizontals, so it cuts against the banding rather than
  // joining it. Filled in a mid tone: an earlier near-background fill made it
  // read as a hole punched in the cloud instead of an arrow.
  const arrowLift = Math.sin(time * 0.9) * 13 + 13;
  const tipY = centreY - 178 * scale - arrowLift;
  const shoulderY = tipY + 132;
  const footY = centreY + 70 * scale - arrowLift;
  const shaftW = 50;
  const headW = 146;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(centreX, tipY);
  ctx.lineTo(centreX + headW, shoulderY);
  ctx.lineTo(centreX + shaftW, shoulderY);
  ctx.lineTo(centreX + shaftW, footY);
  ctx.lineTo(centreX - shaftW, footY);
  ctx.lineTo(centreX - shaftW, shoulderY);
  ctx.lineTo(centreX - headW, shoulderY);
  ctx.closePath();
  ctx.fillStyle = '#3d86a6';
  ctx.fill();
  ctx.strokeStyle = '#bfe6f4';
  ctx.lineWidth = 12;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.restore();
}
