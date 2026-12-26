const PAPER = '#e9e3d5';
const INK = '#172126';

// A platform that prints its own zone's name is a label, and the title-hidden
// review aid must suppress it — otherwise the frame answers the question the aid
// exists to ask.
//
// This is an authored flag rather than a string match against zone names. The
// matcher it replaced also caught "#2  FIRST PLACE, OBVIOUSLY", which is not a
// label at all: it is the player's own submission card and the object the entire
// climax is about. Blanking it to satisfy a rule about labels would have deleted
// the point of the final scene. Diegetic text stays; labels are marked by hand.
export function isZoneNameLabel(platform) {
  return Boolean(platform?.zoneLabel);
}

export class WorldMaterialRenderer {
  drawPlatform(ctx, platform, state) {
    if (platform.active === false) return;
    const x = platform.runtimeX ?? platform.x;
    const y = platform.runtimeY ?? platform.y;
    const warning = platform.collapseTimer != null;
    ctx.save();
    ctx.translate(x + platform.width / 2, y + platform.height / 2);
    ctx.rotate(platform.rotation + (warning ? Math.sin(state.time * 25) * .013 : 0));
    ctx.translate(-platform.width / 2, -platform.height / 2);
    const method = this.methodFor(platform.type);
    const drawn = this.hideZoneNames && isZoneNameLabel(platform)
      ? { ...platform, title: '' }
      : platform;
    this[method](ctx, drawn, state, warning);
    // One rigid rule: if the ZIP can stand on it, it gets this treatment, and if
    // it cannot, it never does.
    if (!platform.scenery) this.solidity(ctx, platform);
    ctx.restore();
  }

  // The standable-surface grammar.
  //
  // The world is a website, so platforms look like UI and background decoration
  // also looks like UI. A playtester could not tell which cards they could land
  // on, which is the most dangerous failure mode this art direction has.
  //
  // Rather than outlining everything in a gamey colour, every solid surface gets
  // the same physical read: raised paper with visible thickness, a hard dark
  // underside, and a lit top edge. Background cards and Act 3 wreckage are
  // flagged `scenery` and deliberately never get it, so within a few seconds the
  // player learns raised paper is physical and flat paper is not.
  //
  // This runs after the type art so it survives every platform style, and it
  // keys off the bottom edge rather than the outline because platform shapes
  // differ wildly while all of them are stood on from above.
  solidity(ctx, platform) {
    const width = platform.width;
    const height = platform.height ?? 46;
    ctx.save();
    // Cast shadow: the surface sits above the page rather than being printed on it.
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.fillRect(4, height + 1, width, 7);
    // Paper thickness, hard and consistent on every solid surface.
    ctx.fillStyle = '#131b1f';
    ctx.fillRect(0, height - 5, width, 6);
    ctx.fillStyle = 'rgba(255,255,255,.13)';
    ctx.fillRect(0, height - 5, width, 1.5);
    // The lit top edge is the landing surface itself.
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    ctx.fillRect(0, 0, width, 2.5);
    ctx.restore();
  }

  methodFor(type) {
    if (['upload-deck', 'upload-crate', 'upload-stack'].includes(type)) return 'drawFolderStack';
    if (['upload-sheet', 'collapse-interpretation'].includes(type)) return 'drawUploadSheet';
    if (type === 'bounce-comment') return 'drawCommentSpring';
    if (type === 'thumbnail-billboard') return 'drawBillboard';
    if (type === 'tag-rail') return 'drawTagRail';
    if (type === 'gutter-ledge') return 'drawGutterLedge';
    if (type === 'counter-floor') return 'drawCounterFloor';
    if (type === 'counter-digit') return 'drawCounterWheel';
    if (type === 'progress-lift') return 'drawProgressLift';
    if (type === 'counter-roller') return 'drawCounterRoller';
    if (type === 'combo-gate') return 'drawComboGate';
    if (type === 'vn-stage') return 'drawVnStage';
    if (['dialogue-ribbon', 'text-bridge'].includes(type)) return 'drawDialogueRibbon';
    if (type === 'portrait-lift') return 'drawPortraitLift';
    if (type === 'choice-door') return 'drawChoiceDoor';
    if (type === 'skip-launch') return 'drawSkipSpring';
    if (type === 'trend-street') return 'drawTrendStreet';
    if (type === 'trend-stall') return 'drawTrendBooth';
    if (type === 'projectile-sign') return 'drawOpinionLauncher';
    if (type === 'original-idea') return 'drawOriginalPackage';
    if (type === 'comment-floor') return 'drawCommentFloor';
    if (['comment-reply', 'comment-deleted'].includes(type)) return 'drawReplyCard';
    if (type === 'ratio-lift') return 'drawRatioLift';
    if (type === 'construction-deck') return 'drawScaffoldDeck';
    if (['feature-collapse', 'feature-stamp'].includes(type)) return 'drawFeatureRig';
    if (type === 'crane-platform') return 'drawCraneHook';
    if (type === 'roadmap') return 'drawRoadmapRoll';
    if (type === 'discovery-floor') return 'drawDiscoveryConveyor';
    if (type === 'sort-shelf') return 'drawSortShelf';
    if (type === 'visibility-pin') return 'drawPinMechanism';
    if (type === 'refresh-pad') return 'drawRefreshWheel';
    if (['summit-step', 'submission-summit', 'rank-slot-world', 'finish'].includes(type)) return 'drawSummitMount';
    // Act 3 used to be drawn as plain rectangles inside the effects renderer,
    // so it never received the paper material or the standable-surface grammar
    // the rest of the game runs on. It reads as the same world now.
    if (type === 'feed-floor') return 'drawFeedDeck';
    if (type === 'feed-card') return 'drawFeedCard';
    if (type === 'feed-gate') return 'drawFeedGate';
    if (type === 'feed-advert') return 'drawFeedAdvert';
    if (type === 'feed-finish') return 'drawFeedSlot';
    return 'drawFallback';
  }

  shadow(ctx, width, height, offset = 9) {
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.fillRect(offset, offset, width, height);
  }

  printDots(ctx, width, height, color = INK, alpha = .09) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    for (let y = 8; y < height; y += 17) for (let x = 12 + ((y / 17) % 2) * 9; x < width - 5; x += 31) ctx.fillRect(x, y, 1.3, 1.3);
    ctx.restore();
  }

  label(ctx, text, x, y, size = 14, align = 'left', color = INK) {
    if (!text) return;
    ctx.fillStyle = color; ctx.font = `1000 ${size}px ui-monospace, Consolas, Menlo, monospace`; ctx.textAlign = align; ctx.fillText(text, x, y);
  }

  // A label that shrinks to fit rather than overrunning its paper.
  //
  // Text carrying an actual joke has to be bigger than decorative fake-web text
  // or the player reads past it at speed, but the joke lines are also the long
  // ones. This lets the joke tier be set generously and still fit the narrow
  // platforms, instead of every size being tuned down to the worst case.
  fitLabel(ctx, text, x, y, size, maxWidth, align = 'center', color = INK) {
    if (!text) return;
    let chosen = size;
    ctx.font = `1000 ${chosen}px ui-monospace, Consolas, Menlo, monospace`;
    while (chosen > 9 && ctx.measureText(text).width > maxWidth) {
      chosen -= 1;
      ctx.font = `1000 ${chosen}px ui-monospace, Consolas, Menlo, monospace`;
    }
    ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, y);
  }

  // The Trending Feed, in the same paper language as the climb.
  drawFeedDeck(ctx, p) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#d9d2c2'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, p.width - 3, p.height - 3);
    // A row of tiny post rows, so the floor reads as a feed rather than a slab.
    ctx.fillStyle = '#a9a293';
    for (let x = 16; x < p.width - 40; x += 88) { ctx.fillRect(x, 12, 54, 4); ctx.fillRect(x, 22, 34, 3); }
    this.printDots(ctx, p.width, p.height, INK, .07);
    this.fitLabel(ctx, p.title, 16, p.height - 14, 15, p.width - 32, 'left', '#43403a');
  }

  drawFeedCard(ctx, p) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, p.width - 3, p.height - 3);
    // Thumbnail block and a rating row: this is a post, not a ledge.
    ctx.fillStyle = '#63c4d5'; ctx.fillRect(9, 9, 34, p.height - 18);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(9, 9, 34, p.height - 18);
    ctx.fillStyle = '#efc353';
    for (let pip = 0; pip < 5; pip += 1) ctx.fillRect(p.width - 74 + pip * 13, p.height - 17, 9, 6);
    this.fitLabel(ctx, p.title, 52, 28, 16, p.width - 136, 'left', INK);
  }

  drawFeedAdvert(ctx, p) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#efe6d4'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.fillStyle = '#2f6f8f'; ctx.fillRect(0, 0, p.width, 46);
    ctx.strokeStyle = '#241a20'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    this.label(ctx, 'ADVERT', 16, 31, 17, 'left', '#f3efe2');
    ctx.fillStyle = '#e0486b'; ctx.fillRect(16, 62, p.width - 32, 62);
    this.fitLabel(ctx, p.title, p.width / 2, 100, 18, p.width - 48, 'center', '#fff6e0');
    this.label(ctx, 'You have won one rating.', p.width / 2, 146, 13, 'center', '#3a2b31');
    ctx.fillStyle = '#76a552'; ctx.fillRect(48, 160, p.width - 96, 34); ctx.lineWidth = 3; ctx.strokeRect(48, 160, p.width - 96, 34);
    this.label(ctx, 'NOT A BUTTON', p.width / 2, 182, 14, 'center', '#1d2f10');
  }

  drawFeedGate(ctx, p) {
    this.shadow(ctx, p.width, p.height, 7);
    ctx.fillStyle = '#e3d3d9'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = '#7d3550'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    // Stacked "more posts" bars running up the column.
    ctx.fillStyle = '#b8869a';
    for (let y = 16; y < p.height - 30; y += 26) ctx.fillRect(14, y, p.width - 28, 8);
    ctx.save();
    ctx.translate(p.width / 2 + 6, p.height - 22);
    ctx.rotate(-Math.PI / 2);
    this.fitLabel(ctx, p.title, 0, 0, 17, p.height - 46, 'left', '#4d1f31');
    ctx.restore();
  }

  drawFeedSlot(ctx, p) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#f0d68a'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = '#6f5514'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    this.label(ctx, '★', 26, p.height - 14, 26, 'center', '#6f5514');
    this.fitLabel(ctx, p.title, 50, p.height - 15, 18, p.width - 70, 'left', '#3d2f07');
  }

  drawFolderStack(ctx, p) {
    const layers = p.type === 'upload-stack' ? 4 : 2;
    for (let index = layers - 1; index >= 0; index -= 1) {
      const ox = index * 11; const oy = -index * 9;
      ctx.fillStyle = 'rgba(0,0,0,.36)'; ctx.fillRect(ox + 7, oy + 9, p.width - ox, p.height);
      ctx.fillStyle = index % 2 ? '#c6d3d6' : '#afc3ca'; ctx.fillRect(ox, oy, p.width - ox, p.height);
      ctx.fillRect(ox + 28, oy - 14, Math.min(150, p.width * .28), 18);
      ctx.strokeStyle = '#40545c'; ctx.lineWidth = 4; ctx.strokeRect(ox + 2, oy + 2, p.width - ox - 4, p.height - 4);
    }
    ctx.fillStyle = '#40545c'; for (let x = 40; x < p.width - 30; x += 110) ctx.fillRect(x, 7, 7, p.height - 14);
    this.printDots(ctx, p.width, p.height, '#40545c', .08);
  }

  drawUploadSheet(ctx, p, state, warning) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = warning ? '#df765e' : PAPER;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(p.width - 36, 0); ctx.lineTo(p.width, 34); ctx.lineTo(p.width - 3, p.height); ctx.lineTo(12, p.height + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#c4d6d2'; ctx.beginPath(); ctx.moveTo(p.width - 36, 0); ctx.lineTo(p.width, 34); ctx.lineTo(p.width - 36, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.fillRect(22, 14, Math.min(150, p.width * .3), 5); ctx.fillRect(22, 26, Math.min(270, p.width * .55), 4);
    if (p.title) { ctx.save(); ctx.rotate(-.01); this.fitLabel(ctx, p.title, p.width - 20, 32, 17, p.width - 60, 'right', INK); ctx.restore(); }
    if (warning) { ctx.fillStyle = '#9b3c31'; ctx.fillRect(0, p.height - 8, p.width * Math.max(.05, p.collapseTimer / Math.max(.1, p.collapseDelay)), 8); }
  }

  drawCommentSpring(ctx, p) {
    ctx.strokeStyle = '#73bacc'; ctx.lineWidth = 6;
    for (const x of [70, p.width - 70]) { ctx.beginPath(); for (let y = 0; y <= 34; y += 7) ctx.lineTo(x + (y % 14 ? 9 : -9), p.height + y); ctx.stroke(); }
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#d7edf0'; ctx.beginPath(); ctx.roundRect(0, 0, p.width, p.height, 16); ctx.fill();
    ctx.strokeStyle = '#28464e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(54, p.height); ctx.lineTo(96, p.height); ctx.lineTo(72, p.height + 25); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#28464e'; ctx.fillRect(28, 16, p.width - 95, 5); ctx.fillRect(28, 28, p.width - 150, 4);
  }

  drawBillboard(ctx, p) {
    ctx.strokeStyle = '#4c6872'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(60, p.height); ctx.lineTo(45, p.height + 95); ctx.moveTo(p.width - 60, p.height); ctx.lineTo(p.width - 45, p.height + 95); ctx.stroke();
    this.shadow(ctx, p.width, p.height, 11); ctx.fillStyle = '#cde5eb'; ctx.fillRect(0, -72, p.width, p.height + 72); ctx.strokeStyle = '#27424b'; ctx.lineWidth = 5; ctx.strokeRect(2, -70, p.width - 4, p.height + 68);
    ctx.fillStyle = '#589aae'; ctx.fillRect(25, -50, 150, 55); ctx.fillStyle = '#27424b'; ctx.fillRect(205, -42, p.width - 240, 9); ctx.fillRect(205, -22, p.width - 320, 7);
    ctx.fillStyle = '#df6f9c'; ctx.beginPath(); ctx.arc(p.width - 58, -24, 21, 0, Math.PI * 2); ctx.fill();
  }

  drawTagRail(ctx, p) {
    ctx.strokeStyle = '#253a43'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(p.width, 8); ctx.stroke();
    for (let x = 42; x < p.width - 30; x += 112) {
      ctx.strokeStyle = '#253a43'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 33); ctx.stroke();
      ctx.fillStyle = x % 224 ? '#6ca7b6' : '#89bdc8'; ctx.beginPath(); ctx.moveTo(x - 32, 33); ctx.lineTo(x + 34, 33); ctx.lineTo(x + 44, p.height); ctx.lineTo(x - 32, p.height); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#253a43'; ctx.beginPath(); ctx.arc(x - 19, 44, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The descent's gutter ledges: page furniture bolted into the margin.
  //
  // These are the anti-cheese catches that stop an edge-hug from being a 7180px
  // free fall, and they were typed 'tag-rail' — the same art as a real route
  // platform — at a height that squashed the hanging tags into stubs. So the
  // one thing in the descent that is NOT a way down was drawn as a way down,
  // and at 24px on near-black chrome it barely read at all. Reported by
  // play-test.
  //
  // They are `phaseOnly: 'voting'`, so none of this can reach the climb.
  //
  // Cyan is the locked colour for page and system structure, which is literally
  // what these are, and a light plate keeps the lit top edge from solidity()
  // legible against dark chrome — the exact place the shared treatment dies.
  drawGutterLedge(ctx, p) {
    const anchorRight = p.anchor === 'right';
    const height = p.height ?? 24;
    const dir = anchorRight ? -1 : 1;
    // Brackets first, so the plate caps them. They point back at the wall the
    // ledge is bolted to, which is what separates this silhouette from a rail
    // floating in the route.
    ctx.fillStyle = '#3f6b78';
    for (const x of anchorRight ? [p.width - 12, p.width - 62] : [12, 62]) {
      ctx.beginPath();
      ctx.moveTo(x, height - 1);
      ctx.lineTo(x + 24 * dir, height - 1);
      ctx.lineTo(x, height + 17);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#89bdc8';
    ctx.fillRect(0, 0, p.width, height);
    ctx.fillStyle = '#5d94a3';
    ctx.fillRect(0, height - 7, p.width, 7);
    // Margin notches: mechanical and repeated, the gutter of a page rather than
    // a designed surface.
    ctx.fillStyle = '#253a43';
    for (let x = 12; x < p.width - 8; x += 26) ctx.fillRect(x, 5, 4, 9);
    // The seam where the ledge meets the wall.
    ctx.fillRect(anchorRight ? p.width - 5 : 0, -3, 5, height + 6);
  }

  drawCounterFloor(ctx, p) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = '#9dbc91'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = '#283b24'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    for (let x = 70; x < p.width; x += 150) { ctx.beginPath(); ctx.arc(x, p.height / 2, 18, 0, Math.PI * 2); ctx.stroke(); }
    this.label(ctx, p.title, p.width / 2, 37, 14, 'center', '#283b24');
  }

  drawCounterWheel(ctx, p) {
    const radius = Math.min(66, p.width * .18);
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#1a2516'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#76b85d'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.fillStyle = '#283a22'; for (let x = radius; x < p.width; x += radius * 1.8) { ctx.beginPath(); ctx.arc(x, p.height / 2, radius * .52, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    this.label(ctx, p.title, p.width / 2, 40, 46, 'center', '#9de37f');
  }

  drawProgressLift(ctx, p) {
    ctx.strokeStyle = '#648652'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(36, -150); ctx.lineTo(36, 0); ctx.moveTo(p.width - 36, -150); ctx.lineTo(p.width - 36, 0); ctx.stroke();
    ctx.fillStyle = '#2f4329'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#90c972'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.fillStyle = '#82ca62'; ctx.fillRect(14, 13, p.width * .68, p.height - 26); this.label(ctx, p.title || 'PROGRESS', p.width / 2, 32, 13, 'center', '#dcebd4');
  }

  drawCounterRoller(ctx, p, state) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = '#172015'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#527245'; ctx.lineWidth = 6; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    const value = p.title || String(Math.floor((state.time * 17) % 9999999)).padStart(7, '0'); this.label(ctx, value, p.width / 2, 37, 29, 'center', '#a2e27f');
  }

  drawComboGate(ctx, p) {
    ctx.strokeStyle = '#8fcc72'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(24, -72); ctx.lineTo(24, p.height); ctx.moveTo(p.width - 24, -72); ctx.lineTo(p.width - 24, p.height); ctx.stroke();
    ctx.fillStyle = '#293d22'; ctx.fillRect(0, 0, p.width, p.height); this.label(ctx, p.title, p.width / 2, 31, 15, 'center', '#e2f2d8');
  }

  drawVnStage(ctx, p) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = '#9d72ac'; ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(p.width, 0); ctx.lineTo(p.width - 10, p.height); ctx.lineTo(12, p.height + 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3f2847'; ctx.lineWidth = 5; ctx.stroke();
  }

  drawDialogueRibbon(ctx, p) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = '#efe6ef'; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(p.width - 18, 0); ctx.lineTo(p.width, p.height / 2); ctx.lineTo(p.width - 18, p.height); ctx.lineTo(10, p.height + 2); ctx.lineTo(-12, p.height / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#815a90'; ctx.lineWidth = 4; ctx.stroke();
    this.fitLabel(ctx, p.title, p.width / 2, 32, 18, p.width - 40, 'center', '#3f2847');
  }

  drawPortraitLift(ctx, p) {
    ctx.strokeStyle = '#8c65a0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(38, -160); ctx.lineTo(38, -90); ctx.moveTo(p.width - 38, -160); ctx.lineTo(p.width - 38, -90); ctx.stroke();
    ctx.fillStyle = '#43264d'; ctx.fillRect(0, -90, p.width, 138); ctx.strokeStyle = '#ba8bca'; ctx.lineWidth = 5; ctx.strokeRect(4, -86, p.width - 8, 130);
    this.label(ctx, '★', p.width / 2, -15, 64, 'center', '#efc353');
  }

  drawChoiceDoor(ctx, p) {
    ctx.fillStyle = '#2d1c34'; ctx.fillRect(0, -78, p.width, 126); ctx.strokeStyle = '#a97cba'; ctx.lineWidth = 6; ctx.strokeRect(3, -75, p.width - 6, 123);
    this.fitLabel(ctx, p.title, p.width / 2, 2, 17, p.width - 26, 'center', '#f1e7f4'); ctx.fillStyle = '#a97cba'; ctx.beginPath(); ctx.arc(p.width - 28, -15, 7, 0, Math.PI * 2); ctx.fill();
  }

  drawSkipSpring(ctx, p) {
    ctx.strokeStyle = '#c597d2'; ctx.lineWidth = 6; for (const x of [38, p.width - 38]) { ctx.beginPath(); for (let y = 0; y <= 42; y += 7) ctx.lineTo(x + (y % 14 ? 10 : -10), p.height + y); ctx.stroke(); }
    ctx.fillStyle = '#d9b2e2'; ctx.fillRect(0, 0, p.width, p.height); this.label(ctx, 'SKIP ▶▶', p.width / 2, 34, 24, 'center', '#35203d');
    // The Visual Novel answer writes a line onto this platform. It used to be
    // dropped on the floor: this renderer hardcoded SKIP and ignored p.title, so
    // one third of every answer's payoff was set in the level and never drawn.
    // It sits above the spring because the platform is far narrower than the line.
    this.fitLabel(ctx, p.title, p.width / 2, -14, 16, p.width + 260, 'center', '#e6d3ee');
  }

  drawTrendStreet(ctx, p) {
    ctx.fillStyle = '#522039'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#b45482'; ctx.lineWidth = 6; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.setLineDash([34, 21]); ctx.strokeStyle = '#edb7d0'; ctx.beginPath(); ctx.moveTo(80, p.height / 2); ctx.lineTo(p.width - 80, p.height / 2); ctx.stroke(); ctx.setLineDash([]);
  }

  drawTrendBooth(ctx, p) {
    ctx.fillStyle = '#56203d'; ctx.fillRect(8, 8, p.width, p.height); ctx.fillStyle = '#cf6797'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#4a172f'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    // Bunting hangs under the stall. It used to stand on top as a row of spikes,
    // on a platform the player is supposed to land on.
    for (let x = 0, flag = 0; x + 44 <= p.width; x += 44, flag += 1) {
      ctx.fillStyle = flag % 2 ? '#f1b0cb' : '#8a2f57';
      ctx.beginPath(); ctx.moveTo(x, p.height); ctx.lineTo(x + 44, p.height); ctx.lineTo(x + 22, p.height + 26); ctx.closePath(); ctx.fill();
    }
    this.fitLabel(ctx, p.title, p.width / 2, 32, 17, p.width - 30, 'center', '#43162d');
  }

  drawOpinionLauncher(ctx, p) {
    ctx.fillStyle = '#351326'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#dd78a6'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    // Launch tubes point down and out, so the top reads as somewhere to stand.
    for (let x = 38; x < p.width - 20; x += 86) { ctx.fillStyle = '#ef9ebf'; ctx.fillRect(x - 11, p.height, 22, 15); ctx.fillStyle = '#4a172f'; ctx.fillRect(x - 7, p.height + 9, 14, 6); }
    this.label(ctx, p.title, p.width / 2, 31, 13, 'center', '#f8d9e6');
  }

  drawOriginalPackage(ctx, p) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = '#efcf56'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#6e5510'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.fillStyle = '#c79b25'; ctx.fillRect(p.width / 2 - 20, 0, 40, p.height); ctx.fillRect(0, p.height / 2 - 6, p.width, 12);
    this.label(ctx, 'ORIGINAL IDEA', p.width / 2, 31, 14, 'center', '#3d3109');
  }

  drawScaffoldDeck(ctx, p) {
    ctx.strokeStyle = '#a86139'; ctx.lineWidth = 8; for (const x of [45, p.width - 45]) { ctx.beginPath(); ctx.moveTo(x, -90); ctx.lineTo(x, p.height + 70); ctx.stroke(); }
    ctx.fillStyle = '#8e593f'; ctx.fillRect(0, 0, p.width, p.height); ctx.fillStyle = '#d98d5c'; for (let x = 0; x < p.width; x += 70) ctx.fillRect(x, 0, 35, 9);
  }

  drawFeatureRig(ctx, p, state, warning) {
    ctx.strokeStyle = '#a86139'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(30, -105); ctx.lineTo(30, 0); ctx.moveTo(p.width - 30, -105); ctx.lineTo(p.width - 30, 0); ctx.stroke();
    ctx.fillStyle = warning ? '#d7654f' : '#c8845f'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.width, 4); ctx.lineTo(p.width - 8, p.height); ctx.lineTo(7, p.height + 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4f2e1e'; ctx.lineWidth = 4; ctx.stroke(); this.fitLabel(ctx, p.title, 20, 31, 18, p.width - 190, 'left', '#3f2519');
    ctx.strokeStyle = '#fff0d6'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]); ctx.strokeRect(p.width - 144, 10, 126, 27); ctx.setLineDash([]);
    this.label(ctx, warning ? 'CUTTING…' : 'CUT FOR SCOPE', p.width - 81, 28, 10, 'center', '#5b2b18');
  }

  drawCraneHook(ctx, p) {
    ctx.strokeStyle = '#ad653a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.width / 2, -180); ctx.lineTo(p.width / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.width / 2, -10, 21, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#8f5a40'; ctx.fillRect(0, 0, p.width, p.height); ctx.fillStyle = '#e19b67'; for (let x = 0; x < p.width; x += 48) ctx.fillRect(x, 0, 24, 9);
  }

  drawRoadmapRoll(ctx, p) {
    ctx.fillStyle = '#d8c097'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(p.width - 14, 0); ctx.lineTo(p.width, p.height - 4); ctx.lineTo(11, p.height + 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#74492f'; ctx.lineWidth = 4; ctx.stroke();
    for (const x of [16, p.width - 16]) { ctx.fillStyle = '#8b5c3b'; ctx.beginPath(); ctx.arc(x, p.height / 2, 17, 0, Math.PI * 2); ctx.fill(); }
    this.label(ctx, 'ROADMAP → → →', p.width / 2, 31, 17, 'center', '#70472e');
  }

  drawDiscoveryConveyor(ctx, p) {
    ctx.fillStyle = '#38736e'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#82cfc8'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    for (let x = 32; x < p.width - 20; x += 68) { ctx.fillStyle = '#234d49'; ctx.beginPath(); ctx.arc(x, p.height / 2, 14, 0, Math.PI * 2); ctx.fill(); }
  }

  drawSortShelf(ctx, p, state) {
    const pinned = state.sortPins?.has?.(p.group) ?? false;
    ctx.strokeStyle = '#27605b'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, p.height); ctx.lineTo(p.width, p.height); ctx.stroke();
    for (let x = 28; x < p.width - 45; x += 118) {
      ctx.fillStyle = pinned ? '#69aaa4' : '#4a8882'; ctx.fillRect(x, -48, 92, 48); ctx.strokeStyle = '#214c48'; ctx.lineWidth = 3; ctx.strokeRect(x + 2, -46, 88, 44);
      ctx.fillStyle = '#d8eeeb'; ctx.fillRect(x + 12, -36, 30, 24); ctx.fillStyle = '#214c48'; ctx.fillRect(x + 49, -33, 31, 5); ctx.fillRect(x + 49, -21, 24, 4);
    }
    this.label(ctx, p.title, 18, 30, 12, 'left', '#d7efec');
  }

  drawPinMechanism(ctx, p, state) {
    const pinned = state.sortPins?.has?.(p.group) ?? false;
    ctx.fillStyle = pinned ? '#efc353' : '#79c7c0'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(p.width - 12, 0); ctx.lineTo(p.width, p.height); ctx.lineTo(12, p.height + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#194743'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#194743'; ctx.beginPath(); ctx.arc(p.width / 2, -24, 17, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(p.width / 2 - 4, -10, 8, 29);
    this.label(ctx, pinned ? 'PINNED' : p.title, p.width / 2, 31, 14, 'center', '#173d3a');
  }

  drawRefreshWheel(ctx, p, state) {
    ctx.fillStyle = '#4d9992'; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = '#173e3b'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.save(); ctx.translate(p.width / 2, p.height / 2); ctx.rotate(state.time * .8); ctx.strokeStyle = '#173e3b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 18, .3, Math.PI * 1.7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(15, -13); ctx.lineTo(27, -11); ctx.lineTo(20, -2); ctx.closePath(); ctx.fill(); ctx.restore();
  }


  drawCommentFloor(ctx, p) {
    this.shadow(ctx, p.width, p.height);
    ctx.fillStyle = '#c99555'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = '#563a1e'; ctx.lineWidth = 5; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    for (let x = 30; x < p.width - 20; x += 86) { ctx.fillStyle = '#8f6538'; ctx.fillRect(x, 10, 50, 4); ctx.fillRect(x, 23, 34, 3); }
    this.label(ctx, p.title, p.width / 2, 39, 14, 'center', '#2f2114');
  }

  drawReplyCard(ctx, p, state, warning) {
    this.shadow(ctx, p.width, p.height, 7);
    const deleted = p.type === 'comment-deleted';
    ctx.fillStyle = warning ? '#e2a26f' : deleted ? '#b8afa0' : '#eee3ca';
    ctx.beginPath(); ctx.roundRect(0, 0, p.width, p.height, 9); ctx.fill();
    ctx.strokeStyle = deleted ? '#5e5a52' : '#634726'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = deleted ? '#777168' : '#c58f50'; ctx.beginPath(); ctx.arc(23, 22, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = deleted ? '#777168' : '#9d7444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(44, 14); ctx.lineTo(Math.min(p.width - 24, 180), 14); ctx.stroke();
    this.fitLabel(ctx, p.title, 46, 36, 17, p.width - 70, 'left', deleted ? '#514d47' : '#382817');
    if (warning) { ctx.fillStyle = '#9b3c31'; ctx.fillRect(0, p.height - 7, p.width * Math.max(.05, p.collapseTimer / Math.max(.1, p.collapseDelay)), 7); }
  }

  drawRatioLift(ctx, p) {
    this.shadow(ctx, p.width, p.height, 8);
    ctx.fillStyle = p.ratioFlipped ? '#6fa36c' : '#a66d5c'; ctx.fillRect(0, 0, p.width, p.height);
    ctx.strokeStyle = '#2c2a20'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
    ctx.fillStyle = '#efe6d0'; ctx.fillRect(18, 9, p.width - 36, p.height - 18);
    this.label(ctx, p.title, p.width / 2, 34, 15, 'center', p.ratioFlipped ? '#31582f' : '#6b3028');
  }

  drawSummitMount(ctx, p) {
    const gold = p.type === 'rank-slot-world' || p.type === 'finish';
    this.shadow(ctx, p.width, p.height, 10); ctx.fillStyle = gold ? '#efc353' : PAPER; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(p.width - 5, 0); ctx.lineTo(p.width, p.height - 4); ctx.lineTo(7, p.height + 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = gold ? '#6d5411' : '#526067'; ctx.lineWidth = 5; ctx.stroke();
    if (p.type === 'submission-summit') { ctx.fillStyle = '#62c4d2'; ctx.fillRect(18, 9, 54, 34); this.label(ctx, 'ZIP', 45, 31, 11, 'center', '#f4efe2'); }
    this.label(ctx, p.title || 'TOP OF PAGE', p.width / 2, 36, p.type === 'rank-slot-world' ? 30 : 16, 'center', gold ? '#352a08' : INK);
  }

  drawFallback(ctx, p) {
    this.shadow(ctx, p.width, p.height); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, p.width, p.height); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(2, 2, p.width - 4, p.height - 4);
  }
}
