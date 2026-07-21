export class SceneManager {
  constructor({ events }) {
    this.events = events;
    this.factories = new Map();
    this.current = null;
    this.currentName = null;
  }

  register(name, factory) {
    if (this.factories.has(name)) throw new Error(`Scene already registered: ${name}`);
    this.factories.set(name, factory);
  }

  async go(name, payload = {}) {
    const factory = this.factories.get(name);
    if (!factory) throw new Error(`Unknown scene: ${name}`);

    if (this.current?.exit) await this.current.exit();
    const nextScene = factory();
    this.current = nextScene;
    this.currentName = name;
    if (nextScene.enter) await nextScene.enter(payload);
    this.events.emit('scene:changed', { name });
  }

  update(deltaSeconds) {
    this.current?.update?.(deltaSeconds);
  }
}
