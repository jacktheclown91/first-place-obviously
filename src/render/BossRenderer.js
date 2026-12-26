import { ratingLabel, SHIELD_DISC_HITS } from '../game/BossArena.js';
import { axeBubbleAt } from '../game/AxeBlameScene.js';
import { drawFace } from './RivalPortraits.js';
import { drawDangerBurst } from './DangerBurst.js';

// Act 4's stage. Drawn as a physical awards podium rather than a fight arena,
// because the thing attacking you is a rival submission card that reviewed well.
//
// The health bar is deliberately not a health bar. It is the boss's average
// rating counting down from a smug 4.9, which is the only number this game has
// ever cared about, and the number the player has spent three acts chasing.
export class BossRenderer {
  drawDangerAura(ctx, x, y, radiusX, radiusY) {
    ctx.save();
    ctx.translate(x, y);
    drawDangerBurst(ctx, radiusX, radiusY);
    ctx.restore();
  }

  drawArena(ctx, state, width, height) {
    const arena = state.arena;
    if (!arena) return;
    const time = state.bossTime ?? 0;

    // Backdrop: a wall of anonymous approving cards, dimmed well back.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#4a3a12';
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        const x = 60 + column * 172 + (row % 2) * 40;
        const y = 70 + row * 128;
        ctx.fillRect(x, y, 128, 88);
        ctx.fillStyle = '#6d5518';
        for (let pip = 0; pip < 5; pip += 1) ctx.fillRect(x + 12 + pip * 20, y + 68, 13, 7);
        ctx.fillStyle = '#4a3a12';
      }
    }
    ctx.restore();

    this.drawProps(ctx, arena);

    for (const platform of arena.platforms) {
      if (platform.active === false) continue;
      const x = platform.runtimeX ?? platform.x;
      const y = platform.runtimeY ?? platform.y;
      const h = platform.height ?? 34;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(x + 5, y + 6, platform.width, h);
      ctx.fillStyle = '#e6dcc6';
      ctx.fillRect(x, y, platform.width, h);
      ctx.fillStyle = '#131b1f';
      ctx.fillRect(x, y + h - 6, platform.width, 6);
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.fillRect(x, y, platform.width, 3);
    }

    const boss = arena.boss;
    if (boss && !boss.defeated) {
      this.drawDangerAura(
        ctx,
        (boss.runtimeX ?? boss.x) + boss.width / 2,
        (boss.runtimeY ?? boss.y) + boss.height / 2,
        boss.width / 2 + 12,
        boss.height / 2 + 12,
      );
      this.drawBoss(ctx, boss, time);
    }

    ctx.fillStyle = '#f0d27a';
    for (const shot of arena.projectiles) {
      this.drawDangerAura(ctx, shot.x, shot.y, shot.radius + 8, shot.radius + 8);
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8d6a12';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    this.drawShockwaves(ctx, arena);
    this.drawAxes(ctx, arena);
  }

  // The wreckage of the update the player threw away, left where it landed.
  // Drawn behind the route so the arena reads as the same place the cold open
  // ended in, rather than an unrelated room with a fight in it.
  drawProps(ctx, arena) {
    const props = arena.props;
    if (!props) return;
    ctx.save();

    // The dead crafting panel: the same flat system chrome, powered down.
    const panel = props.deadPanel;
    if (panel) {
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = '#232a30';
      ctx.fillRect(panel.x, panel.y, 250, 150);
      ctx.strokeStyle = '#3b454e';
      ctx.lineWidth = 3;
      ctx.strokeRect(panel.x, panel.y, 250, 150);
      ctx.fillStyle = '#2c343b';
      ctx.fillRect(panel.x, panel.y, 250, 26);
      ctx.fillStyle = '#4a555e';
      ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('CRAFTING', panel.x + 10, panel.y + 18);
      // A crack across it, so it reads as discarded rather than merely dimmed.
      ctx.strokeStyle = '#151a1e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(panel.x + 24, panel.y + 40);
      ctx.lineTo(panel.x + 118, panel.y + 96);
      ctx.lineTo(panel.x + 96, panel.y + 140);
      ctx.stroke();
    }

    // Torn recipe pages across the floor.
    ctx.globalAlpha = 0.5;
    for (const page of props.pages ?? []) {
      ctx.save();
      ctx.translate(page.x, page.y);
      ctx.rotate(page.rot);
      ctx.fillStyle = '#d9d2c0';
      ctx.beginPath();
      ctx.moveTo(-30, -20); ctx.lineTo(26, -22); ctx.lineTo(31, 16); ctx.lineTo(-24, 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8f8877';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#a49c88';
      for (let line = 0; line < 3; line += 1) ctx.fillRect(-20, -12 + line * 9, 38 - line * 8, 3);
      ctx.restore();
    }

    // The backpack itself, landed on its side.
    const pack = props.backpack;
    if (pack) {
      ctx.globalAlpha = 0.72;
      ctx.save();
      ctx.translate(pack.x, pack.y);
      ctx.rotate(0.42);
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(-34, -28, 70, 62);
      ctx.strokeStyle = '#2c1c0e';
      ctx.lineWidth = 4;
      ctx.strokeRect(-34, -28, 70, 62);
      ctx.fillStyle = '#6d4c2b';
      ctx.fillRect(-34, -28, 70, 22);
      ctx.fillStyle = '#b99a63';
      ctx.fillRect(-18, -8, 12, 10);
      ctx.fillRect(6, -8, 12, 10);
      ctx.restore();
    }
    ctx.restore();
  }

  // The axe from the recipe the player never crafted, thrown back at them.
  drawAxes(ctx, arena) {
    for (const axe of arena.axes ?? []) {
      this.drawDangerAura(ctx, axe.x, axe.y, 38, 38);
      ctx.save();
      ctx.translate(axe.x, axe.y);
      ctx.rotate(axe.spin);
      ctx.strokeStyle = '#a9793f';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, 18); ctx.lineTo(10, -12); ctx.stroke();
      ctx.fillStyle = '#c2ccd2';
      ctx.beginPath();
      ctx.moveTo(4, -20); ctx.lineTo(30, -26); ctx.lineTo(32, -2); ctx.lineTo(8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6f7a83';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  // The slam telegraph and its shockwave along the floor.
  drawShockwaves(ctx, arena) {
    for (const wave of arena.shockwaves ?? []) {
      const g = arena.floorY;
      if (wave.delay > 0) {
        // Telegraph: a widening warning band before the hit lands.
        const t = 1 - Math.max(0, wave.delay) / 0.55;
        ctx.save();
        ctx.globalAlpha = 0.22 + t * 0.3;
        ctx.fillStyle = '#d9694f';
        ctx.fillRect(wave.x - 340 * t, g - 8, 680 * t, 10);
        ctx.restore();
        continue;
      }
      const age = Math.max(0, 1 - wave.life);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.7 - age);
      // Red underneath, gold on top: the outline is what says it hurts.
      for (const [color, lineWidth] of [['#ff4d4d', 15], ['#f0d27a', 7]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        for (const direction of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(wave.x, g - 4);
          ctx.lineTo(wave.x + direction * age * 620, g - 46);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  drawTaunt(ctx, boss, width = 1280, height = 720) {
    if (!boss?.taunt || boss.defeated) return;
    const sx = (boss.runtimeX ?? boss.x) + boss.width / 2;
    const sy = (boss.runtimeY ?? boss.y) - 4;
    this.drawBubbleAt(ctx, boss.taunt, sx, sy, { width, height, theme: 'boss' });
  }

  /**
   * Character dialogue is a protected screen-space layer. It is drawn after
   * shake, world texture and letterbox treatment so a required line cannot be
   * hidden by the arena's presentation passes.
   */
  drawDialogueOverlay(ctx, state, width = 1280, height = 720) {
    const boss = state.arena?.boss;
    if (boss?.taunt && !state.bossIntro) this.drawTaunt(ctx, boss, width, height);
    this.drawAxeBubble(ctx, state, width, height);
    if (state.vnReunion) {
      const bubbles = state.vnReunion.bubbles;
      if (bubbles?.companion) this.drawBubbleAt(ctx, bubbles.companion, 830, 372, { width, height });
      if (bubbles?.zip) {
        this.drawBubbleAt(ctx, bubbles.zip, state.player.x + 33, state.player.y - 34, { width, height });
      }
    }
  }

  drawBoss(ctx, boss, time) {
    const x = boss.runtimeX;
    const y = boss.runtimeY;
    const w = boss.width;
    const h = boss.height;

    ctx.save();
    if (boss.stunTimer > 0) {
      ctx.translate(Math.sin(time * 45) * 7, 0);
      ctx.globalAlpha = 0.85;
    }

    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(x + 9, y + 11, w, h);
    ctx.fillStyle = '#1d2b33';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#f3c85b';
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

    // Cover art block and five smug stars.
    this.drawBossFace(ctx, boss, x + 18, y + 18, time);
    ctx.fillStyle = '#f3c85b';
    for (let pip = 0; pip < 5; pip += 1) {
      ctx.beginPath();
      const sx = x + 150 + pip * 34;
      const sy = y + 42;
      for (let point = 0; point < 10; point += 1) {
        const radius = point % 2 ? 6 : 14;
        const angle = (Math.PI / 5) * point - Math.PI / 2;
        ctx.lineTo(sx + Math.cos(angle) * radius, sy + Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f4ecd8';
    ctx.font = '1000 21px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(boss.name, x + 18, y + 124);
    ctx.fillStyle = '#9fb6c2';
    ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(boss.tagline, x + 18, y + 148);
    ctx.fillText(boss.ratings, x + 18, y + 172);

    if (boss.shielded) this.drawShield(ctx, boss, time);
    ctx.restore();
  }

  // The cover art is its face. It starts the fight smug, closes its eyes while
  // the critics agree with it, and stops enjoying itself in the last phase.
  drawBossFace(ctx, boss, x, y, time) {
    const width = 108;
    const height = 78;
    const desperate = boss.phaseIndex >= 2;
    ctx.save();
    ctx.fillStyle = desperate ? '#a3473a' : boss.shielded ? '#b8902f' : '#4f8fb8';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#241a20';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    ctx.translate(x + width / 2, y + height / 2 + (desperate ? Math.sin(time * 26) * 1.5 : Math.sin(time * 2) * 2));
    const face = boss.stunTimer > 0
      ? { eyes: 'dizzy', mouth: 'wobble' }
      : desperate
        ? { mouth: 'shout', brow: 0.7, look: Math.sin(time * 3) }
        : boss.shielded
          ? { eyes: 'closed', mouth: 'smirk' }
          : { mouth: boss.attackTimer < 0.45 ? 'grin' : 'smirk', brow: boss.attackTimer < 0.45 ? 0.4 : 0, look: Math.sin(time * 0.9) };
    drawFace(ctx, 44, face);
    if (desperate) {
      ctx.fillStyle = '#9fd3e6';
      ctx.strokeStyle = '#241a20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, -26); ctx.lineTo(46, -12); ctx.lineTo(34, -12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // CRITICAL ACCLAIM: a five-star barrier that ordinary attacks bounce off.
  drawShield(ctx, boss, time) {
    const cx = boss.runtimeX + boss.width / 2;
    const cy = boss.runtimeY + boss.height / 2;
    const radius = Math.max(boss.width, boss.height) * 0.78 + Math.sin(time * 3) * 6;
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#f3c85b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#f3c85b';
    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2 + time * 0.7;
      const sx = cx + Math.cos(angle) * radius;
      const sy = cy + Math.sin(angle) * radius;
      ctx.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const r = point % 2 ? 7 : 17;
        const a = (Math.PI / 5) * point - Math.PI / 2;
        ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // The rating bar, the burst meter, and the burst flash. Drawn in screen space.
  /**
   * The ZIP's bubble during the axe callback. Drawn in the arena's screen space,
   * over the fight, because the fight is paused underneath it.
   */
  drawAxeBubble(ctx, state, width = 1280, height = 720) {
    const scene = state.axeBlame;
    if (!scene) return;
    const text = axeBubbleAt(scene);
    if (!text) return;
    const player = state.player;
    this.drawBubbleAt(ctx, text, player.x + player.width / 2, player.y - 30, { width, height });
  }

  /**
   * A speech bubble with its tail at (sx, sy).
   *
   * Extracted from the axe callback so the reunion draws the same bubble rather
   * than a second one that looks nearly the same. The ZIP has spoken in exactly
   * one visual language all act — at the door, mid-fight, and now here — and two
   * bubble styles would quietly undo that.
   */
  drawBubbleAt(ctx, text, sx, sy, { width = 1280, height = 720, theme = 'zip' } = {}) {
    ctx.save();
    ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
    const w = Math.min(width - 32, Math.max(90, ctx.measureText(text).width + 30));
    const h = 42;
    const x = Math.max(16, Math.min(width - w - 16, sx - w / 2));
    const y = Math.max(18, Math.min(height - h - 22, sy - h));
    const centre = x + w / 2;
    const tail = Math.max(x + 14, Math.min(x + w - 14, sx));
    const fill = theme === 'boss' ? '#172126' : '#f1eadb';
    const stroke = theme === 'boss' ? '#f3c85b' : '#172126';
    const ink = theme === 'boss' ? '#f3c85b' : '#172126';
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tail - 9, y + h - 1);
    ctx.lineTo(tail + 2, Math.min(height - 4, y + h + 13));
    ctx.lineTo(tail + 9, y + h - 1);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, centre, y + h / 2 + 1);
    ctx.restore();
  }

  drawHud(ctx, state, width) {
    const arena = state.arena;
    const boss = arena?.boss;
    if (!boss) return;

    if (state.burstFlash > 0) {
      // A full-screen flash at 0.75 that can fire several times in one fight is
      // a photosensitivity hazard, not a preference. Reduced motion keeps the
      // feedback — the player still sees the hit land — at an intensity that
      // cannot strobe. Screen shake was already honouring this setting; the
      // flash was the half of the pair that never did.
      const ceiling = state.settings?.reducedMotion === true ? 0.14 : 0.75;
      ctx.save();
      ctx.globalAlpha = Math.min(ceiling, state.burstFlash * 1.5);
      ctx.fillStyle = '#fff4cf';
      ctx.fillRect(0, 0, width, 720);
      ctx.restore();
    }

    const barWidth = 620;
    const barX = (width - barWidth) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(12,16,20,.82)';
    ctx.fillRect(barX - 14, 44, barWidth + 28, 66);
    ctx.fillStyle = '#9fb6c2';
    ctx.font = '1000 14px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('AVERAGE RATING', barX, 66);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f3c85b';
    ctx.font = '1000 26px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(ratingLabel(boss.rating), barX + barWidth, 70);

    const fill = Math.max(0, Math.min(1, boss.rating / boss.maxRating));
    ctx.fillStyle = '#2b3941';
    ctx.fillRect(barX, 80, barWidth, 18);
    ctx.fillStyle = boss.shielded ? '#f3c85b' : '#d9694f';
    ctx.fillRect(barX, 80, barWidth * fill, 18);
    const phaseLabel = ['OVERWHELMINGLY POSITIVE', 'CRITICAL ACCLAIM', 'DESPERATE'][boss.phaseIndex] ?? '';
    if (phaseLabel) {
      ctx.fillStyle = boss.shielded ? '#f3c85b' : '#9fb6c2';
      ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(phaseLabel, width / 2, 128);
    }

    // Shield-break meter, directly under the rating bar.
    //
    // Only shown while the boss is shielded, because it tracks the one thing that
    // removes the shield: disc hits. There is no free special any more — the Star
    // Burst is the scripted finisher and arms itself when the rating bottoms out —
    // so a permanent meter promising a fireable ability would be a lie. When the
    // acclaim is up, this tells the player exactly what to do about it.
    if (boss.shielded) {
      const hits = Math.max(0, Math.min(SHIELD_DISC_HITS, boss.shieldHits ?? 0));
      const meterWidth = 320;
      const meterX = (width - meterWidth) / 2;
      const meterY = 146;
      ctx.fillStyle = 'rgba(12,16,20,.82)';
      ctx.fillRect(meterX - 12, meterY - 14, meterWidth + 24, 46);
      ctx.fillStyle = '#2b3941';
      ctx.fillRect(meterX, meterY, meterWidth, 14);
      ctx.fillStyle = '#f3c85b';
      ctx.fillRect(meterX, meterY, meterWidth * (hits / SHIELD_DISC_HITS), 14);
      ctx.fillStyle = '#f3c85b';
      ctx.font = '1000 14px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`WEAR DOWN THE ACCLAIM — HIT IT WITH THE DISC (${hits}/${SHIELD_DISC_HITS})`, width / 2, meterY + 28);
    }
    ctx.restore();
  }
}
