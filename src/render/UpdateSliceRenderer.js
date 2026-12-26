import {
  RECIPES, INVENTORY_ITEMS, GATE_REQUIREMENT, SLICE_GROUND_Y, BENCH_X, CRAFT_X,
  DOOR_X, DOOR_W, DOOR_H, AXE_COST, AXE_COST_LABEL, canCraftAxe,
} from '../game/UpdateSlice.js';
import { MENU_ITEMS, POINTER_TARGET, pointerAt, bubbleAt } from '../game/DoorScene.js';
import { REFUSAL_BUBBLE } from '../game/RefusalScene.js';

// How far above the ground line each prop's silhouette actually reaches, so a
// label can be placed clear of it. These track `drawProp` below — the tree's
// highest canopy circle sits at g-212 with a radius of 42.
const PROP_TOP = Object.freeze({
  tree: 254, rock: 46, grass: 42, berry: 72, branch: 30, pebble: 28,
});
// Box height plus room for the progress pips above it, plus a gap.
const PROMPT_CLEARANCE = 84;

// The panel pass order — the order the interface arrived in, which is also
// the order it tears off. Hoisted so drawUi mints no per-frame closures.
const UI_PANELS = ['hotbar', 'inventory', 'crafting', 'meters', 'quests', 'map'];

// Act 4's playable fake update.
//
// The world is drawn richer and more scenic than anything earlier in the game —
// sky, parallax hills, grass, trees, earth ledges — because the act is pretending
// the project got a budget. The interface over the top is flat generic system
// chrome for the opposite reason: it has to read as another game's UI bolted on.
//
// Everything here is appearance. Slots are populated, counters tick on scripted
// triggers, tooltips offer a gather key. There is no inventory behind any of it.
export class UpdateSliceRenderer {
  drawWorld(ctx, state, width, height) {
    const slice = state.slice;
    if (!slice) return;
    const cameraX = Number(state.cameraX) || 0;
    const time = state.sliceTime ?? 0;

    // Sky and parallax hills: scenic depth the rest of the game never has.
    ctx.fillStyle = '#3c6f8c';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#4d84a0';
    ctx.beginPath();
    for (let index = 0; index < 9; index += 1) {
      const hx = index * 320 - (cameraX * 0.18) % 320;
      ctx.moveTo(hx - 200, 470);
      ctx.arc(hx, 470, 200, Math.PI, 0);
    }
    ctx.fill();
    ctx.fillStyle = '#3f7150';
    ctx.beginPath();
    for (let index = 0; index < 11; index += 1) {
      const hx = index * 260 - (cameraX * 0.34) % 260;
      ctx.moveTo(hx - 170, 520);
      ctx.arc(hx, 520, 170, Math.PI, 0);
    }
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (let index = 0; index < 6; index += 1) {
      const cx = index * 430 - (cameraX * 0.1 + time * 6) % 430;
      const cy = 90 + (index % 3) * 54;
      for (const [dx, r] of [[-52, 34], [0, 46], [52, 32]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(-cameraX, 0);

    for (const platform of slice.platforms) {
      const x = platform.x;
      const y = platform.y;
      const w = platform.width;
      const h = platform.height;
      if (x + w < cameraX - 200 || x > cameraX + width + 200) continue;
      ctx.fillStyle = 'rgba(0,0,0,.36)';
      ctx.fillRect(x + 6, y + 7, w, h);
      // Earth: soil body with a grass cap, so it reads as terrain not paper.
      ctx.fillStyle = '#6b4a2c';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#5c8f3e';
      ctx.fillRect(x, y, w, 13);
      ctx.fillStyle = '#71ad4b';
      ctx.fillRect(x, y, w, 5);
      ctx.strokeStyle = '#2f2415';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      // Grass tufts along the lip.
      ctx.strokeStyle = '#71ad4b';
      ctx.lineWidth = 3;
      for (let gx = x + 14; gx < x + w - 8; gx += 34) {
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.quadraticCurveTo(gx + 4, y - 12, gx + 9, y - 17);
        ctx.stroke();
      }
    }

    for (const item of slice.props) {
      this.drawProp(ctx, item, cameraX, width, time);
    }
    this.drawChips(ctx, slice, cameraX, width);
    this.drawCraftStation(ctx, slice, cameraX, width);
    // The door stays deleted. This read the flag off the live scene, so the
    // moment the door scene ended and nulled itself the flag went with it and
    // the door the narrator had just deleted on camera drew itself back in.
    this.drawBench(ctx, cameraX, width, Boolean(state.doorSceneDone || state.doorScene?.doorRemoved));

    // The thrown backpack — the real one, leaving. World space, so it sails
    // over the level it was used in.
    const thrown = state.refusalScene?.thrownPack;
    if (thrown) {
      ctx.save();
      ctx.translate(thrown.x, thrown.y);
      ctx.rotate(thrown.rotation);
      this.drawPack(ctx);
      ctx.restore();
    }
    ctx.restore();

    // The world admitting it was never real. Runs a beat behind the interface
    // tear: the scenery — the same hills and trees the player chopped in, not a
    // reconstruction — fades to the dark the dungeon is about to occupy.
    const fade = state.refusalScene?.worldFade ?? 0;
    if (fade > 0) {
      ctx.fillStyle = `rgba(13, 11, 9, ${(fade * 0.96).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  drawPickupMarker(ctx, item, time) {
    if (item.gathered || !['branch', 'pebble', 'grass'].includes(item.kind)) return;
    const g = SLICE_GROUND_Y;
    const top = g - (PROP_TOP[item.kind] ?? 36);
    const pulse = 1 + Math.sin(time * 4 + item.x * 0.013) * 0.08;
    ctx.save();
    ctx.translate(item.x, top + 12);
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#ffd84d';
    ctx.shadowColor = '#ffd84d';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, Math.max(12, (g - top) * 0.45), item.kind === 'grass' ? 34 : 38, item.kind === 'grass' ? 30 : 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffd84d';
    ctx.strokeStyle = '#5b4310';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(10, -12);
    ctx.lineTo(4, -12);
    ctx.lineTo(4, -2);
    ctx.lineTo(-4, -2);
    ctx.lineTo(-4, -12);
    ctx.lineTo(-10, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawProp(ctx, item, cameraX, width, time) {
    if (item.x < cameraX - 200 || item.x > cameraX + width + 200) return;
    const g = SLICE_GROUND_Y;
    ctx.save();
    this.drawPickupMarker(ctx, item, time);
    // A felled tree leaves its stump behind rather than fading out on the spot.
    // Harvested ground that still looks untouched makes the work feel undone.
    ctx.globalAlpha = item.gathered && !item.felled ? 0.28 : 1;

    // Per-strike recoil. The shake is a short rattle on impact; the lean is the
    // longer push away from where the player is standing.
    const rattle = item.shake ? Math.sin(item.shake * 46) * item.shake * 3 : 0;
    if (item.kind === 'tree') {
      // The stump stays put; only the trunk above the cut rotates over.
      ctx.fillStyle = '#4b3620';
      ctx.fillRect(item.x - 13, g - 22, 26, 22);
      if (item.gathered && item.fall >= 1) {
        // Cut face on the stump, so a finished tree reads as chopped, not gone.
        ctx.fillStyle = '#8a6a41';
        ctx.fillRect(item.x - 13, g - 24, 26, 5);
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.translate(item.x + rattle, g - 22);
      // Felling accelerates as it goes, the way a tree actually goes over.
      const fell = item.fall > 0 ? (item.fall ** 2) * 1.35 : 0;
      ctx.rotate(item.lean + fell);
      ctx.fillStyle = '#4b3620';
      ctx.fillRect(-13, -128, 26, 128);
      ctx.fillStyle = '#3f7f38';
      for (const [dx, dy, r] of [[0, -174, 74], [-48, -130, 52], [48, -130, 52]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#4d9a44';
      ctx.beginPath(); ctx.arc(-18, -190, 42, 0, Math.PI * 2); ctx.fill();

      // The notch. It deepens with every hit, which is the progress bar: the
      // player should be able to tell how far along they are by looking at the
      // tree rather than at a counter.
      if (item.hits > 0) {
        const depth = Math.min(1, item.hits / item.required);
        ctx.fillStyle = '#8a6a41';
        ctx.beginPath();
        ctx.moveTo(-13, -8);
        ctx.lineTo(-13 + 26 * depth, -14);
        ctx.lineTo(-13 + 26 * depth, -2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (item.kind === 'rock') {
      ctx.save();
      ctx.translate(rattle, 0);
      ctx.fillStyle = '#8e979d';
      ctx.beginPath();
      ctx.moveTo(item.x - 40, g); ctx.lineTo(item.x - 22, g - 42);
      ctx.lineTo(item.x + 18, g - 38); ctx.lineTo(item.x + 40, g);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5f686e'; ctx.lineWidth = 3; ctx.stroke();
      // Cracks accumulate instead of a notch: stone splits, it does not chip
      // away in a wedge.
      if (item.hits > 0) {
        ctx.strokeStyle = '#4a5257';
        ctx.lineWidth = 2.5;
        const cracks = [[-18, -8, 2, -30], [6, -4, -6, -28], [22, -10, 10, -32],
          [-30, -4, -14, -22], [0, -18, 16, -34], [-8, -2, -2, -26]];
        for (let index = 0; index < Math.min(item.hits, cracks.length); index += 1) {
          const [ax, ay, bx, by] = cracks[index];
          ctx.beginPath();
          ctx.moveTo(item.x + ax, g + ay);
          ctx.lineTo(item.x + bx, g + by);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (item.kind === 'grass') {
      ctx.strokeStyle = '#8ac95c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const dx of [-16, -4, 8, 20]) {
        ctx.beginPath(); ctx.moveTo(item.x + dx, g); ctx.quadraticCurveTo(item.x + dx + 8, g - 22, item.x + dx + 3, g - 38); ctx.stroke();
      }
    } else if (item.kind === 'berry') {
      ctx.fillStyle = '#3f7f38';
      ctx.beginPath(); ctx.arc(item.x, g - 34, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8496b';
      for (const [dx, dy] of [[-12, -30], [8, -44], [14, -22]]) {
        ctx.beginPath(); ctx.arc(item.x + dx, g + dy, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (item.kind === 'branch') {
      // A loose bough on the ground, hand-picked. Two forks so it reads as a
      // stick source rather than debris.
      ctx.strokeStyle = '#8a6a41'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(item.x - 26, g - 6); ctx.lineTo(item.x + 24, g - 12); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(item.x + 6, g - 10); ctx.lineTo(item.x + 18, g - 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(item.x - 8, g - 8); ctx.lineTo(item.x - 18, g - 22); ctx.stroke();
    } else if (item.kind === 'pebble') {
      // A small cairn of loose stones, hand-picked.
      ctx.fillStyle = '#8e979d';
      ctx.strokeStyle = '#5f686e'; ctx.lineWidth = 2.5;
      for (const [dx, dy, r] of [[-10, -8, 11], [8, -7, 10], [-1, -18, 9]]) {
        ctx.beginPath(); ctx.arc(item.x + dx, g + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * Debris from strikes. These are flat chips in the material's own colour,
   * tumbling and settling on the ground — damage evidence, not a particle
   * bloom. `AI_TELL_SCAN.md` rejects particles offered as proof of polish, and
   * the distinction is whether the thing on screen is caused by an action the
   * player took.
   */
  drawChips(ctx, slice, cameraX, width) {
    if (!slice.chips?.length) return;
    for (const chip of slice.chips) {
      if (chip.x < cameraX - 60 || chip.x > cameraX + width + 60) continue;
      ctx.save();
      ctx.translate(chip.x, chip.y);
      ctx.rotate(chip.rot);
      ctx.globalAlpha = Math.min(1, chip.life * 2.4);
      ctx.fillStyle = chip.kind === 'rock' ? '#7d868c'
        : chip.kind === 'berry' ? '#b8496b'
          : chip.kind === 'grass' ? '#8ac95c' : '#8a6a41';
      ctx.fillRect(-4, -2.5, 8, 5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The crafting station, where the axe is built.
   *
   * A workbench with an axe blueprint pinned above it. Once the axe is crafted
   * the blueprint is stamped done, so the station reads as spent rather than
   * inviting a second visit.
   */
  drawCraftStation(ctx, slice, cameraX, width) {
    const cx = slice.craftX ?? CRAFT_X;
    if (cx < cameraX - 300 || cx > cameraX + width + 300) return;
    const g = SLICE_GROUND_Y;
    // Bench body.
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(cx - 52, g - 60, 116, 62);
    ctx.fillStyle = '#7a5330';
    ctx.fillRect(cx - 58, g - 66, 116, 62);
    ctx.strokeStyle = '#392714'; ctx.lineWidth = 4;
    ctx.strokeRect(cx - 58, g - 66, 116, 62);
    ctx.fillStyle = '#96693c';
    ctx.fillRect(cx - 58, g - 66, 116, 14);
    // A vice and a couple of tools on the top, so it reads as a workbench.
    ctx.fillStyle = '#3a4249';
    ctx.fillRect(cx - 40, g - 78, 18, 14);
    ctx.fillRect(cx + 18, g - 76, 8, 12);

    // Blueprint board above.
    const by = g - 168;
    ctx.fillStyle = slice.axeCrafted ? '#22303a' : '#123040';
    ctx.fillRect(cx - 54, by, 108, 74);
    ctx.strokeStyle = '#63c4d5'; ctx.lineWidth = 2;
    ctx.strokeRect(cx - 54, by, 108, 74);
    ctx.fillStyle = '#8fd3e0';
    ctx.font = '1000 11px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CRAFT: AXE', cx, by + 18);
    // A little schematic axe.
    ctx.strokeStyle = '#dfeef2'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 6, by + 62); ctx.lineTo(cx + 8, by + 34); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 8, by + 34); ctx.lineTo(cx + 22, by + 30);
    ctx.lineTo(cx + 24, by + 42); ctx.lineTo(cx + 10, by + 44);
    ctx.closePath(); ctx.stroke();
    if (slice.axeCrafted) {
      ctx.strokeStyle = '#7bd88f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 40, by + 40); ctx.lineTo(cx - 22, by + 60);
      ctx.lineTo(cx + 40, by + 20); ctx.stroke();
    }
  }

  // The bottleneck. It asks for a tool the game will never let anyone craft.
  drawBench(ctx, cameraX, width, doorRemoved = false) {
    if (BENCH_X < cameraX - 300 || BENCH_X > cameraX + width + 300) return;
    const g = SLICE_GROUND_Y;
    // Crafting bench.
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(BENCH_X - 66, g - 68, 140, 70);
    ctx.fillStyle = '#7a5330';
    ctx.fillRect(BENCH_X - 72, g - 74, 140, 70);
    ctx.strokeStyle = '#392714';
    ctx.lineWidth = 4;
    ctx.strokeRect(BENCH_X - 72, g - 74, 140, 70);
    ctx.fillStyle = '#96693c';
    ctx.fillRect(BENCH_X - 72, g - 74, 140, 16);
    ctx.fillStyle = '#c9a15e';
    for (let index = 0; index < 4; index += 1) ctx.fillRect(BENCH_X - 60 + index * 34, g - 46, 22, 22);

    this.drawDoor(ctx, doorRemoved);
  }

  /**
   * The locked door, and the hole where it used to be.
   *
   * Once the narrator deletes it, the doorway is not simply blank: the frame it
   * was cut out of stays as a dashed outline, the way a deleted object leaves a
   * gap in a level rather than a seamless wall. The update is unfinished and the
   * repair should look like a repair.
   */
  drawDoor(ctx, removed) {
    const g = SLICE_GROUND_Y;
    const dx = DOOR_X;
    if (removed) {
      ctx.save();
      ctx.setLineDash([9, 7]);
      ctx.strokeStyle = '#4a5c66';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx, g - DOOR_H, DOOR_W, DOOR_H);
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#2b2f33';
    ctx.fillRect(dx, g - DOOR_H, DOOR_W, DOOR_H);
    ctx.strokeStyle = '#151a1e';
    ctx.lineWidth = 5;
    ctx.strokeRect(dx, g - DOOR_H, DOOR_W, DOOR_H);
    ctx.fillStyle = '#c9a94e';
    ctx.beginPath(); ctx.arc(dx + 100, g - 122, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8edf1';
    ctx.font = '1000 14px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(GATE_REQUIREMENT, dx + 65, g - DOOR_H - 24);
  }

  /**
   * The ZIP's speech bubble. A cartoon bubble rather than a voice: the game has
   * exactly one speaking part and this does not become the second.
   */
  drawBubble(ctx, text, player, cameraX) {
    const sx = player.x + player.width / 2 - cameraX;
    const sy = player.y - 34;
    ctx.save();
    ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
    const w = Math.max(70, ctx.measureText(text).width + 30);
    const h = 42;
    const x = sx - w / 2;
    const y = sy - h;
    ctx.fillStyle = '#f1eadb';
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.stroke();
    // Tail, pointing back down at the character.
    ctx.beginPath();
    ctx.moveTo(sx - 9, y + h - 1);
    ctx.lineTo(sx + 2, y + h + 13);
    ctx.lineTo(sx + 9, y + h - 1);
    ctx.closePath();
    ctx.fillStyle = '#f1eadb';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#172126';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, y + h / 2 + 1);
    ctx.restore();
  }

  /** The editor context menu, drawn in world space over the door. */
  drawContextMenu(ctx, scene, cameraX, width) {
    const w = 172;
    const rowH = 26;
    const h = MENU_ITEMS.length * rowH + 10;
    const anchor = POINTER_TARGET.x - cameraX;
    // The camera clamps at the end of the slice, which leaves the door hard
    // against the right edge — a menu opened to the right of it runs off the
    // viewport entirely. Flip to the other side when it will not fit, the way a
    // real context menu does.
    const x = anchor + 22 + w > width - 10 ? anchor - 22 - w : anchor + 22;
    const y = SLICE_GROUND_Y - DOOR_H / 2 - 6;
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,12,.55)';
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#9aa4ad';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    MENU_ITEMS.forEach((item, index) => {
      const rowY = y + 5 + index * rowH;
      if (index === scene.highlight && item.enabled) {
        ctx.fillStyle = scene.clicked ? '#1f5fa8' : '#2f77c8';
        ctx.fillRect(x + 2, rowY, w - 4, rowH);
      }
      // A disabled ADD KEY is the whole argument in one greyed-out row: the
      // correct fix exists in the menu and was never implemented.
      ctx.fillStyle = !item.enabled ? '#a8b0b7'
        : index === scene.highlight ? '#ffffff' : '#1d2328';
      ctx.fillText(item.label, x + 14, rowY + rowH / 2);
    });
    ctx.restore();
  }

  /** The narrator's mouse pointer. */
  drawPointer(ctx, pointer, cameraX) {
    const x = pointer.x - cameraX;
    const y = pointer.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#f6f8fa';
    ctx.strokeStyle = '#11161a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 21);
    ctx.lineTo(5.5, 16);
    ctx.lineTo(9, 24);
    ctx.lineTo(13, 22);
    ctx.lineTo(9.5, 14.5);
    ctx.lineTo(16, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (pointer.pressed) {
      // Click feedback: two short ticks, no glow.
      ctx.strokeStyle = '#c9a94e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, -5); ctx.lineTo(-3, -2);
      ctx.moveTo(-9, 3); ctx.lineTo(-4, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Everything below is screen-space interface, layered in as the player walks.
  drawUi(ctx, state, width, height) {
    const slice = state.slice;
    if (!slice) return;
    const has = (id) => slice.unlocked.has(id);

    // The tear-off. These are the REAL panels — the ones that layered in as the
    // player walked — falling away one by one when the backpack is thrown. Each
    // panel gets a staggered start off the scene's single tear value, so the
    // interface leaves in the order it arrived. The refusal used to hand this
    // moment to a separate scene that rebuilt every panel just to drop copies.
    const tear = state.refusalScene?.uiTear ?? 0;
    for (let index = 0; index < UI_PANELS.length; index += 1) {
      const id = UI_PANELS[index];
      if (!has(id)) continue;
      if (tear <= 0) {
        this.drawUiPanel(id, ctx, state, width, height);
        continue;
      }
      const local = Math.max(0, Math.min(1, tear * 1.7 - index * 0.13));
      if (local >= 1) continue;
      ctx.save();
      ctx.translate(0, local * local * 950);
      ctx.rotate(local * 0.05 * (index % 2 ? 1 : -1));
      ctx.globalAlpha = 1 - local * 0.7;
      this.drawUiPanel(id, ctx, state, width, height);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // The door scene owns the screen while it runs: no work prompt, no toast.
    if (state.doorScene) {
      this.drawDoorScene(ctx, state, width);
      return;
    }
    // So does the refusal.
    if (state.refusalScene) {
      this.drawRefusal(ctx, state, width);
      return;
    }
    // No work prompts during the opening: the verb does not exist until the
    // backpack lands, and offering it early teaches a control that refuses.
    const prompt = state.packIntro ? null : state.sliceGatherPrompt;
    if (prompt) this.drawGatherPrompt(ctx, state, prompt, width);
    if (!state.packIntro) this.drawCraftPrompt(ctx, state, width);
    if (state.sliceToast) this.drawToast(ctx, state.sliceToast, width);
  }

  /**
   * The refusal's screen-space layer: the ZIP's bubble. The thrown pack is
   * world-space and drawn with the world; the panel tear is folded into the
   * panel pass above. This draws only what speaks — through the one shared
   * bubble, because a third hand-rolled variant is exactly what the bubble
   * helper's own comment warns against.
   */
  drawRefusal(ctx, state, width) {
    const refusal = state.refusalScene?.refusal;
    if (!refusal?.bubble) return;
    this.drawBubble(ctx, REFUSAL_BUBBLE, state.player, Number(state.cameraX) || 0);
  }

  /**
   * The confrontation. Drawn after the character so the bubble sits over the
   * ZIP, and the pointer and menu sit over everything — they belong to the
   * narrator's editor, not to the world.
   */
  drawDoorScene(ctx, state, width) {
    const scene = state.doorScene;
    const cameraX = Number(state.cameraX) || 0;
    const bubble = bubbleAt(scene);
    if (bubble) this.drawBubble(ctx, bubble, state.player, cameraX);
    if (scene.menuOpen) this.drawContextMenu(ctx, scene, cameraX, width);
    const pointer = pointerAt(scene);
    if (pointer) this.drawPointer(ctx, pointer, cameraX);
  }

  drawHotbar(ctx, width, height) {
    const slots = 6;
    const w = slots * 58;
    const x = (width - w) / 2;
    const y = height - 92;
    ctx.save();
    ctx.fillStyle = 'rgba(16,20,24,.8)';
    ctx.fillRect(x - 8, y - 8, w + 16, 66);
    for (let index = 0; index < slots; index += 1) {
      ctx.fillStyle = '#20262b';
      ctx.fillRect(x + index * 58, y, 50, 50);
      ctx.strokeStyle = index === 0 ? '#c9a94e' : '#4e5a64';
      ctx.lineWidth = index === 0 ? 3 : 2;
      ctx.strokeRect(x + index * 58, y, 50, 50);
      ctx.fillStyle = '#63707a';
      ctx.font = '1000 10px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(index + 1), x + index * 58 + 4, y + 12);
    }
    ctx.restore();
  }



  /** Static dispatch for the panel pass, so the tear loop mints no closures. */
  drawUiPanel(id, ctx, state, width, height) {
    switch (id) {
      case 'hotbar': return this.drawHotbar(ctx, width, height);
      case 'inventory': return this.drawInventory(ctx, state.slice);
      case 'crafting': return this.drawCrafting(ctx, state.slice, width);
      case 'meters': return this.drawMeters(ctx, width);
      case 'quests': return this.drawQuests(ctx, width, height);
      case 'map': return this.drawMiniMap(ctx, state, width);
      default: return undefined;
    }
  }

  /** The flat system-chrome panel both the inventory and crafting windows use. */
  drawPanel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(16,20,24,.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#8b98a3';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#3c464f';
    ctx.fillRect(x, y, w, 26);
    ctx.fillStyle = '#e6edf2';
    ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 18);
  }

  drawInventory(ctx, slice) {
    const x = 24;
    // Clear of the zone banner, which occupies the top-left corner.
    const y = 152;
    const w = 250;
    const h = 196;
    ctx.save();
    this.drawPanel(ctx, x, y, w, h, 'INVENTORY');
    for (let slot = 0; slot < 9; slot += 1) {
      const sx = x + 14 + (slot % 3) * 76;
      const sy = y + 38 + Math.floor(slot / 3) * 52;
      ctx.fillStyle = '#20262b';
      ctx.fillRect(sx, sy, 66, 44);
      ctx.strokeStyle = '#4e5a64';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, 66, 44);
    }
    // Gathered counts populate the first slots, so the counters visibly respond.
    // Plain loop: this runs every frame, and counts only change on a harvest.
    let index = 0;
    for (const label in slice.counts) {
      const value = slice.counts[label];
      if (!(value > 0) || index >= 9) continue;
      const sx = x + 14 + (index % 3) * 76;
      const sy = y + 38 + Math.floor(index / 3) * 52;
      ctx.fillStyle = '#c9a94e';
      ctx.font = '1000 10px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, sx + 5, sy + 15);
      ctx.fillStyle = '#e6edf2';
      ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`x${value}`, sx + 60, sy + 36);
      index += 1;
    }
    ctx.restore();
  }

  drawCrafting(ctx, slice, width) {
    const w = 262;
    const x = width - w - 24;
    const y = 96;
    const h = 176;
    ctx.save();
    this.drawPanel(ctx, x, y, w, h, 'CRAFTING');
    RECIPES.forEach((recipe, index) => {
      const ry = y + 44 + index * 44;
      ctx.fillStyle = '#20262b';
      ctx.fillRect(x + 10, ry, w - 20, 36);
      ctx.strokeStyle = '#4e5a64';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 10, ry, w - 20, 36);
      ctx.fillStyle = '#e6edf2';
      ctx.font = '1000 12px ui-monospace, Consolas, Menlo, monospace';
      ctx.fillText(recipe.name, x + 18, ry + 15);
      ctx.fillStyle = '#8b98a3';
      ctx.font = '1000 10px ui-monospace, Consolas, Menlo, monospace';
      ctx.fillText(recipe.needs, x + 18, ry + 29);
    });
    ctx.restore();
  }

  drawMeters(ctx, width) {
    const specs = [
      { label: 'HEALTH', value: 0.86, tint: '#c9584c' },
      { label: 'STAMINA', value: 0.62, tint: '#9fd07a' },
      { label: 'WEIGHT', value: 0.91, tint: '#e0b45c' },
    ];
    ctx.save();
    specs.forEach((meter, index) => {
      const w = 176;
      const x = width - w - 24;
      const y = 292 + index * 34;
      ctx.fillStyle = 'rgba(16,20,24,.84)';
      ctx.fillRect(x - 8, y - 12, w + 16, 28);
      ctx.fillStyle = '#9fb0bb';
      ctx.font = '1000 10px ui-monospace, Consolas, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(meter.label, x, y - 2);
      ctx.fillStyle = '#20262b';
      ctx.fillRect(x, y + 2, w, 9);
      ctx.fillStyle = meter.tint;
      ctx.fillRect(x, y + 2, w * meter.value, 9);
    });
    ctx.restore();
  }

  drawQuests(ctx, width, height) {
    const x = 24;
    const y = 364;
    ctx.save();
    ctx.fillStyle = 'rgba(16,20,24,.84)';
    ctx.fillRect(x, y, 236, 92);
    ctx.strokeStyle = '#6f7d88';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 236, 92);
    ctx.fillStyle = '#c9a94e';
    ctx.font = '1000 12px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('QUESTS', x + 10, y + 20);
    ctx.fillStyle = '#dfe7ec';
    ctx.font = '1000 11px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText('▸ Gather 3 Wood', x + 10, y + 42);
    ctx.fillText('▸ Craft an Axe', x + 10, y + 60);
    ctx.fillText('▸ Survive the night', x + 10, y + 78);
    ctx.restore();
  }

  drawMiniMap(ctx, state, width) {
    const w = 150;
    const h = 96;
    const x = width - w - 24;
    const y = 404;
    ctx.save();
    ctx.fillStyle = 'rgba(16,20,24,.86)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#6f7d88';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#2f4a33';
    ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
    const progress = Math.max(0, Math.min(1, (state.player?.x ?? 0) / 3600));
    ctx.fillStyle = '#c9a94e';
    ctx.beginPath(); ctx.arc(x + 8 + (w - 16) * progress, y + h / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b98a3';
    ctx.font = '1000 9px ui-monospace, Consolas, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MAP', x + 8, y + 16);
    ctx.restore();
  }

  /**
   * The backpack during the opening, before it belongs to anyone.
   *
   * Same construction as the one ColdOpenRenderer throws away later, so the
   * object the ZIP accepts here is visibly the object it discards there.
   */

  /**
   * The backpack sprite. Callers set their own translate/rotate/shadow first —
   * the same pack is drawn falling in (drawPackDrop) and sailing out (the
   * thrown-pack pass in drawWorld), and it must be pixel-identical both ways.
   */
  drawPack(ctx) {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(-40, -34, 74, 68);
    ctx.strokeStyle = '#2c1c0e';
    ctx.lineWidth = 4;
    ctx.strokeRect(-40, -34, 74, 68);
    ctx.fillStyle = '#825c36';
    ctx.fillRect(-40, -34, 74, 26);
    ctx.fillStyle = '#e0c98a';
    ctx.fillRect(-22, -12, 14, 11);
    ctx.fillRect(6, -12, 14, 11);
  }

  drawPackDrop(ctx, scene) {
    const pack = scene.pack;
    if (!pack || pack.taken) return;
    ctx.save();
    ctx.translate(pack.x, pack.y);
    ctx.rotate(pack.rotation + (pack.tilt ?? 0));
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(-34, -28, 74, 68);
    this.drawPack(ctx);
    ctx.restore();
  }

  /**
   * The craft prompt, shown when the player is at the station without an axe.
   *
   * It reads the same recipe object the crafting check does, and colours the
   * action by whether the materials are actually in hand — a ready prompt in
   * gold, a blocked one dimmed with the requirement spelled out, so a press that
   * will fail is explained before it happens.
   */
  drawCraftPrompt(ctx, state, width) {
    const slice = state.slice;
    if (!slice || slice.axeCrafted || state.player?.hasTool === true) return;
    const cx = slice.craftX ?? CRAFT_X;
    const centre = state.player.x + state.player.width / 2;
    if (Math.abs(cx - centre) > 130) return;

    const ready = canCraftAxe(slice.counts);
    const sx = cx - (Number(state.cameraX) || 0);
    const sy = SLICE_GROUND_Y - 232;
    ctx.save();
    ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
    const title = 'CRAFTING BENCH';
    // The label is a constant; measure it once, not per frame.
    this.craftPromptW ??= Math.max(190, ctx.measureText(AXE_COST_LABEL).width + 40);
    const w = this.craftPromptW;
    ctx.fillStyle = 'rgba(16,20,24,.92)';
    ctx.fillRect(sx - w / 2, sy, w, 66);
    ctx.strokeStyle = ready ? '#c9a94e' : '#4d565e';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - w / 2, sy, w, 66);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6edf2';
    ctx.fillText(title, sx, sy + 20);
    ctx.fillStyle = ready ? '#c9a94e' : '#8b98a3';
    ctx.fillText(AXE_COST_LABEL, sx, sy + 38);
    ctx.fillStyle = ready ? '#8fd3a0' : '#4d565e';
    ctx.font = '1000 11px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(ready ? '[E] CRAFT AXE' : 'NEED MATERIALS', sx, sy + 54);
    ctx.restore();
  }

  drawGatherPrompt(ctx, state, prompt, width) {
    const cameraX = Number(state.cameraX) || 0;
    const sx = prompt.x - cameraX;
    // The prompt clears the top of whatever it is labelling.
    //
    // It used to sit at a fixed height for every prop, which was fine for a rock
    // and wrong for a tree: the box landed at g-210 and the canopy reaches
    // g-254, so the label covered the object the player was being asked to look
    // at. The pips sit 12px above the box, so the clearance has to allow for
    // them too.
    const sy = SLICE_GROUND_Y - (PROP_TOP[prompt.kind] ?? 150) - PROMPT_CLEARANCE;
    ctx.save();
    ctx.font = '1000 13px ui-monospace, Consolas, Menlo, monospace';
    const label = `${prompt.yield} x${prompt.count}`;
    const w = Math.max(150, ctx.measureText(label).width + 40);
    ctx.fillStyle = 'rgba(16,20,24,.92)';
    ctx.fillRect(sx - w / 2, sy, w, 62);
    ctx.strokeStyle = '#c9a94e';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - w / 2, sy, w, 62);
    ctx.fillStyle = '#e6edf2';
    ctx.textAlign = 'center';
    ctx.fillText(prompt.kind.toUpperCase(), sx, sy + 20);
    ctx.fillStyle = '#c9a94e';
    ctx.fillText(label, sx, sy + 38);
    // The verb is the material's own, and it dims while the swing is on
    // cooldown so a press that does nothing is explained before it happens
    // rather than read as an input the game dropped.
    ctx.fillStyle = prompt.ready ? '#8b98a3' : '#4d565e';
    ctx.font = '1000 11px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(`[E] ${prompt.verb ?? 'GATHER'}`, sx, sy + 54);

    // Progress pips, one per required hit. Multi-hit work needs to show its
    // own remaining cost or the second swing feels like the first one failed.
    if (prompt.required > 1) {
      const pip = 9;
      const gap = 4;
      const total = prompt.required * pip + (prompt.required - 1) * gap;
      let px = sx - total / 2;
      for (let index = 0; index < prompt.required; index += 1) {
        ctx.fillStyle = index < prompt.hits ? '#c9a94e' : '#3a424a';
        ctx.fillRect(px, sy - 12, pip, 5);
        px += pip + gap;
      }
    }
    ctx.restore();
  }

  drawToast(ctx, toast, width) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, toast.seconds * 1.6);
    ctx.font = '1000 22px ui-monospace, Consolas, Menlo, monospace';
    const w = ctx.measureText(toast.text).width + 64;
    const x = (width - w) / 2;
    ctx.fillStyle = 'rgba(16,20,24,.9)';
    ctx.fillRect(x, 56, w, 48);
    ctx.strokeStyle = '#c9a94e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 56, w, 48);
    ctx.fillStyle = '#f0d27a';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, width / 2, 87);
    ctx.restore();
  }
}
