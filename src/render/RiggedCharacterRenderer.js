// The Act 4 ZIP: the same character, animated in a different idiom.
//
// `CharacterRenderer` animates by deformation — squash, stretch, tilt on a rigid
// body. That is a real technique and two blind reviews cleared it by name, so it
// is not being replaced; it stays, and it stays in Acts 1-3.
//
// This one animates by articulation: two-segment arms and legs on actual joints,
// posed per state, with the body deformation reduced to a supporting role. The
// difference has to be legible in a still frame side by side with the old one,
// because the menu puts them side by side on purpose.
//
// Limbs are stroked round-cap lines with a dark underlay, which is the treatment
// the old legs already used. Nothing here introduces gradients, glow, or
// particles — the fidelity comes from more authored motion, not more filter.

const HALF_PI = Math.PI / 2;

/**
 * Two-segment forward kinematics. Angles are measured from straight-down and
 * rotate toward the character's front, so a pose reads the same whichever way
 * the ZIP is facing and the mirror is a single ctx.scale at the top.
 */
function jointPositions(originX, originY, upperAngle, lowerAngle, upperLength, lowerLength) {
  const elbowX = originX + Math.sin(upperAngle) * upperLength;
  const elbowY = originY + Math.cos(upperAngle) * upperLength;
  const total = upperAngle + lowerAngle;
  return {
    elbowX,
    elbowY,
    handX: elbowX + Math.sin(total) * lowerLength,
    handY: elbowY + Math.cos(total) * lowerLength,
  };
}

/**
 * `tone` separates the far side of the body from the near side. Drawing both
 * pairs in the same cream put the back limbs behind a cream torso, which hid
 * half the articulation: the character read as one-armed in most poses.
 */
function limb(ctx, originX, originY, upperAngle, lowerAngle, upperLength, lowerLength, width, tone) {
  const { elbowX, elbowY, handX, handY } =
    jointPositions(originX, originY, upperAngle, lowerAngle, upperLength, lowerLength);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
  };

  // Dark underlay first so the limb keeps an outline against paper and against
  // the body, the same way the torso is outlined.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#172126';
  ctx.lineWidth = width + 5;
  trace();

  ctx.strokeStyle = tone;
  ctx.lineWidth = width;
  trace();

  return { elbowX, elbowY, handX, handY };
}

/**
 * The axe, drawn in the ZIP's front hand.
 *
 * A chop with empty hands reads as punching the tree — the ZIP's arms are short
 * relative to its body and cannot reach a trunk, so without a tool the swing has
 * nothing to explain it.
 *
 * There is one tool and it is used for everything, including the rock, because
 * the update only ever implemented one. It comes out of the backpack, which is
 * the point: the discard costs the player a verb they were just taught.
 *
 * Flat shapes only. No metallic gradient, no shine, no impact flash — the locked
 * visual grammar rejects those as proof of polish.
 */
function drawAxe(ctx, handX, handY, angle) {
  ctx.save();
  ctx.translate(handX, handY);
  // The haft continues the forearm's line, so the tool reads as gripped rather
  // than stuck to the hand.
  ctx.rotate(angle);

  // Haft. Drawn from a little behind the grip so a fist is implied.
  ctx.strokeStyle = '#172126';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -34); ctx.stroke();
  ctx.strokeStyle = '#7a5330';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -33); ctx.stroke();

  // Head: an asymmetric wedge, so the cutting edge is obvious in a still frame.
  ctx.beginPath();
  ctx.moveTo(-2, -30);
  ctx.lineTo(13, -37);
  ctx.lineTo(16, -25);
  ctx.lineTo(-2, -20);
  ctx.closePath();
  ctx.fillStyle = '#c2d3cf';
  ctx.fill();
  ctx.strokeStyle = '#172126';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.restore();
}

// Near side matches the body; far side is knocked back so depth reads without
// adding a light source, which the locked visual grammar does not allow.
//
// The far tone is cool, not brown. A desaturated warm grey against warm paper
// read as dirt on the envelope rather than as the same material in shade; this
// borrows the cool grey-green already used for the envelope's folded corner, so
// the far limbs stay part of the character's own palette.
const NEAR_TONE = '#f1eadb';
const FAR_TONE = '#a8bcb8';

// Segment length to width runs about 2:1. The first pass was 35 long and 8 wide
// and read as a marionette; the correction went to 27 long and 10 wide, which
// made each segment nearly as thick as it was long, so the elbow disappeared
// into a sausage. Joints only read when the segment is clearly longer than it
// is thick.
const ARM_UPPER = 14;
const ARM_LOWER = 13;
const ARM_WIDTH = 7;
const LEG_UPPER = 13;
const LEG_LOWER = 12;
const LEG_WIDTH = 9;

// The Act 4 envelope is smaller than the Act 1-3 one. Articulated limbs need
// somewhere to be, and the deformation character's body fills nearly the whole
// sprite: hanging real legs off the bottom of it put the feet 24px below the
// collision box, which in play would sink the ZIP into every platform it stood
// on. Shrinking the body keeps the overall silhouette the same height as the
// original while giving the limbs room to read.
const BODY_W = 56;
const BODY_H = 54;
// Where the feet land when standing, and the line the contact shadow sits on.
const GROUND_Y = 52;

// The shrunken body cost about eight percent of the silhouette, which made the
// Act 4 ZIP visibly smaller than the Act 1-3 one — an upgrade that reads as a
// downgrade. This scales the whole character back up about its own footline, so
// the feet stay planted on the same ground and the head returns to the height
// the deformation character stands at.
//
// Legacy silhouette: -34 (body top) to 52 (feet) = 86.
// This rig unscaled:  -27 (body top) to 52 (feet) = 79.
const LEGACY_SILHOUETTE = 86;
const RIG_SILHOUETTE = 79;
const SILHOUETTE_SCALE = LEGACY_SILHOUETTE / RIG_SILHOUETTE;

// Limbs attach at the silhouette edge, not inside it. The body is a filled
// rectangle 62 wide and 68 tall in the same cream as the limbs, so anything
// rooted inside it is drawn on top of it and reads as an object resting on the
// envelope rather than a limb growing out of one. Hips go at the bottom edge
// and shoulders at the side edge, which is also what lets the legs carry the
// dance instead of disappearing behind the torso.
const SHOULDER_X = 27;
const SHOULDER_Y = -8;
const HIP_X = 10;
const HIP_Y = 26;

/**
 * The dance phrase.
 *
 * Eight beats at two beats per second, so it loops every four seconds and reads
 * as a repeating routine rather than a wobble. It is built as steps with weight
 * behind them: shift right, shift left, both arms up with a double bounce, then
 * a turn. The old ZIP's dance was a sine sway on the whole body, which is the
 * thing this exists to stop being.
 */
function dancePose(time) {
  const beat = (time * 2) % 8;
  const phase = beat % 2;
  const smooth = Math.sin((phase / 2) * Math.PI);

  // Weight shifts to the leading foot, and the body follows it late.
  const stepping = beat < 4;
  const lead = beat < 2 || (beat >= 4 && beat < 6) ? 1 : -1;

  if (stepping) {
    // Beats 1-4: side steps. Arms swing across the body against the step, the
    // way people actually move, rather than mirroring it.
    const swing = smooth * lead;
    return {
      // Both arms stay on their own side of the body through the whole swing.
      // Letting the far arm cross puts a hand over the zipper teeth.
      armFront: [0.7 - swing * 0.5, 0.5 + swing * 0.2],
      armBack: [-0.7 - swing * 0.5, -0.5 + swing * 0.2],
      // The step is deliberately large. At half this amplitude the legs moved
      // but the eye did not register it, and the routine read as a dance from
      // the waist up: arms doing everything, feet politely shuffling.
      legFront: [0.16 + swing * 0.68, -(0.22 + smooth * 0.55)],
      legBack: [-0.16 + swing * 0.62, -(0.38 + smooth * 0.42)],
      tilt: swing * 0.15,
      yOffset: -smooth * 5,
      sx: 1 + smooth * 0.03,
      sy: 1 - smooth * 0.04,
      hipShift: swing * 9,
      facingFlip: 0,
    };
  }

  if (beat < 6) {
    // Beats 5-6: both arms up, two bounces. The bounce is on the knees, not on
    // a body offset, so it lands like weight instead of hovering.
    const bounce = Math.abs(Math.sin(phase * Math.PI * 2));
    return {
      armFront: [2.5 + bounce * 0.25, 0.35],
      armBack: [-2.5 - bounce * 0.25, -0.35],
      legFront: [0.2, -(0.34 + bounce * 0.8)],
      legBack: [-0.2, -(0.34 + bounce * 0.8)],
      tilt: 0,
      yOffset: bounce * 7,
      sx: 1 + bounce * 0.05,
      sy: 1 - bounce * 0.06,
      hipShift: 0,
      facingFlip: 0,
    };
  }

  // Beats 7-8: a turn, then land in a pose. The flip is handed back to the
  // caller so the character genuinely faces the other way afterwards.
  const turn = (beat - 6) / 2;
  const landing = Math.max(0, (turn - 0.7) / 0.3);
  return {
    armFront: [1.5 - turn * 0.6, 0.5 + landing * 0.4],
    armBack: [-1.9 + turn * 0.7, -0.4],
    legFront: [0.3 - turn * 0.2, -(0.2 + landing * 0.4)],
    legBack: [-0.3 + turn * 0.5, -(0.34)],
    tilt: Math.sin(turn * Math.PI) * 0.2,
    yOffset: -Math.sin(turn * Math.PI) * 9,
    sx: 1 - Math.sin(turn * Math.PI) * 0.16,
    sy: 1 + Math.sin(turn * Math.PI) * 0.08,
    hipShift: 0,
    facingFlip: turn,
  };
}

/**
 * Per-state joint angles. Every entry has to be identifiable as a still frame,
 * because `AI_TELL_SCAN.md` rejects the pass when the ZIP's action is unclear in
 * idle, run, jump, dash, landing, hit, or panic evidence — and the evidence is
 * stills, not video.
 */
/**
 * The gathering swings.
 *
 * A swing is three unequal beats: a slow wind-up that loads the pose, a fast
 * strike, and a recovery that is slower than the strike but faster than the
 * wind-up. Splitting them evenly makes the whole thing read as a wobble, because
 * the eye reads speed contrast as force.
 *
 * `IMPACT_AT` is where the tool actually connects, and the game hooks the same
 * constant to spawn chips and register the hit — so the debris leaves the trunk
 * on the frame the axe reaches it rather than on the button press.
 */
export const IMPACT_AT = 0.45;

/**
 * The frame the backpack leaves the ZIP's hand.
 *
 * RefusalScene starts the throw 0.35s before its `discard` beat and runs the
 * pose over 0.85s (see its `refusal` getter), so the pack must be released
 * 0.35/0.85 of the way through or the bag begins flying while the arm is still
 * winding up.
 */
export const RELEASE_AT = 0.41;

/**
 * Taking the backpack, and getting rid of it.
 *
 * Deliberately not mirror images of each other. Receiving is tentative — the
 * arms go out and the weight goes back, because the ZIP is being handed
 * something it did not ask for. The throw is committed: full wind-up behind the
 * head, everything forward, no hesitation. The act turns on the second one being
 * the character's own decision, so it cannot read as a shrug.
 */
function packPose(kind, progress) {
  const p = Math.max(0, Math.min(1, progress));

  if (kind === 'receive') {
    // Reach out, take the weight, settle. The lean is backwards throughout: it
    // is heavier than expected, which is the joke of the whole update.
    const reach = Math.min(1, p / 0.5);
    const settle = Math.max(0, (p - 0.5) / 0.5);
    const ease = Math.sin(reach * Math.PI * 0.5);
    return {
      armFront: [1.15 * ease - settle * 0.75, -0.5 - settle * 0.25],
      armBack: [0.95 * ease - settle * 0.7, 0.45 + settle * 0.2],
      legFront: [0.14, -(0.2 + settle * 0.22)],
      legBack: [-0.2, -(0.24 + settle * 0.3)],
      tilt: -ease * 0.12 + settle * 0.05,
      yOffset: settle * 4,
      sx: 1, sy: 1 - settle * 0.03,
      hipShift: -ease * 3, facingFlip: 0,
    };
  }

  // Throw. Wind-up behind the head, release, follow through low and forward.
  const wind = Math.min(1, p / RELEASE_AT);
  const after = Math.max(0, (p - RELEASE_AT) / (1 - RELEASE_AT));
  const windEase = Math.sin(wind * Math.PI * 0.5);
  const upper = -2.55 * windEase + after * 3.35;
  return {
    armFront: [upper, -0.55 + after * 0.5],
    // The off arm counterweights rather than mirroring, which is what stops a
    // throw looking like a stretch.
    armBack: [1.1 * windEase - after * 1.5, 0.4],
    legFront: [0.1 + after * 0.42, -(0.2)],
    legBack: [-0.24 - windEase * 0.2, -(0.3 + after * 0.35)],
    tilt: -windEase * 0.14 + after * 0.26,
    yOffset: 0,
    sx: 1 + after * 0.05, sy: 1 - after * 0.04,
    hipShift: -windEase * 4 + after * 5, facingFlip: 0,
  };
}

function workPose(kind, progress) {
  const p = Math.max(0, Math.min(1, progress));
  const heavy = kind === 'mine';

  // Berries and grass: a crouch and a reach, no overhead arc at all.
  if (kind === 'pick') {
    const reach = p < IMPACT_AT ? p / IMPACT_AT : 1 - (p - IMPACT_AT) / (1 - IMPACT_AT);
    const ease = Math.sin(reach * Math.PI * 0.5);
    // The hand goes DOWN, not forward. Berries and grass sit on the ground, and
    // a horizontal reach past them reads as pointing at the bush rather than
    // picking from it.
    return {
      armFront: [0.62 - ease * 0.3, 0.5 - ease * 0.22],
      armBack: [-0.5 - ease * 0.2, -0.5],
      legFront: [0.34, -(0.5 + ease * 0.45)],
      legBack: [-0.3, -(0.5 + ease * 0.45)],
      tilt: ease * 0.16, yOffset: ease * 7,
      sx: 1 + ease * 0.04, sy: 1 - ease * 0.06,
      hipShift: 0, facingFlip: 0,
    };
  }

  // Chop and mine share a shape; the pick is heavier, so it winds further back,
  // drops lower, and takes the body with it.
  // The strike ends forward AND low. The first version ended at 0.95 with a
  // 0.42 elbow, which totals near a right angle: the arm finished pointing
  // straight out, so a chop read as a punch. The ZIP's arms are short relative
  // to its body and physically cannot reach the base of a trunk, so the strike
  // has to sell itself by direction rather than by contact.
  const loadTo = heavy ? -2.8 : -2.45;
  const strikeTo = heavy ? 0.62 : 0.72;
  let upper;
  let lean;
  // The strike ENDS on the impact frame. Running it past IMPACT_AT leaves the
  // tool still descending when the game has already thrown the debris — the
  // chips come off the trunk before the axe arrives.
  const WIND_UP_UNTIL = 0.32;
  if (p < WIND_UP_UNTIL) {
    // Wind-up, eased out so it settles at the top of the arc.
    const w = Math.sin((p / WIND_UP_UNTIL) * Math.PI * 0.5);
    upper = 0.2 + (loadTo - 0.2) * w;
    lean = -w * (heavy ? 0.16 : 0.11);
  } else if (p < IMPACT_AT) {
    // Strike. Short and linear: easing this is what kills the sense of force.
    const s = (p - WIND_UP_UNTIL) / (IMPACT_AT - WIND_UP_UNTIL);
    upper = loadTo + (strikeTo - loadTo) * s;
    lean = -(heavy ? 0.16 : 0.11) + s * (heavy ? 0.34 : 0.25);
  } else {
    // Recovery back to a neutral carry.
    const r = (p - IMPACT_AT) / (1 - IMPACT_AT);
    const ease = Math.sin(r * Math.PI * 0.5);
    upper = strikeTo + (0.2 - strikeTo) * ease;
    lean = (heavy ? 0.18 : 0.14) * (1 - ease);
  }

  // Both hands on the tool, so the back arm tracks the front with a small
  // offset rather than swinging independently.
  // The elbow stays nearly straight through the strike. Bending it pushes the
  // total toward horizontal, which is what flattened the chop.
  const elbow = p >= WIND_UP_UNTIL && p < IMPACT_AT ? (heavy ? 0.08 : 0.15) : (heavy ? 0.5 : 0.42);
  return {
    armFront: [upper, elbow],
    armBack: [upper - 0.28, elbow + 0.1],
    // The braced leg stays planted; the other takes the weight shift. The pick
    // drops the whole body into the swing far harder than the axe does — that
    // drop is what separates the two at a glance, since the arcs alone read
    // almost identically.
    legFront: [0.2 + lean * 0.5, -(0.24 + Math.abs(lean) * (heavy ? 2.1 : 0.5))],
    legBack: [-0.24 + lean * 0.3, -(0.3 + Math.abs(lean) * (heavy ? 1.7 : 0.4))],
    tilt: lean * (heavy ? 1.1 : 0.5),
    yOffset: Math.abs(lean) * (heavy ? 36 : 5),
    sx: 1, sy: 1,
    hipShift: lean * (heavy ? 9 : 4),
    facingFlip: 0,
  };
}

function poseFor(state, time, player) {
  const runPhase = time * 17;

  if (state === 'chop' || state === 'mine' || state === 'pick') {
    return workPose(state === 'mine' ? 'mine' : state === 'pick' ? 'pick' : 'chop',
      Number(player?.workProgress) || 0);
  }

  if (state === 'receive' || state === 'throw') {
    return packPose(state, Number(player?.workProgress) || 0);
  }

  if (state === 'point') {
    // Turned out of the world with one arm thrown at the door. The accusing arm
    // holds still; the small unsettled motion is in the other one and the knees,
    // because a completely frozen character reads as a paused game.
    const shift = Math.sin(time * 2.4);
    return {
      armFront: [1.62 + shift * 0.03, -0.12],
      armBack: [-0.34 - shift * 0.06, -0.3],
      legFront: [0.16, -(0.2)],
      legBack: [-0.2, -(0.22 + shift * 0.02)],
      tilt: -0.05, yOffset: shift * 1.2,
      sx: 1, sy: 1, hipShift: -1.5, facingFlip: 0,
    };
  }

  if (state === 'dance') return dancePose(time);

  if (state === 'run') {
    const cycle = Math.sin(runPhase);
    const counter = Math.sin(runPhase + Math.PI);
    return {
      // Arms pump opposite the legs with a held elbow bend, which is what makes
      // a run read as a run rather than a slide with leg lines attached.
      //
      // The swing must be centred on zero. An earlier version biased it forward
      // to keep the hand clear of the zipper teeth, which meant the arm only
      // ever travelled between "hanging" and "reaching" and never went behind
      // the body: against legs swinging symmetrically, the ZIP read as walking
      // backwards. A near arm crossing the torso mid-stride is correct and the
      // teeth are only hidden for a few frames of a fast cycle.
      armFront: [counter * 0.78, 0.55 + counter * 0.22],
      armBack: [cycle * 0.78, -0.55 + cycle * 0.22],
      legFront: [cycle * 0.62, -(0.15 + Math.max(0, -cycle) * 0.95)],
      legBack: [counter * 0.62, -(0.15 + Math.max(0, -counter) * 0.95)],
      tilt: 0.07,
      yOffset: Math.abs(cycle) * -2,
      sx: 1, sy: 1, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'jump') {
    // Both knees fold past the horizontal so the feet genuinely come up. The
    // first version bent the front leg and left the back one hanging, which
    // reads as a character standing in mid-air.
    return {
      armFront: [-2.15, -0.5], armBack: [-1.65, -0.75],
      legFront: [0.6, -(1.7)], legBack: [-0.15, -(2.05)],
      tilt: 0.09, yOffset: 0, sx: 0.94, sy: 1.1, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'fall') {
    const flail = Math.sin(time * 9) * 0.14;
    return {
      armFront: [2.5 + flail, 0.3], armBack: [-2.4 - flail, -0.3],
      legFront: [-0.3, -(0.5)], legBack: [0.34, -(0.72)],
      tilt: -0.05, yOffset: 0, sx: 1.02, sy: 0.99, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'dash') {
    // Everything sweeps behind. The silhouette should be unmistakably horizontal
    // even with the body deformation removed.
    return {
      armFront: [1.85, 0.45], armBack: [2.1, 0.3],
      legFront: [-1.5, -0.35], legBack: [-1.25, -0.5],
      tilt: -0.13, yOffset: 0, sx: 1.3, sy: 0.8, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'land') {
    // Deep knees, arms dropped and spread for the absorb.
    return {
      armFront: [1.15, -0.85], armBack: [-1.15, 0.85],
      legFront: [0.5, -(1.35)], legBack: [-0.5, -(1.35)],
      tilt: 0, yOffset: 9, sx: 1.16, sy: 0.8, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'hit') {
    const shock = Math.sin(time * 40);
    return {
      armFront: [-2.7 + shock * 0.2, -0.15], armBack: [2.7 + shock * 0.2, 0.15],
      legFront: [0.75, -(0.25)], legBack: [-0.7, -(0.3)],
      tilt: shock * 0.16, yOffset: 0, sx: 1.1, sy: 0.9, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'panic') {
    const flail = Math.sin(time * 27);
    const offbeat = Math.sin(time * 23 + 1.4);
    return {
      armFront: [-2.3 + flail * 0.55, -0.5 - offbeat * 0.4],
      armBack: [2.3 + offbeat * 0.55, 0.5 + flail * 0.4],
      legFront: [flail * 0.3, -(0.45)], legBack: [offbeat * 0.3, -(0.45)],
      tilt: flail * 0.07, yOffset: 0, sx: 1, sy: 1, hipShift: 0, facingFlip: 0,
    };
  }

  if (state === 'celebrate') {
    const hop = Math.abs(Math.sin(time * 6));
    return {
      armFront: [-2.7 - hop * 0.2, -0.3], armBack: [2.7 + hop * 0.2, 0.3],
      legFront: [0.2, -(0.25 + hop * 0.5)], legBack: [-0.2, -(0.25 + hop * 0.5)],
      tilt: Math.sin(time * 3) * 0.11, yOffset: -hop * 16,
      sx: 1 - hop * 0.08, sy: 1 + hop * 0.16, hipShift: 0, facingFlip: 0,
    };
  }

  // Idle. Breathing carried on the shoulders and a slow knee settle, so a
  // standing ZIP still looks alive without drifting off its footing.
  const breath = Math.sin(time * 1.9);
  const sway = Math.sin(time * 0.8);
  return {
    // Biased outward so the forearm hangs beside the envelope rather than down
    // its face. Clearing the zipper is not enough on its own: an arm lying flat
    // across the body still breaks the shape that identifies the character.
    armFront: [0.3 + breath * 0.05, 0.32 + breath * 0.07],
    armBack: [-0.32 - breath * 0.05, -0.34 - breath * 0.07],
    legFront: [0.11, -(0.14 + breath * 0.03)],
    legBack: [-0.11, -(0.14 - breath * 0.03)],
    tilt: sway * 0.02, yOffset: breath * 1.6,
    sx: 1 - breath * 0.012, sy: 1 + breath * 0.016,
    hipShift: sway * 1.5, facingFlip: 0,
  };
}

export class RiggedCharacterRenderer {
  draw(ctx, player, time, floodDistance, hasGoldSticker = false) {
    const state = player.animationState(floodDistance);
    const pose = poseFor(state, time, player);

    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2 + pose.yOffset;

    ctx.save();
    ctx.translate(centerX, centerY);
    // The dance turn flips the character mid-phrase; everything else uses the
    // controller's facing.
    const facing = pose.facingFlip > 0.5 ? -player.facing : player.facing;
    if (facing < 0) ctx.scale(-1, 1);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.sx, pose.sy);
    // Match the legacy silhouette height, pivoting on the footline so the
    // character grows upward rather than sinking through the floor.
    ctx.translate(0, GROUND_Y);
    ctx.scale(SILHOUETTE_SCALE, SILHOUETTE_SCALE);
    ctx.translate(0, -GROUND_Y);

    const hipX = pose.hipShift;

    // The dash trail, carried over from the deformation renderer. It is not
    // decoration: the ZIP is genuinely hard to pick out against stars, hazards,
    // bars and text, and the first version of this rig dropped it.
    const speed = Math.abs(Number(player.vx) || 0) + Math.abs(Number(player.vy) || 0) * 0.5;
    if (state !== 'dash' && speed > 260) {
      const trail = Math.min(3, Math.floor(speed / 260));
      ctx.globalAlpha = 0.16;
      for (let index = 1; index <= trail; index += 1) {
        ctx.fillStyle = '#63c8d8';
        ctx.fillRect(-28 - index * 12, -22 + index, 54, 52);
      }
      ctx.globalAlpha = 1;
    }
    if (state === 'dash') {
      ctx.globalAlpha = 0.32;
      for (let index = 1; index <= 5; index += 1) {
        ctx.fillStyle = index % 2 ? '#63c8d8' : '#e9e3d5';
        ctx.fillRect(-38 - index * 20, -19 + index * 2, 50, 38 - index * 4);
      }
      ctx.globalAlpha = 1;
    }

    // The shadow tracks the feet rather than sitting under a fixed centre.
    // Feet that swing off a stationary ellipse made the dance look airborne.
    const backFoot = jointPositions(hipX - HIP_X, HIP_Y, pose.legBack[0], pose.legBack[1], LEG_UPPER, LEG_LOWER);
    const frontFoot = jointPositions(hipX + HIP_X, HIP_Y, pose.legFront[0], pose.legFront[1], LEG_UPPER, LEG_LOWER);
    const footCentre = (backFoot.handX + frontFoot.handX) / 2;
    const footSpread = Math.abs(frontFoot.handX - backFoot.handX);
    const lowestFoot = Math.max(backFoot.handY, frontFoot.handY);
    // Lifted feet shrink and soften the contact patch instead of leaving a full
    // shadow under a character that is not touching anything.
    const lift = Math.max(0, GROUND_Y - lowestFoot) / 30;
    ctx.globalAlpha = Math.max(0.12, 0.42 - lift * 0.3);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(footCentre, GROUND_Y, Math.max(15, 20 + footSpread * 0.45) * (1 - lift * 0.35), 7 * (1 - lift * 0.4), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    const bodyW = BODY_W;
    const bodyH = BODY_H;
    const fold = 17;

    // Back limbs first, so the torso separates the two sides and the pose stays
    // readable instead of collapsing into one cluster of lines.
    limb(ctx, hipX - HIP_X, HIP_Y, pose.legBack[0], pose.legBack[1], LEG_UPPER, LEG_LOWER, LEG_WIDTH, FAR_TONE);
    limb(ctx, -SHOULDER_X, SHOULDER_Y, pose.armBack[0], pose.armBack[1], ARM_UPPER, ARM_LOWER, ARM_WIDTH, FAR_TONE);

    // The envelope's handedness reads as its facing. The zipper teeth and the
    // folded corner sit on the LEADING side, and the clean eye-side trails — the
    // opposite of a face, so the eye you notice is the one out front. Everything
    // that carries a left/right bias is drawn to put the fold, teeth, and back
    // panel on the +x (forward) side, so the ZIP faces the way it moves. The
    // poses already assume forward is +x; this is the art finally agreeing.
    ctx.fillStyle = '#63c4d5';
    ctx.fillRect(-bodyW / 2 + 7, -bodyH / 2 + 7, bodyW, bodyH);
    ctx.fillStyle = '#f1eadb';
    ctx.beginPath();
    ctx.moveTo(bodyW / 2, -bodyH / 2);
    ctx.lineTo(-bodyW / 2 + fold, -bodyH / 2);
    ctx.lineTo(-bodyW / 2, -bodyH / 2 + fold);
    ctx.lineTo(-bodyW / 2, bodyH / 2);
    ctx.lineTo(bodyW / 2, bodyH / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#c2d3cf';
    ctx.beginPath();
    ctx.moveTo(-bodyW / 2 + fold, -bodyH / 2);
    ctx.lineTo(-bodyW / 2, -bodyH / 2 + fold);
    ctx.lineTo(-bodyW / 2 + fold, -bodyH / 2 + fold);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#26343a';
    ctx.fillRect(-4, -21, 8, 34);
    for (let index = 0; index < 4; index += 1) ctx.fillRect(-13, -18 + index * 9, 9, 4);
    ctx.fillRect(-7, 11, 15, 8);

    if (state === 'hit') {
      ctx.strokeStyle = '#26343a';
      ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 16 - 4, -14); ctx.lineTo(side * 16 + 4, -5);
        ctx.moveTo(side * 16 + 4, -14); ctx.lineTo(side * 16 - 4, -5);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-11, 7); ctx.quadraticCurveTo(0, -1, 11, 7); ctx.stroke();
    } else {
      const eyeHeight = state === 'panic' ? 10 : 7;
      ctx.fillRect(-19, -15, 6, eyeHeight);
      ctx.fillRect(13, -15, 6, eyeHeight);
      if (state === 'panic') { ctx.beginPath(); ctx.arc(1, 5, 7, 0, Math.PI * 2); ctx.stroke(); }
    }

    if (hasGoldSticker) {
      ctx.fillStyle = '#efc353';
      ctx.strokeStyle = '#6f5514';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-17, 11, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#352909';
      ctx.font = '1000 9px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('#1', -17, 14);
    }

    // Front limbs over the torso.
    limb(ctx, hipX + HIP_X, HIP_Y, pose.legFront[0], pose.legFront[1], LEG_UPPER, LEG_LOWER, LEG_WIDTH, NEAR_TONE);
    const frontHand = limb(ctx, SHOULDER_X, SHOULDER_Y, pose.armFront[0], pose.armFront[1], ARM_UPPER, ARM_LOWER, ARM_WIDTH, NEAR_TONE);

    // The tool is held only for the swings that need one. Berries and grass are
    // picked by hand, and a ZIP holding an axe to pluck a berry is a different
    // and worse joke.
    if ((state === 'chop' || state === 'mine') && player.hasTool !== false) {
      drawAxe(ctx, frontHand.handX, frontHand.handY, pose.armFront[0] + pose.armFront[1]);
    }

    ctx.restore();
  }
}

// Exported for the gates: a pose must actually move its joints between frames,
// and a dance must return to its start after one phrase. The rig dimensions go
// with them so an assertion can never drift from the geometry it is checking —
// the occlusion gate briefly tested a shoulder position the renderer had
// already moved.
export const __test__ = {
  poseFor,
  dancePose,
  workPose,
  IMPACT_AT,
  jointPositions,
  rig: {
    ARM_UPPER, ARM_LOWER, ARM_WIDTH,
    LEG_UPPER, LEG_LOWER, LEG_WIDTH,
    SHOULDER_X, SHOULDER_Y, HIP_X, HIP_Y,
    BODY_W, BODY_H, GROUND_Y,
    NEAR_TONE, FAR_TONE, SILHOUETTE_SCALE,
  },
};
