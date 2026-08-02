export class SaveManager {
  constructor({ windowRef, config }) {
    this.window = windowRef;
    this.config = config;
    this.storageKey = `${config.projectId}:save:v${config.saveSchemaVersion}`;
    this.state = null;
  }

  createNew() {
    const now = new Date().toISOString();
    this.state = {
      schemaVersion: this.config.saveSchemaVersion,
      projectId: this.config.projectId,
      createdAt: now,
      updatedAt: now,
      playSeconds: 0,
      scene: 'runtime',
      game: { worldLayoutVersion: 3 },
    };
    this.save();
    return this.snapshot();
  }


  migrate(candidate) {
    if (!candidate?.game || typeof candidate.game !== 'object') return candidate;
    const layoutVersion = Number(candidate.game.worldLayoutVersion ?? 1);
    if (layoutVersion < 2) {
      const shiftedZones = new Set(['trends', 'visual-novel', 'numbers', 'upload']);
      const active = candidate.game.activeRun;
      if (active?.checkpoint && shiftedZones.has(active.zone)) {
        active.checkpoint.y = Number(active.checkpoint.y ?? 0) + 920;
      }
      candidate.game.worldLayoutVersion = 2;
    }
    if (Number(candidate.game.worldLayoutVersion ?? 1) < 3) {
      // Upload was split at y=7100 into Upload Queue and the Thumbnail Review
      // Board. No geometry moved, so stored checkpoints stay valid; only the
      // zone label a run was saved under can now be wrong.
      const active = candidate.game.activeRun;
      if (active?.zone === 'upload' && Number(active.checkpoint?.y ?? Infinity) < 7100) {
        active.zone = 'thumbnails';
      }
      candidate.game.worldLayoutVersion = 3;
    }
    return candidate;
  }

  hasSave() {
    try {
      return this.validate(JSON.parse(this.window.localStorage.getItem(this.storageKey) ?? 'null')).ok;
    } catch {
      return false;
    }
  }

  load() {
    try {
      const candidate = JSON.parse(this.window.localStorage.getItem(this.storageKey) ?? 'null');
      const result = this.validate(candidate);
      if (!result.ok) return null;
      this.state = this.migrate(candidate);
      this.save();
      return this.snapshot();
    } catch (error) {
      console.warn('Local save could not be loaded.', error);
      return null;
    }
  }

  save() {
    if (!this.state) return false;
    this.state.updatedAt = new Date().toISOString();
    // A refused or full storage must not take the run down with it. The player
    // loses persistence for the session, not the session itself — and they are
    // told once rather than on every autosave.
    try {
      this.window.localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      this.writeFailed = false;
      return true;
    } catch (error) {
      if (!this.writeFailed) {
        this.writeFailed = true;
        console.warn('Local save could not be written; records will not persist this session.', error);
      }
      return false;
    }
  }

  addPlayTime(deltaSeconds) {
    if (!this.state) return;
    this.state.playSeconds += Math.max(0, deltaSeconds);
  }

  snapshot() {
    return this.state ? structuredClone(this.state) : null;
  }

  validate(candidate) {
    if (!candidate || typeof candidate !== 'object') return { ok: false, message: 'Save data is empty.' };
    if (candidate.projectId !== this.config.projectId) return { ok: false, message: 'This save belongs to another project.' };
    if (candidate.schemaVersion !== this.config.saveSchemaVersion) return { ok: false, message: 'This save version is not supported.' };
    if (!Number.isFinite(Number(candidate.playSeconds)) || Number(candidate.playSeconds) < 0) return { ok: false, message: 'Play time is invalid.' };
    if (!candidate.game || typeof candidate.game !== 'object' || Array.isArray(candidate.game)) return { ok: false, message: 'Game state is invalid.' };
    return { ok: true, message: 'Save is valid.' };
  }

  exportToFile(documentRef) {
    if (!this.state) return { ok: false, message: 'Start or continue a session before exporting.' };
    this.save();
    const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = documentRef.createElement('a');
    link.href = url;
    link.download = `${this.config.projectId}-save.json`;
    documentRef.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true, message: 'Save exported.' };
  }

  async importFromFile(file) {
    if (!file) return { ok: false, message: 'No save file was selected.' };
    try {
      const candidate = JSON.parse(await file.text());
      const result = this.validate(candidate);
      if (!result.ok) return result;
      this.state = this.migrate(candidate);
      this.save();
      return { ok: true, message: 'Save imported successfully.' };
    } catch (error) {
      console.warn('Save import failed.', error);
      return { ok: false, message: 'The selected file is not a valid save.' };
    }
  }
}
