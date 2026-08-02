export class EffectsRenderer {
  // These were never assigned. Every expression reading them produced NaN, and a
  // canvas call with a NaN dimension silently draws nothing — so the Trending
  // Feed's scroll edge, which is the act's entire threat, rendered as its
  // rotated label and nothing else. The band and the edge line were invisible
  // for the whole act, and right-hand culling never ran either.
  constructor(width = 1280, height = 720) {
    this.width = width;
    this.height = height;
  }

  drawBackground(ctx, zone, state, width, height) {
    ctx.fillStyle = zone.bg;
    ctx.fillRect(0, 0, width, height);
    const offset = (state.cameraY * 0.08) % 140;
    ctx.strokeStyle = 'rgba(255,255,255,.035)';
    ctx.lineWidth = 1;
    for (let y = -140 + offset; y < height + 140; y += 140) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(0, 0, 38, height);
    ctx.fillRect(width - 38, 0, 38, height);
  }

  drawStar(ctx, star, time, accent) {
    const x = star.runtimeX ?? star.x; const y = star.runtimeY ?? star.y;
    const pulse = 1 + Math.sin(time * 5 + x * .01) * .09;
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * .7); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#efc353'; ctx.strokeStyle = '#5e470e'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let index = 0; index < 10; index += 1) {
      const radius = index % 2 === 0 ? 21 : 9;
      const angle = -Math.PI / 2 + index * Math.PI / 5;
      const x = Math.cos(angle) * radius; const y = Math.sin(angle) * radius;
      if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }


  drawDangerAura(ctx, radiusX, radiusY, active = true) {
    if (!active) return;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = '#ff4d4d';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ff3b3b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX + 7, radiusY + 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawPlayerSpeechBubble(ctx, player, text) {
    if (!text) return;
    const sx = player.x + player.width / 2;
    const sy = player.y - 28;
    ctx.save();
    ctx.font = '1000 16px ui-monospace, monospace';
    const width = Math.max(156, ctx.measureText(text).width + 30);
    const height = 44;
    const x = sx - width / 2;
    const y = sy - height;
    ctx.fillStyle = '#f4eddd';
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 10, y + height - 1);
    ctx.lineTo(sx + 1, y + height + 14);
    ctx.lineTo(sx + 10, y + height - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#172126';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, y + height / 2 + 1);
    ctx.restore();
  }

  drawHazard(ctx, hazard) {
    const x = hazard.runtimeX ?? hazard.x; const y = hazard.runtimeY ?? hazard.y;
    ctx.save(); ctx.translate(x, y);
    const dangerActive = hazard.collisionEnabled !== false && !hazard.warning;
    const dangerSize = hazard.type === 'roadmap-sweep' ? [182, 36]
      : hazard.type === 'upload-progress' || hazard.type === 'affection-meter' ? [104, 28]
        : hazard.type === 'cursor' ? [54, 58]
          : hazard.type === 'hot-take' ? [62, 42]
            : hazard.type === 'deadline' ? [62, 42]
              : [Math.max(28, Number(hazard.radius) || 30), Math.max(28, Number(hazard.radius) || 30)];
    this.drawDangerAura(ctx, dangerSize[0], dangerSize[1], dangerActive);
    if (hazard.type === 'cursor') {
      ctx.rotate(-.35); ctx.fillStyle = '#f0eade'; ctx.strokeStyle = '#263238'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(33, 34); ctx.lineTo(10, 24); ctx.lineTo(-2, 48); ctx.lineTo(-18, 41); ctx.lineTo(-6, 19); ctx.lineTo(-34, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hazard.type === 'hot-take') {
      ctx.rotate(Math.sin(x * .01) * .08);
      ctx.fillStyle = '#f0dfc0'; ctx.strokeStyle = '#5a321e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-48, -23, 96, 46, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, 22); ctx.lineTo(-7, 38); ctx.lineTo(3, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b94d43'; ctx.font = '1000 12px ui-monospace'; ctx.textAlign = 'center'; ctx.fillText('HOT TAKE', 0, 4);
      ctx.strokeStyle = '#f3a05e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-72, 0); ctx.lineTo(-54, 0); ctx.moveTo(54, 0); ctx.lineTo(72, 0); ctx.stroke();
    } else if (hazard.type === 'roadmap-sweep') {
      ctx.rotate(-.08); ctx.fillStyle = '#d9c095'; ctx.fillRect(-170, -24, 340, 48); ctx.strokeStyle = '#6f452d'; ctx.lineWidth = 4; ctx.strokeRect(-168, -22, 336, 44);
      ctx.fillStyle = '#6f452d'; ctx.font = '1000 14px ui-monospace'; ctx.textAlign = 'center'; ctx.fillText('ROADMAP UPDATE', 0, 5);
    } else if (hazard.type === 'upload-progress') {
      ctx.fillStyle = '#58aede'; ctx.fillRect(-90,-10,180,20); ctx.strokeStyle='#dceef8'; ctx.lineWidth=3; ctx.strokeRect(-90,-10,180,20); ctx.fillStyle='#f3c85b'; ctx.fillRect(-86,-6,110,12);
    } else if (hazard.type === 'decimal-point') {
      ctx.fillStyle='#9de37f'; ctx.strokeStyle='#283b24'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,8,0,Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (hazard.type === 'affection-meter') {
      ctx.fillStyle='#b98be6'; ctx.fillRect(-72,-12,144,24); ctx.strokeStyle='#f1e7f4'; ctx.lineWidth=3; ctx.strokeRect(-72,-12,144,24); ctx.fillStyle='#efc353'; ctx.fillRect(-68,-8,84,16); ctx.fillStyle='#3f2847'; ctx.font='900 12px ui-monospace'; ctx.textAlign='center'; ctx.fillText('♥ 63%',0,5);
    } else if (hazard.type === 'deadline') {
      if (hazard.warning) {
        ctx.save();
        ctx.globalAlpha = .5 + Math.sin((hazard.deadlineCycle ?? 0) * 8) * .18;
        ctx.strokeStyle = '#efc353'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
        ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(0, 300); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(239,195,83,.2)'; ctx.beginPath(); ctx.ellipse(0, 300, 54, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle='#efe6d0'; ctx.strokeStyle=hazard.warning ? '#a98227' : '#6f452d'; ctx.lineWidth=4; ctx.fillRect(-48,-26,96,52); ctx.strokeRect(-48,-26,96,52); ctx.fillStyle='#6f452d'; ctx.font='1000 12px ui-monospace'; ctx.textAlign='center'; ctx.fillText(hazard.warning ? 'DUE SOON' : 'DEADLINE',0,5);
    } else {
      ctx.fillStyle = '#df6f9c'; ctx.strokeStyle = '#4a172b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a172b'; ctx.font = '1000 17px ui-monospace'; ctx.textAlign = 'center'; ctx.fillText('!', 0, 6);
      ctx.strokeStyle = '#f3adc6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-58, 0); ctx.moveTo(30, 0); ctx.lineTo(58, 0); ctx.stroke();
    }
    ctx.restore();
  }


  // A rival submission patrolling the descent: a competing entry card, drawn as
  // a ZIP tile with its own title and a smug full set of ratings.
  drawContestant(ctx, rival, time, accent) {
    const x = rival.runtimeX ?? rival.x;
    const y = rival.runtimeY ?? rival.y;
    const bob = Math.sin(time * 2.2 + rival.phase) * 4;
    const halfWidth = rival.width / 2;
    const halfHeight = rival.height / 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(time * 1.4 + rival.phase) * 0.05);
    this.drawDangerAura(ctx, halfWidth + 8, halfHeight + 8, true);

    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.fillRect(-halfWidth + 5, -halfHeight + 6, rival.width, rival.height);
    ctx.fillStyle = '#241a20';
    ctx.fillRect(-halfWidth, -halfHeight, rival.width, rival.height);
    ctx.strokeStyle = accent ?? '#c96f8b';
    ctx.lineWidth = 3;
    ctx.strokeRect(-halfWidth, -halfHeight, rival.width, rival.height);

    // Five filled rating slots: the joke is that they are doing fine.
    ctx.fillStyle = '#f3c85b';
    for (let slot = 0; slot < 5; slot += 1) {
      ctx.fillRect(-halfWidth + 8 + slot * 14, halfHeight - 16, 9, 9);
    }

    // Name tag sized to the text, matching the Trending Feed's rivals.
    //
    // This was `slice(0, 18)`, which cut four of the eight descent rivals
    // mid-word: ROGUELIKE (UNFINIS, SAME BUT WITH FISH, GENUINE VISUAL NOV,
    // DISCOURSE SIMULATO. The name is the joke in every case. The Act 3 version
    // of this defect was fixed on its own, which left the two acts inconsistent.
    const title = String(rival.title ?? '');
    ctx.font = '800 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const tagWidth = ctx.measureText(title).width + 14;
    const tagY = -halfHeight - 22;
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.fillRect(-tagWidth / 2 + 3, tagY + 3, tagWidth, 18);
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(-tagWidth / 2, tagY, tagWidth, 18);
    ctx.strokeStyle = '#241a20';
    ctx.lineWidth = 2;
    ctx.strokeRect(-tagWidth / 2, tagY, tagWidth, 18);
    ctx.fillStyle = '#2a2028';
    ctx.fillText(title, 0, tagY + 13);
    ctx.restore();
  }

  drawRecount(ctx, state) {
    const y = state.recount?.y ?? -9999;
    ctx.fillStyle = 'rgba(47,19,30,.94)';
    ctx.fillRect(0, y - 1000, 1280, 982);
    ctx.fillStyle = '#ead7df';
    ctx.fillRect(0, y - 18, 1280, 62);
    ctx.strokeStyle = '#9a4e65';
    ctx.lineWidth = 6;
    ctx.setLineDash([24, 12]);
    ctx.beginPath(); ctx.moveTo(0, y + 44); ctx.lineTo(1280, y + 44); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4a172b';
    ctx.font = '1000 15px ui-monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RATINGS RECALCULATING...', 350, y + 35);
    ctx.font = '900 11px ui-monospace';
    ctx.fillText('PLACEMENT MAY CHANGE WITHOUT NOTICE', 900, y + 35);
  }

  drawFlood(ctx, state) {
    const y = state.flood.y;
    ctx.fillStyle = '#221117'; ctx.fillRect(0, y + 18, 1280, 1000);
    const items = [
      [10, -12, 240, 75, '#c66270', -.06, 'FINAL_final_USE.zip'],
      [220, 14, 300, 82, '#bd7658', .045, 'SUBMITTED JUST NOW'],
      [500, -6, 230, 70, '#aa6384', -.035, 'small_scope_actual'],
      [715, 18, 330, 80, '#ce7a5b', .05, 'thumbnail_v12.png'],
      [1020, -7, 270, 74, '#b45f7b', -.05, 'build_working_2'],
    ];
    for (let row = 0; row < 9; row += 1) {
      for (let index = 0; index < items.length; index += 1) {
        const [x, oy, w, h, color, rotation, label] = items[index];
        ctx.save(); ctx.translate(x + (row % 2 ? -105 : 0), y + row * 68 + oy); ctx.rotate(rotation * (row % 2 ? -1 : 1));
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(7, 8, w, h);
        ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#4b222a'; ctx.lineWidth = 3; ctx.strokeRect(1, 1, w - 2, h - 2);
        ctx.fillStyle = '#2d151b'; ctx.font = '900 11px ui-monospace'; ctx.fillText(label, 14, 31);
        ctx.fillRect(14, 45, Math.min(w - 28, 105 + ((index + row) % 3) * 38), 6);
        ctx.restore();
      }
    }
    ctx.strokeStyle = '#e47a89'; ctx.lineWidth = 6; ctx.setLineDash([22, 14]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); ctx.setLineDash([]);
  }

  drawRankEdge(ctx, height, direction = 'UP') {
    ctx.fillStyle = 'rgba(0,0,0,.27)'; ctx.fillRect(0, 0, 38, height);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    for (let y = 38; y < height; y += 58) { ctx.beginPath(); ctx.moveTo(23, y); ctx.lineTo(37, y); ctx.stroke(); }
    ctx.fillStyle = '#f0eadc'; ctx.font = '900 10px ui-monospace'; ctx.textAlign = 'center'; ctx.fillText(direction, 19, 22);
  }

  drawTexture(ctx, zone, width, height) {
    ctx.save(); ctx.globalAlpha = .035; ctx.fillStyle = zone.accent;
    for (let y = 10; y < height; y += 22) for (let x = 10 + (Math.floor(y / 22) % 2) * 11; x < width; x += 22) ctx.fillRect(x, y, 1, 1);
    ctx.restore();
  }

  // A five-pointed star, used both for carried ratings and knocked-off ones.
  starPath(ctx, radius) {
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const reach = point % 2 === 0 ? radius : radius * 0.46;
      const angle = (Math.PI / 5) * point - Math.PI / 2;
      const px = Math.cos(angle) * reach;
      const py = Math.sin(angle) * reach;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // Ratings carried above the player's head. Health was only legible from the
  // HUD stickers before, which is a long way from where the player is looking.
  drawRatingPips(ctx, player, ratings, time) {
    const total = Math.max(0, Number(ratings) || 0);
    if (!total) return;
    const centreX = player.x + player.width / 2;
    const topY = player.y - 18;
    ctx.save();
    for (let index = 0; index < total; index += 1) {
      const offset = (index - (total - 1) / 2) * 21;
      const bob = Math.sin(time * 3 + index * 0.8) * 2.5;
      ctx.save();
      ctx.translate(centreX + offset, topY + bob);
      ctx.rotate(Math.sin(time * 1.6 + index) * 0.12);
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      this.starPath(ctx, 9);
      ctx.fill();
      ctx.translate(-1.5, -1.5);
      ctx.fillStyle = '#f3c85b';
      this.starPath(ctx, 9);
      ctx.fill();
      ctx.strokeStyle = '#2a2118';
      ctx.lineWidth = 2;
      this.starPath(ctx, 9);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Ratings knocked loose by a hit, tumbling away off the bottom of the screen.
  drawLostStars(ctx, stars) {
    if (!stars?.length) return;
    ctx.save();
    for (const star of stars) {
      const fade = Math.max(0, Math.min(1, star.life / star.maxLife));
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(star.x, star.y);
      ctx.rotate(star.spin);
      ctx.fillStyle = '#f3c85b';
      this.starPath(ctx, 10);
      ctx.fill();
      ctx.strokeStyle = '#2a2118';
      ctx.lineWidth = 2;
      this.starPath(ctx, 10);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // The swing itself. Combat was invisible: rivals reacted, but nothing showed
  // the player that they had actually attacked.
  drawAttackArc(ctx, player, progress) {
    const centreX = player.x + player.width / 2;
    const centreY = player.y + player.height / 2;
    const reach = player.width * 0.95;
    const sweep = Math.PI * 0.85;
    const facing = player.facing < 0 ? -1 : 1;
    const start = -sweep / 2 + progress * sweep;
    ctx.save();
    ctx.translate(centreX, centreY);
    ctx.scale(facing, 1);
    ctx.globalAlpha = 0.28 + (1 - progress) * 0.5;
    ctx.strokeStyle = '#f3f0e4';
    ctx.lineWidth = 9 * (1 - progress * 0.55);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, reach, start - 0.5, start + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#f3c85b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, reach, start - 0.32, start + 0.32);
    ctx.stroke();
    ctx.restore();
  }

  // ---- Trending Feed ---------------------------------------------------------

  // The feed is drawn in its own pass because almost nothing about it matches
  // the vertical world: horizontal camera, its own geometry, rivals that shoot.
  // The page behind the page.
  //
  // Act 3 was a dark field with a few boxes in it. The fiction is an endless
  // scrolling feed, so the background is now that feed: columns of posts the
  // player is running past, at two parallax depths, plus a sidebar rail. None of
  // it is standable and none of it carries the solid-surface treatment, so the
  // added density cannot be mistaken for level geometry.
  drawFeedBackdrop(ctx, state) {
    const cameraX = Number(state.cameraX) || 0;
    // Deliberately lifted well clear of the near-black field. A first pass used
    // values a few points off the background and was invisible in play, which is
    // the same as not having drawn it.
    const layers = [
      { rate: 0.24, spacing: 300, top: 54, height: 156, fill: '#232c34', line: '#313d47', alpha: 0.9 },
      { rate: 0.48, spacing: 244, top: 244, height: 124, fill: '#2c3740', line: '#3d4a56', alpha: 0.82 },
    ];
    ctx.save();
    for (const layer of layers) {
      const offset = cameraX * (1 - layer.rate);
      const first = Math.floor((cameraX - offset - 300) / layer.spacing) * layer.spacing;
      ctx.globalAlpha = layer.alpha;
      for (let x = first; x < cameraX - offset + this.width + 300; x += layer.spacing) {
        const px = x + offset;
        ctx.fillStyle = layer.fill;
        ctx.fillRect(px, layer.top, layer.spacing - 46, layer.height);
        ctx.fillStyle = layer.line;
        // Thumbnail block plus two text rows: a post, seen from a distance.
        ctx.fillRect(px + 14, layer.top + 14, 54, layer.height - 28);
        ctx.fillRect(px + 80, layer.top + 20, layer.spacing - 150, 9);
        ctx.fillRect(px + 80, layer.top + 40, layer.spacing - 190, 7);
        ctx.fillRect(px + 80, layer.top + 56, layer.spacing - 230, 7);
      }
    }
    // Sidebar rail, fixed to the world so it scrolls with everything else.
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#1e262d';
    ctx.fillRect(cameraX + this.width - 96, 0, 96, this.height);
    ctx.fillStyle = '#2b353e';
    for (let y = 40; y < this.height - 40; y += 74) ctx.fillRect(cameraX + this.width - 82, y, 68, 52);
    ctx.restore();
  }

  // The thrown ZIP tab. Shared by the feed and the boss fight, which both use
  // the disc as their ranged verb — the boss fight left it undrawn, so a thrown
  // disc simply vanished and ranged looked broken.
  drawBoomerang(ctx, disc) {
    if (!disc) return;
    ctx.save();
    ctx.translate(disc.x, disc.y);
    ctx.rotate(disc.spin);
    ctx.fillStyle = '#63c4d5'; ctx.strokeStyle = '#16323a'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -8); ctx.lineTo(18, -14); ctx.lineTo(14, 10); ctx.lineTo(-14, 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#16323a';
    for (let index = 0; index < 3; index += 1) ctx.fillRect(-8 + index * 8, -3, 5, 5);
    ctx.restore();
  }

  drawFeed(ctx, state) {
    const feed = state.feed;
    if (!feed) return;
    const cameraX = Number(state.cameraX) || 0;
    const left = cameraX - 200;
    const right = cameraX + this.width + 200;

    // The scroll edge, closing from behind.
    const edge = Number(state.feedEdgeX) || 0;
    if (edge > left - 400) {
      const gradient = ctx.createLinearGradient(edge - 320, 0, edge, 0);
      gradient.addColorStop(0, 'rgba(12,10,16,0)');
      gradient.addColorStop(1, 'rgba(120,26,52,.82)');
      ctx.fillStyle = gradient;
      ctx.fillRect(edge - 320, -200, 320, this.height + 400);
      ctx.fillStyle = '#c2415f';
      ctx.fillRect(edge - 5, -200, 5, this.height + 400);
      ctx.save();
      ctx.fillStyle = '#f3e7d8';
      ctx.font = '900 15px ui-monospace';
      ctx.translate(edge - 14, 190);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('SCROLLED PAST', 0, 0);
      ctx.restore();
    }

    // Feed platforms are drawn by GameRenderer through the shared material
    // renderer, so Act 3 wears the same paper and the same standable-surface
    // grammar as the climb. They used to be plain rectangles drawn here, which
    // is why the act looked like UI boxes rather than part of the world.

    for (const rival of feed.rivals) {
      if (rival.defeated) continue;
      const x = rival.runtimeX;
      if (x + rival.width < left || x > right) continue;
      const y = rival.runtimeY;
      ctx.save();
      ctx.save();
      ctx.translate(x + rival.width / 2, y + rival.height / 2);
      this.drawDangerAura(ctx, rival.width / 2 + 8, rival.height / 2 + 8, true);
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,.34)';
      ctx.fillRect(x + 5, y + 6, rival.width, rival.height);
      ctx.fillStyle = '#241a20';
      ctx.fillRect(x, y, rival.width, rival.height);
      ctx.strokeStyle = '#d56b9d';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, rival.width, rival.height);
      // Five smug rating pips.
      ctx.fillStyle = '#f3c85b';
      for (let pip = 0; pip < 5; pip += 1) ctx.fillRect(x + 8 + pip * 12, y + rival.height - 16, 8, 8);
      // The name goes on a tag sized to the text, under the submission.
      //
      // It used to be `title.slice(0, 13)` printed inside a 74px box, so
      // GAME OF THE YEAR (SELF-AWARDED) rendered as "GAME OF THE Y". The joke is
      // the full name, and hard truncation destroyed every one of them.
      const title = String(rival.title);
      ctx.font = '800 11px ui-monospace';
      const tagWidth = ctx.measureText(title).width + 14;
      const tagX = x + rival.width / 2 - tagWidth / 2;
      const tagY = y + rival.height + 4;
      ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.fillRect(tagX + 3, tagY + 3, tagWidth, 18);
      ctx.fillStyle = '#efe6d4'; ctx.fillRect(tagX, tagY, tagWidth, 18);
      ctx.strokeStyle = '#241a20'; ctx.lineWidth = 2; ctx.strokeRect(tagX, tagY, tagWidth, 18);
      ctx.fillStyle = '#2a2028';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + rival.width / 2, tagY + 13);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    // The power-up star, and the disc once it is in the air.
    const powerup = feed.powerup;
    if (powerup && !powerup.collected) {
      const bob = Math.sin((state.feedTime ?? 0) * 3) * 7;
      ctx.save();
      ctx.translate(powerup.x + powerup.width / 2, powerup.y + powerup.height / 2 + bob);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#efc353';
      ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin((state.feedTime ?? 0) * 4) * 4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.rotate((state.feedTime ?? 0) * 1.1);
      ctx.fillStyle = '#efc353'; ctx.strokeStyle = '#5e470e'; ctx.lineWidth = 4;
      ctx.beginPath();
      for (let index = 0; index < 10; index += 1) {
        const radius = index % 2 === 0 ? 24 : 10;
        const angle = -Math.PI / 2 + index * Math.PI / 5;
        const px = Math.cos(angle) * radius; const py = Math.sin(angle) * radius;
        if (index === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    this.drawBoomerang(ctx, state.boomerang);

    for (const shot of feed.projectiles) {
      if (shot.x < left || shot.x > right) continue;
      ctx.save();
      ctx.translate(shot.x, shot.y);
      this.drawDangerAura(ctx, 15, 15, true);
      ctx.fillStyle = '#f0a6c0';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2a1620';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

}
