const KEY_ACTIONS = new Map([
  ['ArrowUp', 'jump'], ['KeyW', 'jump'], ['Space', 'jump'],
  ['ArrowDown', 'down'], ['KeyS', 'down'],
  ['ArrowLeft', 'left'], ['KeyA', 'left'],
  ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['Enter', 'confirm'],
  ['ShiftLeft', 'dash'], ['ShiftRight', 'dash'], ['KeyX', 'dash'],
  ['KeyE', 'interact'], ['KeyR', 'restart'],
  // Voting Period only: swing at a rival submission.
  ['KeyF', 'attack'], ['KeyJ', 'attack'], ['KeyZ', 'attack'],
  ['Escape', 'back'], ['Backspace', 'back'], ['KeyP', 'pause'],
]);

const GAMEPAD_BUTTON_ACTIONS = new Map([
  [0, 'confirm'], [1, 'back'], [2, 'dash'], [3, 'interact'], [5, 'dash'], [9, 'pause'],
  [4, 'attack'], [7, 'attack'],
  [12, 'jump'], [13, 'down'], [14, 'left'], [15, 'right'],
]);

export class InputManager {
  constructor({ windowRef, events }) {
    this.window = windowRef;
    this.events = events;
    this.heldKeys = new Set();
    this.previousButtons = new Map();
    this.previousAxes = [0, 0];
    this.gamepadJumpHeld = false;
    // On-screen buttons hold exactly like keys do, so the whole game reads one
    // set of accessors and never learns there is a third input method.
    this.touchHold = { left: false, right: false, jump: false };
    this.gamepadAxes = [0, 0];
    this.method = 'keyboard';
    this.started = false;
    this.onKeyDown = (event) => this.handleKeyDown(event);
    this.onKeyUp = (event) => this.heldKeys.delete(event.code);
    this.onPointer = () => this.setMethod('pointer');
    this.onGamepadConnected = () => this.setMethod('gamepad');
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.window.addEventListener('keydown', this.onKeyDown);
    this.window.addEventListener('keyup', this.onKeyUp);
    this.window.addEventListener('pointerdown', this.onPointer);
    this.window.addEventListener('gamepadconnected', this.onGamepadConnected);
  }

  handleKeyDown(event) {
    this.setMethod('keyboard');
    if (!event.target?.matches?.('input, select, textarea')) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    }
    this.heldKeys.add(event.code);
    if (event.repeat) return;
    const action = KEY_ACTIONS.get(event.code) ?? KEY_ACTIONS.get(event.key);
    if (action) this.events.emit('input:action', { action, source: 'keyboard' });
  }

  update() {
    const gamepads = Array.from(this.window.navigator.getGamepads?.() ?? []).filter(Boolean);
    if (!gamepads.length) { this.gamepadAxes = [0, 0]; this.gamepadJumpHeld = false; return; }
    const gamepad = gamepads[0];
    for (const [buttonIndex, action] of GAMEPAD_BUTTON_ACTIONS) {
      const pressed = Boolean(gamepad.buttons[buttonIndex]?.pressed);
      const key = `${gamepad.index}:${buttonIndex}`;
      const previous = this.previousButtons.get(key) ?? false;
      if (pressed && !previous) {
        this.setMethod('gamepad');
        this.events.emit('input:action', { action, source: 'gamepad' });
      }
      this.previousButtons.set(key, pressed);
    }
    // Held state, not just the press edge. `isJumpHeld` drives hold-to-jump in
    // all five acts and was keyboard-only, so a controller player had to tap for
    // every single jump while a keyboard player could hold the button.
    this.gamepadJumpHeld = Boolean(gamepad.buttons[0]?.pressed)
      || Boolean(gamepad.buttons[12]?.pressed)
      || (gamepad.axes[1] ?? 0) < -0.65;
    const x = gamepad.axes[0] ?? 0;
    const y = gamepad.axes[1] ?? 0;
    this.gamepadAxes = [Math.abs(x) > 0.18 ? x : 0, Math.abs(y) > 0.18 ? y : 0];
    this.emitAxisEdge(x, this.previousAxes[0], 'right', 'left');
    this.emitAxisEdge(y, this.previousAxes[1], 'down', 'jump');
    this.previousAxes = [x, y];
  }

  /** Called by the on-screen controls; unused on keyboard and pad. */
  setTouchHold(action, held) {
    if (!(action in this.touchHold)) return;
    this.touchHold[action] = Boolean(held);
    if (held) this.setMethod('touch');
  }

  isJumpHeld() {
    return this.heldKeys.has('Space') || this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW')
      || this.gamepadJumpHeld === true || this.touchHold.jump === true;
  }

  getHorizontal() {
    const keyboard = (this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD') ? 1 : 0)
      - (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA') ? 1 : 0);
    const touch = (this.touchHold.right ? 1 : 0) - (this.touchHold.left ? 1 : 0);
    return keyboard || this.gamepadAxes[0] || touch || 0;
  }

  emitAxisEdge(value, previous, positiveAction, negativeAction) {
    const threshold = 0.65;
    if (value > threshold && previous <= threshold) {
      this.setMethod('gamepad');
      this.events.emit('input:action', { action: positiveAction, source: 'gamepad' });
    } else if (value < -threshold && previous >= -threshold) {
      this.setMethod('gamepad');
      this.events.emit('input:action', { action: negativeAction, source: 'gamepad' });
    }
  }

  setMethod(method) {
    if (this.method === method) return;
    this.method = method;
    this.events.emit('input:method', { method });
  }
}
