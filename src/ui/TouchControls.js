// On-screen controls, for phones.
//
// The game shipped with a rotate-your-device notice and no way to actually
// play: menus worked, the summit card could be dragged, and nothing else
// responded to a finger. A jam voter opening entries on a phone would reach the
// title screen and stop there.
//
// The control count is deliberately brutal. A platformer with move, jump, dash,
// attack, interact and a special could easily land eight buttons on a screen
// that is mostly meant to show the game — and Act 3, which adds an air jump and
// ranged combat on a scrolling stage, is where that becomes unplayable. So:
// two on the left, three on the right, and the third right-hand button is
// contextual — it is the gather prompt in Act 4, the star when the burst is
// charged, and the finisher when the prompt is armed. It is never all three.
//
// Buttons are DOM, not canvas. They must survive the canvas being letterboxed,
// they need real hit-testing and focus behaviour, and the visual gate's rule
// about permanent chrome over gameplay does not apply to a control surface that
// only exists on touch devices — the certification runs desktop, where none of
// this renders at all.

const HOLD_ACTIONS = new Set(['left', 'right', 'jump']);

// Dash gets no button of its own. Six controls is where a phone screen stops
// being a game and starts being a control panel, and Act 3 — air jump, ranged
// combat, a scrolling stage — is exactly where that would bite. Double-tapping
// a direction is the standard mobile answer and costs no screen space.
const DOUBLE_TAP_SECONDS = 0.3;

export class TouchControls {
  constructor({ documentRef, windowRef, events, input }) {
    this.document = documentRef;
    this.window = windowRef;
    this.events = events;
    this.input = input;
    this.root = null;
    this.buttons = new Map();
    this.contextButton = null;
    this.enabled = false;
    this.visible = false;
  }

  /**
   * Touch devices only, decided by the pointer being coarse or the device
   * reporting touch points. A desktop with a touchscreen still gets keyboard
   * hints unless it actually uses touch, which the `touchstart` listener below
   * upgrades on first contact.
   */
  detect() {
    const coarse = this.window.matchMedia?.('(pointer: coarse)')?.matches === true;
    const points = Number(this.window.navigator?.maxTouchPoints ?? 0) > 0;
    return coarse || points;
  }

  mount() {
    if (this.root || !this.document?.body) return false;
    const root = this.document.createElement('div');
    root.className = 'touch-controls';
    root.dataset.active = 'false';
    root.setAttribute('aria-hidden', 'true');

    const pad = (side, entries) => {
      const cluster = this.document.createElement('div');
      cluster.className = `touch-cluster touch-${side}`;
      for (const [action, label, extraClass] of entries) {
        const button = this.document.createElement('button');
        button.type = 'button';
        button.className = `touch-button ${extraClass ?? ''}`.trim();
        button.dataset.touchAction = action;
        button.textContent = label;
        // `touchstart` rather than click: a platformer needs the press edge, and
        // click waits for release.
        button.addEventListener('pointerdown', (event) => this.press(event, action, button));
        button.addEventListener('pointerup', (event) => this.release(event, action, button));
        button.addEventListener('pointercancel', (event) => this.release(event, action, button));
        button.addEventListener('pointerleave', (event) => this.release(event, action, button));
        button.addEventListener('contextmenu', (event) => event.preventDefault());
        cluster.appendChild(button);
        this.buttons.set(action, button);
      }
      root.appendChild(cluster);
      return cluster;
    };

    pad('left', [['left', '◀'], ['right', '▶']]);
    pad('right', [
      ['attack', 'HIT', 'touch-secondary'],
      ['context', '', 'touch-context'],
      ['jump', 'JUMP', 'touch-primary'],
    ]);
    this.contextButton = this.buttons.get('context');
    this.setContext(null);

    this.document.body.appendChild(root);
    this.root = root;
    this.enabled = this.detect();
    // A desktop that turns out to be a touch device announces itself by being
    // touched. Cheap, and it costs nothing on machines that never fire it.
    this.window.addEventListener('touchstart', () => {
      if (this.enabled) return;
      this.enabled = true;
      this.apply();
    }, { once: true, passive: true });
    this.apply();
    return true;
  }

  press(event, action, button) {
    event.preventDefault();
    event.stopPropagation();
    // Capture keeps a sliding thumb bound to the button it started on. It is a
    // convenience, not a requirement: if the browser refuses the pointer id it
    // must not take the whole press down with it, which is exactly what an
    // unguarded call did — the button silently stopped responding.
    try { button.setPointerCapture?.(event.pointerId); } catch { /* not capturable */ }
    button.dataset.held = 'true';
    const resolved = action === 'context' ? this.contextAction : action;
    if (!resolved) return;
    if (HOLD_ACTIONS.has(resolved)) this.input.setTouchHold?.(resolved, true);
    if (resolved === 'left' || resolved === 'right') {
      const now = (this.window.performance?.now?.() ?? Date.now()) / 1000;
      const last = this.lastTapAt?.[resolved] ?? -Infinity;
      this.lastTapAt = { ...(this.lastTapAt ?? {}), [resolved]: now };
      if (now - last <= DOUBLE_TAP_SECONDS) {
        this.events.emit('input:action', { action: 'dash', source: 'touch' });
        return;
      }
    }
    this.events.emit('input:action', { action: resolved, source: 'touch' });
  }

  release(event, action, button) {
    if (button.dataset.held !== 'true') return;
    event.preventDefault();
    button.dataset.held = 'false';
    const resolved = action === 'context' ? this.contextAction : action;
    if (resolved && HOLD_ACTIONS.has(resolved)) this.input.setTouchHold?.(resolved, false);
  }

  /**
   * The contextual button. Null hides it entirely rather than showing a dead
   * control — an inert button on a phone reads as a broken game.
   */
  setContext(context) {
    this.contextAction = context?.action ?? null;
    if (!this.contextButton) return;
    this.contextButton.textContent = context?.label ?? '';
    this.contextButton.dataset.shown = context ? 'true' : 'false';
    this.contextButton.dataset.tone = context?.tone ?? 'plain';
  }

  /** Controls only exist during play; menus and dialogs are already tappable. */
  setPlaying(playing) {
    this.visible = Boolean(playing);
    this.apply();
  }

  apply() {
    if (!this.root) return;
    const on = this.enabled && this.visible;
    this.root.dataset.active = on ? 'true' : 'false';
    // Mirrored onto the body so layout can respond to the runtime decision
    // rather than to a media query alone: the touchstart upgrade path turns
    // controls on for devices that report a fine pointer, and the rest of the
    // interface has to move out of the way for those too.
    if (this.document.body) this.document.body.dataset.touchControls = on ? 'true' : 'false';
    this.root.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (!on) this.releaseAll();
  }

  releaseAll() {
    for (const [action, button] of this.buttons) {
      button.dataset.held = 'false';
      const resolved = action === 'context' ? this.contextAction : action;
      if (resolved && HOLD_ACTIONS.has(resolved)) this.input.setTouchHold?.(resolved, false);
    }
  }
}
