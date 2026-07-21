export class GameLoop {
  constructor({ windowRef, update }) {
    this.window = windowRef;
    this.updateCallback = update;
    this.running = false;
    this.paused = false;
    this.lastTimestamp = 0;
    this.frameHandle = null;
    this.frame = (timestamp) => this.onFrame(timestamp);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = this.window.performance.now();
    this.frameHandle = this.window.requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    if (this.frameHandle !== null) {
      this.window.cancelAnimationFrame(this.frameHandle);
      this.frameHandle = null;
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this.lastTimestamp = this.window.performance.now();
  }

  onFrame(timestamp) {
    if (!this.running) return;
    const deltaSeconds = Math.min((timestamp - this.lastTimestamp) / 1000, 0.4);
    this.lastTimestamp = timestamp;
    if (!this.paused) this.updateCallback(deltaSeconds);
    this.frameHandle = this.window.requestAnimationFrame(this.frame);
  }
}
