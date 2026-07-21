import { vnOutcome } from './VisualNovelOutcomes.js';

// The thing you are dating is another game submission.
//
// It has no hitbox, no collision, and no pathfinding: it eases toward a point
// behind the player and bobs. That is deliberately the cheapest possible
// implementation, because the character does not need to be good at moving. It
// needs to be visibly present while the level quotes your answer back at you,
// and then it needs to be left behind at the Trend District border.
//
// Reactions are the whole performance budget. Each variation reacts to the same
// authored beats with its own single glyph, which is what sells three different
// relationships out of one follow routine.
const REACTION_SECONDS = 1.9;
const LEAVE_SECONDS = 1.4;

// Landing on these platforms is a scripted beat. The ids are the same in all
// three variations because only the platform text changes, never the layout.
const REACTION_PLATFORMS = new Set([
  'vn-choice-left', 'vn-choice-right', 'vn-dialogue-b', 'vn-skip', 'vn-text-bridge',
]);

export class VnCompanion {
  constructor(choice, x, y) {
    const outcome = vnOutcome(choice);
    this.spec = outcome?.companion ?? null;
    this.choice = choice;
    this.x = x;
    this.y = y;
    this.time = 0;
    this.reaction = null;
    this.reactionTimer = 0;
    // Rises into frame rather than popping in, so the spawn reads as an arrival.
    this.spawnTimer = 0.6;
    this.leaveTimer = 0;
    this.gone = false;
    this.flung = 0;
  }

  get active() { return Boolean(this.spec) && !this.gone; }

  // Fades out and then reports itself finished. Called when the player crosses
  // into Trend District: the relationship is resolved by a zone transition.
  leave() {
    if (this.leaveTimer > 0 || this.gone) return;
    this.leaveTimer = LEAVE_SECONDS;
    this.reaction = this.choice === 'love' ? '?' : this.choice === 'average' ? '+0.0' : '';
    this.reactionTimer = LEAVE_SECONDS;
  }

  react(platformId) {
    if (!this.active || !REACTION_PLATFORMS.has(platformId)) return;
    this.reaction = this.spec.reaction;
    this.reactionTimer = REACTION_SECONDS;
    // The skip pad launches the player. The companion gets dragged along, which
    // is funnier than letting it politely follow.
    if (platformId === 'vn-skip') this.flung = 1;
  }

  update(delta, player) {
    if (!this.active) return;
    this.time += delta;
    this.spawnTimer = Math.max(0, this.spawnTimer - delta);
    this.reactionTimer = Math.max(0, this.reactionTimer - delta);
    if (this.reactionTimer === 0) this.reaction = null;
    this.flung = Math.max(0, this.flung - delta * 1.6);
    if (this.leaveTimer > 0) {
      this.leaveTimer -= delta;
      if (this.leaveTimer <= 0) { this.gone = true; return; }
    }

    // Trails behind the player rather than sitting on top of them, so the ZIP
    // stays the thing the eye finds first.
    const distance = this.spec.followDistance;
    const targetX = player.x + player.width / 2 - player.facing * distance;
    const targetY = player.y + player.height / 2 - 26 - this.flung * 120;
    // Horizontal catch-up is faster than vertical, which makes it hop after the
    // player on a climb instead of drifting diagonally through the geometry.
    this.x += (targetX - this.x) * Math.min(1, delta * 3.4);
    this.y += (targetY - this.y) * Math.min(1, delta * 2.6);
  }

  // Everything the renderer needs, with no reach back into the session.
  snapshot() {
    if (!this.active) return null;
    const bob = Math.sin(this.time * 3.1) * 5;
    return {
      x: this.x,
      y: this.y + bob + (1 - Math.min(1, (0.6 - this.spawnTimer) / 0.6)) * 90,
      spec: this.spec,
      choice: this.choice,
      time: this.time,
      reaction: this.reaction,
      reactionFade: Math.min(1, this.reactionTimer / 0.4),
      alpha: this.leaveTimer > 0 ? Math.max(0, this.leaveTimer / LEAVE_SECONDS) : 1 - this.spawnTimer / 0.6 * 0.35,
    };
  }
}
