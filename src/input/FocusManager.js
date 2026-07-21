export class FocusManager {
  constructor({ documentRef, events }) {
    this.document = documentRef;
    this.events = events;
    this.unsubscribe = null;
  }

  start() {
    if (this.unsubscribe) return;
    this.unsubscribe = this.events.on('input:action', ({ action, source }) => {
      if (source !== 'gamepad') return;
      const runtimeActive = Boolean(this.document.querySelector('[data-screen="runtime"]'));
      const overlayOpen = Boolean(this.document.querySelector('#overlay-root:not(:empty)'));
      if (runtimeActive && !overlayOpen) return;
      if (action === 'jump' || action === 'left') this.move(-1);
      if (action === 'down' || action === 'right') this.move(1);
      if (action === 'confirm') this.activate();
    });
  }

  getFocusable() {
    const scope = this.document.querySelector('#overlay-root:not(:empty)') ?? this.document.querySelector('#screen-root');
    return Array.from(scope?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]') ?? [])
      .filter((element) => !element.classList.contains('hidden') && element.offsetParent !== null);
  }

  move(direction) {
    const focusable = this.getFocusable();
    if (!focusable.length) return;
    const currentIndex = focusable.indexOf(this.document.activeElement);
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + direction + focusable.length) % focusable.length;
    focusable[nextIndex].focus();
  }

  activate() {
    const active = this.document.activeElement;
    if (active instanceof this.document.defaultView.HTMLButtonElement) active.click();
  }
}
