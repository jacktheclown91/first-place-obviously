const DEFAULTS = Object.freeze({
  masterVolume: 0.8,
  musicVolume: 0.7,
  effectsVolume: 0.8,
  narrationVolume: 0.9,
  reducedMotion: false,
  showRunTimer: true,
  showLocalGhost: true,
  textScale: 1,
});

export class SettingsStore {
  constructor({ windowRef, config }) {
    this.window = windowRef;
    this.storageKey = `${config.projectId}:settings:v1`;
    this.values = { ...DEFAULTS };
  }

  load() {
    try {
      const parsed = JSON.parse(this.window.localStorage.getItem(this.storageKey) ?? 'null');
      if (parsed && typeof parsed === 'object') this.values = this.sanitize(parsed);
    } catch (error) {
      console.warn('Settings could not be loaded. Defaults will be used.', error);
      this.values = { ...DEFAULTS };
    }
    return this.snapshot();
  }

  sanitize(candidate) {
    const clamp = (value, fallback) => Number.isFinite(Number(value))
      ? Math.min(1, Math.max(0, Number(value)))
      : fallback;
    return {
      masterVolume: clamp(candidate.masterVolume, DEFAULTS.masterVolume),
      musicVolume: clamp(candidate.musicVolume, DEFAULTS.musicVolume),
      effectsVolume: clamp(candidate.effectsVolume, DEFAULTS.effectsVolume),
      // Saves written before narration shipped have no value here and inherit
      // the default rather than falling back to silence.
      narrationVolume: clamp(candidate.narrationVolume, DEFAULTS.narrationVolume),
      reducedMotion: Boolean(candidate.reducedMotion),
      showRunTimer: candidate.showRunTimer !== false,
      showLocalGhost: candidate.showLocalGhost !== false,
      textScale: Math.min(1.35, Math.max(0.9, Number(candidate.textScale) || DEFAULTS.textScale)),
    };
  }

  update(nextValues) {
    this.values = this.sanitize({ ...this.values, ...nextValues });
    this.window.localStorage.setItem(this.storageKey, JSON.stringify(this.values));
  }

  snapshot() {
    return { ...this.values };
  }

  applyToDocument(documentRef) {
    documentRef.documentElement.style.setProperty('--text-scale', String(this.values.textScale));
    documentRef.documentElement.dataset.reducedMotion = String(this.values.reducedMotion);
  }
}
