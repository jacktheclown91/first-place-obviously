export class SubmissionFlood {
  constructor(startY) { this.y = startY + 440; this.speed = 38; this.baseline = 38; this.idleBoost = false; }
  update(delta, playerY, checkpointY, idleBoost = false) {
    this.idleBoost = idleBoost;
    const belowCheckpoint = playerY > checkpointY + 160;
    const factor = idleBoost ? 1.35 : (belowCheckpoint ? 0.8 : 1);
    this.speed = this.baseline * factor;
    this.y -= this.speed * delta;
  }
  resetBelow(y) { this.y = Math.max(this.y, y + 900); }
}
