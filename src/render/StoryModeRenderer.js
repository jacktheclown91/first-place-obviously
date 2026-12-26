// Act 4's cinematic framing: letterbox bars and title cards.
//
// Drawn last, over everything, because that is what the framing is — the game
// putting a prestige narrative layer on top of itself without changing anything
// underneath.
//
// Flat fills and hard edges only. No gradient on the bars, no glow on the cards,
// no drop shadow softening: `AI_TELL_SCAN.md` rejects a pass that uses those as
// proof of polish, and a genre parody is not an exemption. The bars are solid
// black rectangles and the cards are the same warm paper the rest of the game
// prints on.

import { qtePrompt, QTE_CLASH } from '../game/CinematicMoment.js';
import { clamp01, smooth } from '../game/MathUtils.js';

const BAR_COLOUR = '#080b0d';

export class StoryModeRenderer {
  /**
   * The bars.
   *
   * Height comes from the Letterbox, which is driven by whoever holds control
   * rather than by a timeline — so this draws nothing at all during live play,
   * which is the entire reason the bars are allowed to exist.
   */
  drawBars(ctx, letterbox, width, height) {
    const bar = letterbox.height(height);
    if (bar <= 0) return;
    ctx.save();
    ctx.fillStyle = BAR_COLOUR;
    ctx.fillRect(0, 0, width, bar);
    ctx.fillRect(0, height - bar, width, bar);
    ctx.restore();
  }

  /**
   * Title cards.
   *
   * Three kinds, all on the same slab so the game reads as having one card
   * system rather than a bespoke treatment per joke:
   *  - `system`   the flat update-toast chrome, reused for the genre change
   *  - `chapter`  a number and a title, played completely straight
   *  - `phase`    a thin strip during live combat, which must not block the fight
   */
  drawCard(ctx, cards, width, height) {
    const card = cards.current;
    if (!card) return;

    // Fade in over the first fifth, hold, fade out over the last fifth.
    const t = cards.progress;
    const alpha = Math.min(1, Math.min(t / 0.2, (1 - t) / 0.2) * 1.6);
    if (alpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = 'center';

    if (card.kind === 'phase') {
      // Kept to a strip near the top: the fight is live underneath this and the
      // card must not sit over the arena floor where the player is working.
      const y = Math.round(height * 0.17);
      this.drawCardSlab(ctx, card.text, y - 24, {
        accent: '#c9a94e', padX: 56, h: 40, width, textY: y + 3,
        font: '1000 20px ui-monospace, Consolas, Menlo, monospace',
        bg: 'rgba(8,11,13,.86)', textFill: '#e8dcc0',
      });
      ctx.restore();
      return;
    }

    if (card.kind === 'chapter') {
      const cy = Math.round(height * 0.46);
      ctx.fillStyle = '#c9a94e';
      ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
      ctx.fillText(card.number, width / 2, cy - 30);
      ctx.fillStyle = '#f1eadb';
      ctx.font = '1000 40px ui-monospace, Consolas, Menlo, monospace';
      ctx.fillText(card.text, width / 2, cy + 14);
      // A single rule under the title. One line, not a frame: a boxed chapter
      // card reads as a UI panel, which is the note this act keeps failing.
      const ruleWidth = Math.min(width - 120, ctx.measureText(card.text).width + 80);
      ctx.strokeStyle = '#c9a94e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((width - ruleWidth) / 2, cy + 36);
      ctx.lineTo((width + ruleWidth) / 2, cy + 36);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // System announcement.
    const cy = Math.round(height * 0.44);
    this.drawCardSlab(ctx, card.text, cy - 30, {
      accent: '#63c4d5', padX: 72, h: 56, width, textY: cy + 6,
      font: '1000 26px ui-monospace, Consolas, Menlo, monospace', textFill: '#dff1f5',
    });
    ctx.restore();
  }


  /**
   * The shared slab behind every centered card: dark box, accent border,
   * centered text. The three callers differ only in size, accent and font —
   * which is the point, since this file's own header promises "one card system
   * rather than a bespoke treatment per joke".
   *
   * `cachedWidth` lets a caller whose text is a compile-time constant skip the
   * per-frame measureText. Returns the box geometry so callers can hang extras
   * (the quick-time timer bar) off it.
   */
  drawCardSlab(ctx, text, boxY, options) {
    const {
      accent, padX, h, font, width,
      bg = 'rgba(8,11,13,.9)', textFill = '#f1eadb',
      lineWidth = 2, textY, cachedWidth = null,
    } = options;
    ctx.font = font;
    const w = cachedWidth ?? ctx.measureText(text).width + padX;
    const x = (width - w) / 2;
    ctx.fillStyle = bg;
    ctx.fillRect(x, boxY, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, boxY, w, h);
    ctx.fillStyle = textFill;
    ctx.fillText(text, width / 2, textY);
    return { x, y: boxY, w, h };
  }

  /**
   * The quick-time prompt, and the clash that follows it.
   *
   * The timer ring is honest — it really does run out — but running out resolves
   * the moment exactly as pressing does. It is there because a prompt with no
   * visible deadline reads as a menu, and the gag needs the player to believe
   * for four seconds that this matters.
   */
  drawCinematicMoment(ctx, moment, promptProgress, clashProgress, width, height, reducedMotion = false, inputMethod = 'keyboard') {
    ctx.save();
    ctx.textAlign = 'center';

    if (moment.stage === 'waiting') {
      const cy = Math.round(height * 0.44);
      // Constant prompt string: measured once, not per frame.
      ctx.font = '1000 26px ui-monospace, Consolas, Menlo, monospace';
      // Keyed on the label: the width cache used to be a bare ??= against one
      // constant string, which would have frozen the first method's width for
      // the session once the text stopped being constant.
      const prompt = qtePrompt(inputMethod);
      this.qtePromptWidths ??= new Map();
      if (!this.qtePromptWidths.has(prompt)) this.qtePromptWidths.set(prompt, ctx.measureText(prompt).width + 88);
      const { w } = this.drawCardSlab(ctx, prompt, cy - 38, {
        accent: '#e05a6a', padX: 88, h: 76, width, textY: cy - 2, lineWidth: 3,
        font: '1000 26px ui-monospace, Consolas, Menlo, monospace', bg: 'rgba(8,11,13,.92)',
        cachedWidth: this.qtePromptWidths.get(prompt),
      });

      // Deadline as a draining bar rather than a ring: a flat bar matches the
      // rest of the game's chrome, and an arc here reads as a loading spinner.
      const barWidth = w - 56;
      const remaining = 1 - promptProgress;
      ctx.fillStyle = '#3a424a';
      ctx.fillRect((width - barWidth) / 2, cy + 16, barWidth, 8);
      ctx.fillStyle = '#e05a6a';
      ctx.fillRect((width - barWidth) / 2, cy + 16, barWidth * remaining, 8);
      ctx.restore();
      return;
    }

    // The clash. A hard white flash that falls away fast, then the label.
    const t = clashProgress;
    if (t < 0.3) {
      // Same rule as the burst flash: the clash still reads, it just cannot
      // strobe a full-contrast screen at somebody who asked it not to.
      ctx.globalAlpha = (1 - t / 0.3) * (reducedMotion ? 0.14 : 0.75);
      ctx.fillStyle = '#f4ecd8';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    const cy = Math.round(height * 0.44);
    ctx.globalAlpha = Math.min(1, Math.min(t / 0.15, (1 - t) / 0.25) * 1.6);
    ctx.fillStyle = '#f1eadb';
    ctx.font = '1000 46px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(QTE_CLASH, width / 2, cy);
    // Named differently depending on whether anybody actually pressed, because
    // the game noticing is funnier than the game not noticing.
    ctx.fillStyle = '#c9a94e';
    ctx.font = '1000 15px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(moment.pressed ? 'EXECUTED FLAWLESSLY' : 'EXECUTED ANYWAY', width / 2, cy + 30);
    ctx.restore();
  }

  /**
   * The boss entrance.
   *
   * Shadow first, rising into the light, then the name. Drawn as a flat silhouette
   * of the boss's own footprint rather than a separate illustration, so the shape
   * the player is about to fight is the shape they were just introduced to.
   */
  drawBossEntrance(ctx, boss, elapsed, revealAt, width, height) {
    const rise = clamp01(elapsed / revealAt);
    const eased = smooth(rise);

    ctx.save();
    // The silhouette climbs into frame from below.
    const y = boss.y + (1 - eased) * 220;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#0d1013';
    ctx.fillRect(boss.x, y, boss.width, boss.height);
    ctx.restore();

    if (elapsed < revealAt) return;

    // The name, once it is standing.
    const t = Math.min(1, (elapsed - revealAt) / 0.5);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e05a6a';
    ctx.font = '1000 14px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText('BOSS ENCOUNTER', width / 2, height * 0.63);
    ctx.fillStyle = '#f1eadb';
    ctx.font = '1000 34px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText(`${boss.name}.zip`, width / 2, height * 0.71);
    ctx.fillStyle = '#c9a94e';
    ctx.font = '1000 16px ui-monospace, Consolas, Menlo, monospace';
    ctx.fillText('“THE ACTUALLY FINISHED ONE”', width / 2, height * 0.77);
    ctx.restore();
  }
}
