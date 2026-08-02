export class RatingsRecount {
  constructor(startY, { speed = 175 } = {}) {
    this.speed = speed;
    this.y = startY - 560;
    this.active = true;
  }

  update(delta) {
    if (!this.active) return;
    this.y += this.speed * delta;
  }

  // Distance the bar is pushed back above a point. The generous default is for
  // starting a fresh section; being caught uses a much tighter value, because a
  // full reset made deliberately taking a hit the cheapest way to clear pressure.
  resetAbove(checkpointY, distance = 620) {
    this.y = checkpointY - Math.max(0, distance);
  }
}
