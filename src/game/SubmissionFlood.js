// The Submission Flood: everybody else's game, arriving from underneath.
//
// It used to rise at a flat 38px/s while a player climbs at three times that,
// so after the first few seconds it was thousands of pixels away and stayed
// there. Now it hurries when it has been left behind and eases off as it closes
// in. Stopping always matters, and the last stretch is still slow enough to
// escape once it has actually been seen.
export const FLOOD_NEAR = 300;
export const FLOOD_CATCH_UP_SPEED = 210;
export const FLOOD_CATCH_UP_RANGE = 700;
// How far behind the player the surface may ever be. It starts generous and
// tightens towards the top.
export const FLOOD_LEASH_START = 900;
export const FLOOD_LEASH_END = 560;
export const FLOOD_RESPAWN_GAP = 620;

export class SubmissionFlood {
  constructor(startY, { leashScale = 1 } = {}) {
    this.startY = startY;
    this.y = startY + 440;
    this.speed = 38;
    this.baseline = 38;
    this.idleBoost = false;
    this.leashScale = leashScale;
  }

  leash(playerY) {
    const climbed = Math.max(0, Math.min(1, 1 - playerY / Math.max(1, this.startY)));
    return (FLOOD_LEASH_START + (FLOOD_LEASH_END - FLOOD_LEASH_START) * climbed) * this.leashScale;
  }

  update(delta, playerY, checkpointY, idleBoost = false) {
    this.idleBoost = idleBoost;
    const belowCheckpoint = playerY > checkpointY + 160;
    const factor = idleBoost ? 1.35 : (belowCheckpoint ? 0.8 : 1);
    const gap = this.y - playerY;
    const behind = Math.max(0, Math.min(1, (gap - FLOOD_NEAR) / FLOOD_CATCH_UP_RANGE));
    const urgency = this.baseline / 38;
    this.speed = this.baseline * factor + FLOOD_CATCH_UP_SPEED * urgency * behind;
    this.y -= this.speed * delta;
    this.y = Math.min(this.y, playerY + this.leash(playerY));
  }

  // After a hit the flood gives back enough room to restart the climb, no more.
  resetBelow(y) { this.y = Math.max(this.y, y + FLOOD_RESPAWN_GAP); }
}
