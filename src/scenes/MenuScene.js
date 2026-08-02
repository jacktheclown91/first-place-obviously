export class MenuScene {
  constructor({ ui, saves, events = null }) {
    this.ui = ui;
    this.saves = saves;
    this.events = events;
  }

  async enter() {
    const lastSave = this.saves.load();
    this.ui.showMenu({ hasSave: Boolean(lastSave), lastSave });
    // The title screen was silent. Audio cannot start before a user gesture, so
    // this only records the selection; playback begins at the first unlock.
    this.events?.emit('audio:zone', { zone: 'menu' });
  }
}
