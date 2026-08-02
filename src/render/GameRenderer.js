import { getZoneForY } from '../game/LevelData.js';
import { CharacterRenderer } from './CharacterRenderer.js';
import { RiggedCharacterRenderer } from './RiggedCharacterRenderer.js';
import { EffectsRenderer } from './EffectsRenderer.js';
import { WorldMaterialRenderer } from './WorldMaterialRenderer.js';
import { RearrangeRenderer } from './RearrangeRenderer.js';
import { VnCompanionRenderer } from './VnCompanionRenderer.js';
import { ZoneRenderer } from './ZoneRenderer.js';
import { BossRenderer } from './BossRenderer.js';
import { ColdOpenRenderer } from './ColdOpenRenderer.js';
import { EndingRenderer } from './EndingRenderer.js';
import { StoryModeRenderer } from './StoryModeRenderer.js';
import { BOSS_INTRO_SECONDS, BOSS_REVEAL_AT } from '../game/StoryMode.js';
import { promptProgress, clashProgress } from '../game/CinematicMoment.js';
import { UpdateSliceRenderer } from './UpdateSliceRenderer.js';

// The ghost is rasterised into this box, then composited once. 200 covers the
// character's full reach: it draws roughly -70..45 across and -40..55 down from
// its centre, trail and dash stretch included.
const GHOST_LAYER = 200;

export class GameRenderer {
  // The raced ghost, drawn behind the live character.
  //
  // This used to set ctx.filter, and on the climb ctx.shadowBlur as well, and
  // then call CharacterRenderer.draw straight onto the main context — so every
  // one of the character's ~22 fill and stroke calls paid for its own filter
  // pass and its own Gaussian blur, every frame. The cost only exists once a
  // ghost has been saved, which is why a first run was smooth and every run
  // after it chugged. Reported from a real play-test; the reporter had already
  // narrowed it to the ghost by switching it off.
  //
  // The character is now rasterised once onto an offscreen canvas with no
  // filter set, and the filter and shadow are paid once, on a single drawImage.
  drawGhost(ctx, playback, time, withShadow) {
    if (!this.ghostLayer) {
      this.ghostLayer = document.createElement('canvas');
      this.ghostLayer.width = GHOST_LAYER;
      this.ghostLayer.height = GHOST_LAYER;
      this.ghostLayerCtx = this.ghostLayer.getContext('2d');
    }
    const half = GHOST_LAYER / 2;
    const lctx = this.ghostLayerCtx;
    lctx.clearRect(0, 0, GHOST_LAYER, GHOST_LAYER);
    lctx.globalAlpha = 1;
    // Positioned so the character's own centre lands at the layer's centre.
    // CharacterRenderer translates to (x + width/2, y + height/2), and any pose
    // offset it applies is baked into the raster rather than lost.
    const ghost = {
      ...playback,
      width: 66,
      height: 82,
      attackTimer: 0,
      x: half - 33,
      y: half - 41,
      animationState: () => playback.state ?? 'idle',
    };
    this.character.draw(lctx, ghost, time, 999, false);
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.filter = 'grayscale(1) saturate(.2)';
    if (withShadow) { ctx.shadowColor = '#d7e6e2'; ctx.shadowBlur = 7; }
    ctx.drawImage(this.ghostLayer, playback.x + 33 - half, playback.y + 41 - half);
    ctx.filter = 'none';
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    canvas.width = this.width;
    canvas.height = this.height;
    this.character = new CharacterRenderer();
    // Offscreen surface for the ghost. See drawGhost.
    this.ghostLayer = null;
    // Act 4 draws the articulated ZIP. Acts 1-3 keep the deformation character
    // they were reviewed with; the upgrade is diegetic, arriving with the fake
    // update and outliving it.
    this.act4Character = new RiggedCharacterRenderer();
    this.effects = new EffectsRenderer(this.width, this.height);
    this.world = new WorldMaterialRenderer();
    this.zones = new ZoneRenderer();
    this.companion = new VnCompanionRenderer();
    this.rearrange = new RearrangeRenderer();
    this.boss = new BossRenderer();
    this.coldOpen = new ColdOpenRenderer();
    this.ending = new EndingRenderer();
    this.slice = new UpdateSliceRenderer();
    this.storyMode = new StoryModeRenderer();
  }

  // Wreckage carried in from Act 2. Drawn through the same material renderer as
  // the real world so it is recognisably the platform it used to be, dimmed and
  // desaturated so it reads as scenery and never competes with the route.
  drawFeedDebris(ctx, state, depth) {
    const debris = state.feedDebris;
    if (!debris?.length) return;
    const cameraX = Number(state.cameraX) || 0;
    const materialState = { time: state.feedTime ?? 0, level: null, phase: 'feed' };
    for (const piece of debris) {
      if ((piece.depth ?? 'back') !== depth) continue;
      if (piece.x + piece.w < cameraX - 300 || piece.x > cameraX + this.width + 300) continue;
      ctx.save();
      ctx.globalAlpha = depth === 'front' ? 0.5 : 0.34;
      this.world.drawPlatform(ctx, {
        runtimeX: piece.x, runtimeY: piece.y, x: piece.x, y: piece.y,
        width: Math.max(8, piece.w), height: Math.max(6, piece.h),
        rotation: piece.rot, type: piece.type, title: piece.title,
        active: true, collapseTimer: null,
        // Carried from the piece itself: wreckage is not standable, so it must
        // never wear the solid-surface treatment that says it is.
        scenery: piece.scenery !== false,
      }, materialState);
      ctx.restore();
    }
  }

  render(state) {
    const zone = getZoneForY(state.player.y);
    const { ctx } = this;
    // Canvas cannot be hidden by the aid stylesheet, so the world renderer has
    // to suppress canvas-drawn zone names itself while the aid mode is active.
    this.world.hideZoneNames = Boolean(
      globalThis.document?.body?.classList?.contains('review-aid-world-only'),
    );
    ctx.clearRect(0, 0, this.width, this.height);
    // The rearrangement owns the whole frame. It is authored in screen space, so
    // it deliberately runs before any camera translation and returns early.
    if (state.phase === 'rearrange' && state.rearrange) {
      const frame = state.rearrange.frame();
      this.rearrange.draw(ctx, frame, this.width, this.height, state.time);
      this.rearrange.drawPlayer(ctx, this.character, frame, state.player, state.time);
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      return;
    }
    if (state.phase === 'ending' && state.ending) {
      this.ending.draw(ctx, state.ending, this.width, this.height, state.player);
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      return;
    }
    // Act 4's playable fake update. Scenic world, then flat system chrome on top.
    if (state.phase === 'update' && state.slice) {
      this.slice.drawWorld(ctx, state, this.width, this.height);
      ctx.save();
      ctx.translate(-(Number(state.cameraX) || 0), 0);
      if (state.player.attackTimer > 0) this.effects.drawAttackArc(ctx, state.player, 1 - state.player.attackTimer / 0.22);
      this.act4Character.draw(ctx, state.player, state.sliceTime ?? 0, 9999, true);
      // Drawn after the ZIP so the pack passes in front of it as it is lifted on.
      if (state.packIntro) this.slice.drawPackDrop(ctx, state.packIntro);
      this.effects.drawLostStars(ctx, state.lostStars);
      ctx.restore();
      this.slice.drawUi(ctx, state, this.width, this.height);
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      return;
    }
    if (state.phase === 'prologue' && state.coldOpen) {
      this.coldOpen.draw(ctx, state.coldOpen, this.width, this.height, state.time ?? 0);
      const scene = state.coldOpen;
      // Both branches drew the same thing; the scripted/interactive split is
      // kept because the scene poses the player differently, not the renderer.
      this.act4Character.draw(ctx, state.player, state.time ?? 0, 9999, true);
      if (state.updateNotesTimer > 0) {
        this.coldOpen.drawUpdateNotes(ctx, this.width, this.height, 1 - state.updateNotesTimer / 3.4);
      }
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      // The cinematic layer sits over everything, including the texture pass.
      this.storyMode.drawBars(ctx, state.letterbox, this.width, this.height);
      this.storyMode.drawCard(ctx, state.cards, this.width, this.height);
      return;
    }
    // Act 4 is a fixed arena drawn in screen space: no camera translation at all.
    if (state.phase === 'boss' && state.arena) {
      ctx.fillStyle = '#12100a';
      ctx.fillRect(0, 0, this.width, this.height);
      // Screen shake on the Star Burst. Suppressed by the reduced-motion
      // setting, which zeroes the timer at source rather than here.
      const shake = Number(state.burstShake) || 0;
      ctx.save();
      if (shake > 0) {
        const power = shake * 26;
        ctx.translate(Math.sin(shake * 71) * power, Math.cos(shake * 53) * power * 0.6);
      }
      this.boss.drawArena(ctx, state, this.width, this.height);
      if (state.player.attackTimer > 0) this.effects.drawAttackArc(ctx, state.player, 1 - state.player.attackTimer / 0.22);
      this.act4Character.draw(ctx, state.player, state.bossTime ?? 0, 999, true);
      // The disc is the boss fight's ranged verb and the only thing that breaks
      // the shield. It was never drawn here, so a thrown disc was invisible.
      this.effects.drawBoomerang(ctx, state.boomerang);
      this.boss.drawAxeBubble(ctx, state);
      this.effects.drawRatingPips(ctx, state.player, state.player.ratings, state.bossTime ?? 0);
      this.effects.drawLostStars(ctx, state.lostStars);
      ctx.restore();
      // The entrance replaces the HUD: a rival being introduced as a character
      // does not share the frame with its own health bar.
      if (state.bossIntro) {
        this.storyMode.drawBossEntrance(
          ctx, state.arena.boss, BOSS_INTRO_SECONDS - state.bossIntro.seconds,
          BOSS_REVEAL_AT, this.width, this.height,
        );
      } else {
        this.boss.drawHud(ctx, state, this.width);
      }
      // The romance subplot, walking back in after the fight. Drawn in arena
      // space with the same renderer Act 2 used, so it is recognisably the thing
      // that followed the player around ten minutes ago.
      if (state.vnReunion) {
        this.companion.draw(ctx, state.vnReunion.companion);
        const bubbles = state.vnReunion.bubbles;
        if (bubbles?.companion) this.boss.drawBubbleAt(ctx, bubbles.companion, 830, 372);
        if (bubbles?.zip) {
          this.boss.drawBubbleAt(ctx, bubbles.zip, state.player.x + 33, state.player.y - 34);
        }
      }
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      this.storyMode.drawBars(ctx, state.letterbox, this.width, this.height);
      // The quick-time prompt sits inside the bars, above the cards.
      if (state.cinematicMoment) {
        this.storyMode.drawCinematicMoment(
          ctx, state.cinematicMoment,
          promptProgress(state.cinematicMoment), clashProgress(state.cinematicMoment),
          this.width, this.height, state.settings?.reducedMotion === true,
          state.inputMethod,
        );
      }
      this.storyMode.drawCard(ctx, state.cards, this.width, this.height);
      return;
    }
    this.effects.drawBackground(ctx, zone, state, this.width, this.height);
    ctx.save();
    // cameraX stays 0 for the vertical climb and descent. The side-scrolling
    // feed sets it, and culling widens to match so off-screen geometry to the
    // left and right is skipped the same way it is above and below.
    const cameraX = Number(state.cameraX) || 0;
    ctx.translate(-cameraX, -state.cameraY);
    if (state.phase === 'feed') {
      // Act 2's wreckage, behind the level it was rebuilt into. Scenery only:
      // this list is never consulted for collision.
      // The endless page the player is running along, behind everything.
      this.effects.drawFeedBackdrop(ctx, state);
      this.drawFeedDebris(ctx, state, 'back');
      // The feed owns its own geometry; none of the vertical world applies.
      this.effects.drawFeed(ctx, state);
      // Act 3's platforms go through the shared material renderer so they carry
      // the same paper and the same standable-surface treatment as the climb.
      for (const platform of state.feed.platforms) {
        const px = platform.runtimeX ?? platform.x;
        if (px + platform.width < cameraX - 260 || px > cameraX + this.width + 260) continue;
        // A cleared gate is gone from the world.
        if (platform.gateGroup && state.feedGateOpen?.(platform.gateGroup)) continue;
        this.world.drawPlatform(ctx, platform, state);
      }
      const pressure = 999;
      if (state.player.attackTimer > 0) this.effects.drawAttackArc(ctx, state.player, 1 - state.player.attackTimer / 0.22);
      // Act 3 races a ghost too, drawn behind the live character.
      if (state.ghostPlayback) this.drawGhost(ctx, state.ghostPlayback, state.feedTime ?? 0, false);
      this.character.draw(ctx, state.player, state.feedTime ?? 0, pressure, true);
      this.effects.drawRatingPips(ctx, state.player, state.player.ratings, state.feedTime ?? 0);
      this.effects.drawLostStars(ctx, state.lostStars);
      // A few pieces rest in front of the player, so the wreckage has depth
      // rather than reading as a flat backdrop.
      this.drawFeedDebris(ctx, state, 'front');
      ctx.restore();
      this.effects.drawTexture(ctx, zone, this.width, this.height);
      return;
    }
    this.zones.draw(ctx, zone, state);
    const minY = state.cameraY - 260;
    const maxY = state.cameraY + this.height + 260;
    const minX = cameraX - 260;
    const maxX = cameraX + this.width + 260;
    const offscreen = (x, y) => y < minY || y > maxY || (cameraX !== 0 && (x < minX - 400 || x > maxX));
    for (const platform of state.level.platforms) {
      const y = platform.runtimeY ?? platform.y;
      const x = platform.runtimeX ?? platform.x;
      if (offscreen(x + platform.width, y)) continue;
      if (state.phase === 'voting' && platform.active === false && platform.votingReassemblyTimer != null) {
        ctx.save();
        ctx.globalAlpha = 0.18 + Math.max(0, 1 - platform.votingReassemblyTimer / 6) * 0.28;
        ctx.setLineDash([8, 7]);
        this.world.drawPlatform(ctx, { ...platform, active: true }, state);
        ctx.setLineDash([]);
        ctx.restore();
      } else this.world.drawPlatform(ctx, platform, state);
    }
    const activeStarPhase = state.phase === 'voting' ? 'voting' : 'climb';
    for (const star of state.level.stars) {
      const y = star.runtimeY ?? star.y;
      if (!star.collected && star.runPhase === activeStarPhase && y >= minY && y <= maxY) this.effects.drawStar(ctx, star, state.phase === 'voting' ? state.votingTime : state.time, zone.accent);
    }
    for (const hazard of state.level.hazards) {
      const y = hazard.runtimeY ?? hazard.y;
      if (y >= minY && y <= maxY) this.effects.drawHazard(ctx, hazard);
    }
    if (state.phase === 'voting') {
      // Rival submissions only exist during the descent.
      for (const rival of state.level.contestants ?? []) {
        if (rival.defeated) continue;
        const y = rival.runtimeY ?? rival.y;
        if (y >= minY && y <= maxY) this.effects.drawContestant(ctx, rival, state.votingTime, zone.accent);
      }
      if (state.recount?.y >= minY - 900 && state.recount?.y <= maxY + 100) this.effects.drawRecount(ctx, state);
    } else if (state.flood.y >= minY - 100 && state.flood.y <= maxY + 900) this.effects.drawFlood(ctx, state);
    if (state.ghostPlayback) this.drawGhost(ctx, state.ghostPlayback, state.time, true);
    const pressureDistance = state.phase === 'voting' ? state.player.y - (state.recount?.y ?? -9999) : state.flood.y - state.player.y;
    const worldTime = state.phase === 'voting' ? state.votingTime : state.time;
    // Behind the player, for the same reason the attack arc is: the ZIP has to
    // stay the easiest thing on screen to find.
    this.companion.draw(ctx, state.companion?.snapshot() ?? null);
    // Behind the player so the swing does not obscure the character.
    if (state.player.attackTimer > 0) {
      this.effects.drawAttackArc(ctx, state.player, 1 - state.player.attackTimer / 0.22);
    }
    this.character.draw(ctx, state.player, worldTime, pressureDistance, Boolean(state.saves?.state?.game?.completions));
    if (state.phase === 'voting' && state.combatUnlockBubbleSeconds > 0) {
      this.effects.drawPlayerSpeechBubble(ctx, state.player, 'I can attack now!');
    }
    // Health where the player is actually looking, rather than only in the HUD.
    this.effects.drawRatingPips(ctx, state.player, state.player.ratings, worldTime);
    this.effects.drawLostStars(ctx, state.lostStars);
    ctx.restore();
    this.effects.drawRankEdge(ctx, this.height, state.phase === 'voting' ? 'DOWN' : 'UP');
    this.effects.drawTexture(ctx, zone, this.width, this.height);
  }
}
