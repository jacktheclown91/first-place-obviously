// The dungeon reveal, drawn bare.
//
// This renderer used to rebuild the whole fake update — parallax growth, its own
// trees and grass, and a copy of every interface panel — so the refusal could
// tear a reconstruction down in screen space. All of that is gone: the pitch,
// the throw, and the collapse now play in the real slice through
// UpdateSliceRenderer, against the panels the player actually watched arrive.
//
// What draws here is only what the collapse revealed: the plain stone room —
// deliberately the least decorated space in the game, because after the fake
// abundance bare stone is the punchline — the wreckage on its floor, the star,
// and the update-notes card.

import {
  DUNGEON_FLOOR_Y, DUNGEON_PACK_X, DUNGEON_PAGES,
} from '../game/ColdOpenScene.js';

export class ColdOpenRenderer {
  draw(ctx, scene, width, height, time) {
    // Page chrome dark. No growth to mix against any more: the scene opens on
    // the room the collapse left behind.
    ctx.fillStyle = '#12100e';
    ctx.fillRect(0, 0, width, height);

    this.drawDungeon(ctx, width, height, time);
    this.drawGround(ctx, width);
    this.drawWreckage(ctx);

    // Once taken, the star is gone: it used to keep drawing over the update
    // notes card that replaces it.
    const star = scene.starCollected ? null : scene.starPosition;
    if (star) this.drawStar(ctx, star, time);
    if (scene.interactive && star?.landed) {
      ctx.fillStyle = '#f3c85b';
      ctx.font = '1000 17px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TAKE IT', 640, 556);
    }
  }

  // The plain room that was always underneath.
  drawDungeon(ctx, width, height, time) {
    ctx.save();
    ctx.fillStyle = '#171a1d';
    ctx.fillRect(0, 0, width, height);
    // Block courses.
    ctx.strokeStyle = '#23282c';
    ctx.lineWidth = 3;
    for (let row = 0; row < 8; row += 1) {
      const y = 60 + row * 72;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      for (let column = 0; column < 10; column += 1) {
        const x = column * 140 + (row % 2) * 70;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 72); ctx.stroke();
      }
    }
    // Two torches, the only warmth in the room.
    for (const x of [210, 1070]) {
      ctx.fillStyle = '#3a3026';
      ctx.fillRect(x - 7, 250, 14, 60);
      const flicker = 22 + Math.sin(time * 9 + x) * 4;
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#e0a24a';
      ctx.beginPath(); ctx.arc(x, 246, flicker * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f0c063';
      ctx.beginPath(); ctx.ellipse(x, 240, 10, flicker * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawGround(ctx, width) {
    const y = DUNGEON_FLOOR_Y;
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.fillRect(5, y + 6, width, 44);
    ctx.fillStyle = 'rgb(62, 66, 70)';
    ctx.fillRect(0, y, width, 44);
    ctx.fillStyle = '#131b1f';
    ctx.fillRect(0, y + 38, width, 6);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(0, y, width, 3);
  }

  /**
   * What the refusal left on the floor: the thrown pack against the far wall
   * and the torn recipe pages. The dungeonQuiet lines point at these, and the
   * boss arena carries the same wreckage, so the story the rooms tell agrees.
   */
  drawWreckage(ctx) {
    const g = DUNGEON_FLOOR_Y;
    // The backpack, tipped over where it landed.
    ctx.save();
    ctx.translate(DUNGEON_PACK_X, g - 26);
    ctx.rotate(0.42);
    ctx.fillStyle = '#5a3e24';
    ctx.fillRect(-32, -27, 60, 54);
    ctx.strokeStyle = '#241708';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-32, -27, 60, 54);
    ctx.fillStyle = '#6d4b2b';
    ctx.fillRect(-32, -27, 60, 20);
    ctx.restore();
    // The recipe pages.
    for (const page of DUNGEON_PAGES) {
      ctx.save();
      ctx.translate(page.x, g - 6);
      ctx.rotate(page.rot);
      ctx.fillStyle = '#ddd5c2';
      ctx.fillRect(-20, -13, 40, 26);
      ctx.strokeStyle = '#8b8477';
      ctx.lineWidth = 2;
      ctx.strokeRect(-20, -13, 40, 26);
      ctx.beginPath();
      ctx.moveTo(-13, -5); ctx.lineTo(13, -5);
      ctx.moveTo(-13, 1); ctx.lineTo(9, 1);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawStar(ctx, star, time) {
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.scale(star.scale, star.scale);
    ctx.rotate(Math.sin(time * 1.6) * 0.12);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#f3c85b';
    ctx.beginPath(); ctx.arc(0, 0, 92 + Math.sin(time * 3) * 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f3c85b';
    ctx.strokeStyle = '#6f5514';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const radius = point % 2 ? 26 : 62;
      const angle = (Math.PI / 5) * point - Math.PI / 2;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (star.landed) {
      ctx.fillStyle = '#f3c85b';
      ctx.font = '1000 22px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SUPER SPECIAL STAR', star.x, star.y - 98);
    }
  }

  drawUpdateNotes(ctx, width, height, progress) {
    const w = 560;
    const h = 300;
    const x = (width - w) / 2;
    const y = (height - h) / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 3);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(x + 9, y + 11, w, h);
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#172126';
    ctx.font = '1000 26px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('UPDATE NOTES', x + 34, y + 56);
    const struck = ['Inventory', 'Crafting', 'Equipment', 'Item durability'];
    ctx.font = '1000 20px ui-monospace, Consolas, Menlo, monospace';
    // Constant labels: their widths never change, so measure once.
    this.struckWidths ??= struck.map((label) => ctx.measureText(label).width);
    struck.forEach((label, index) => {
      const ly = y + 104 + index * 36;
      ctx.fillStyle = '#8b8477';
      ctx.fillText(label, x + 34, ly);
      const w2 = this.struckWidths[index];
      ctx.strokeStyle = '#b4483a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 30, ly - 7); ctx.lineTo(x + 38 + w2, ly - 7); ctx.stroke();
    });
    ctx.fillStyle = '#2f6b34';
    ctx.fillText('✓ Boss fights', x + 34, y + 104 + struck.length * 36 + 8);
    ctx.restore();
  }
}
