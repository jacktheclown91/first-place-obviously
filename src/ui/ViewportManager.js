const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;

export class ViewportManager {
  constructor({ documentRef, windowRef, onChange }) {
    this.document = documentRef;
    this.window = windowRef;
    this.onChange = onChange;
    this.stage = null;
    this.shell = null;
    this.allowPortrait = false;
    this.state = null;
    this.handleResize = () => this.update();
  }

  start() {
    this.stage = this.document.querySelector('#game-stage');
    this.shell = this.document.querySelector('#viewport-shell');
    this.window.addEventListener('resize', this.handleResize, { passive: true });
    this.window.addEventListener('orientationchange', this.handleResize, { passive: true });
    this.document.addEventListener('fullscreenchange', this.handleResize);
    this.update();
  }

  update() {
    const width = Math.max(1, this.window.innerWidth);
    const height = Math.max(1, this.window.innerHeight);
    const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    const renderedWidth = DESIGN_WIDTH * scale;
    const renderedHeight = DESIGN_HEIGHT * scale;
    const portrait = width < 620 && height > width * 1.12;
    const horizontalInset = Math.max(0, (width - renderedWidth) / 2);
    const verticalInset = Math.max(0, (height - renderedHeight) / 2);
    const letterbox = verticalInset >= 28 ? 'vertical' : horizontalInset >= 28 ? 'horizontal' : 'none';
    const supported = !portrait || this.allowPortrait;
    this.stage?.style.setProperty('--stage-scale', String(scale));
    this.document.documentElement.style.setProperty('--stage-scale', String(scale));
    if (this.shell) this.shell.dataset.letterbox = letterbox;
    this.document.body.dataset.viewportMode = portrait ? 'portrait' : 'landscape';
    this.document.body.dataset.viewportSupported = String(supported);
    this.state = { width, height, scale, renderedWidth, renderedHeight, horizontalInset, verticalInset, letterbox, portrait, supported, designWidth: DESIGN_WIDTH, designHeight: DESIGN_HEIGHT };
    this.onChange?.(this.state);
  }

  canPlay() { return Boolean(this.state?.supported); }

  proceedInPortrait() {
    this.allowPortrait = true;
    this.update();
  }

  resetPortraitOverride() {
    this.allowPortrait = false;
    this.update();
  }

  snapshot() { return this.state ? { ...this.state } : null; }

  destroy() {
    this.window.removeEventListener('resize', this.handleResize);
    this.window.removeEventListener('orientationchange', this.handleResize);
    this.document.removeEventListener('fullscreenchange', this.handleResize);
  }
}
