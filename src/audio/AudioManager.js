import { MUSIC_TRACKS, FAILURE_STING, VICTORY_STING, narrationAudioFor, musicTrackFor } from '../data/audio-manifest.js';

const EFFECTS = Object.freeze({
  menuMove: { wave: 'square', from: 280, to: 340, duration: 0.045, gain: 0.08 },
  menuConfirm: { wave: 'triangle', from: 320, to: 520, duration: 0.08, gain: 0.11 },
  jump: { wave: 'square', from: 190, to: 360, duration: 0.09, gain: 0.09 },
  dash: { wave: 'sawtooth', from: 160, to: 520, duration: 0.07, gain: 0.08 },
  land: { wave: 'triangle', from: 105, to: 70, duration: 0.055, gain: 0.12, noise: true },
  star: { wave: 'square', from: 660, to: 990, duration: 0.12, gain: 0.08 },
  combo: { wave: 'triangle', from: 440, to: 880, duration: 0.13, gain: 0.08 },
  nearMiss: { wave: 'sine', from: 780, to: 1180, duration: 0.08, gain: 0.06 },
  hit: { wave: 'sawtooth', from: 140, to: 55, duration: 0.2, gain: 0.14, noise: true },
  flood: { wave: 'square', from: 82, to: 68, duration: 0.26, gain: 0.09 },
  bounce: { wave: 'triangle', from: 130, to: 460, duration: 0.15, gain: 0.1 },
  collapse: { wave: 'square', from: 170, to: 72, duration: 0.17, gain: 0.1, noise: true },
  reorder: { wave: 'sawtooth', from: 240, to: 370, duration: 0.16, gain: 0.07 },
  pin: { wave: 'square', from: 350, to: 700, duration: 0.11, gain: 0.09 },
  drag: { wave: 'triangle', from: 150, to: 170, duration: 0.05, gain: 0.05 },
  stamp: { wave: 'square', from: 115, to: 82, duration: 0.1, gain: 0.13, noise: true },
  win: { wave: 'triangle', from: 330, to: 990, duration: 0.42, gain: 0.1 },
});

// Fallback motifs, used only when a zone's authored track cannot be loaded.
const ZONE_NOTES = Object.freeze({
  menu: [110, 165],
  upload: [98, 147],
  thumbnails: [94, 141],
  numbers: [110, 165],
  'visual-novel': [123, 185],
  trends: [92, 138],
  comments: [88, 132],
  scope: [82, 123],
  discovery: [104, 156],
  final: [131, 196],
  feed: [147, 220],
});

const CROSSFADE_SECONDS = 0.65;
// Music drops about 10 dB under narration so the voice stays intelligible.
const DUCK_FACTOR = 0.32;
const DUCK_ATTACK_SECONDS = 0.2;
const DUCK_RELEASE_SECONDS = 0.5;
// Grace added to a clip's own length before the duck is released regardless of
// whether the source ever reported that it ended.
const VOICE_WATCHDOG_MARGIN_SECONDS = 0.75;
const MUSIC_BASE_GAIN = 0.32;

const decibelsToLinear = (decibels) => 10 ** (Number(decibels || 0) / 20);

export class AudioManager {
  constructor({ windowRef, settingsStore, events = null }) {
    this.window = windowRef;
    this.settingsStore = settingsStore;
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.effectsGain = null;
    this.voiceGain = null;
    this.zone = 'upload';
    this.musicTimer = null;
    this.musicStep = 0;
    this.buffers = new Map();
    this.pending = new Map();
    this.currentTrackId = null;
    this.currentMusic = null;
    this.currentVoice = null;
    this.voiceWatchdog = null;
    this.ducked = false;
    this.proceduralFallback = false;
    try { this.audit = JSON.parse(this.window.sessionStorage.getItem('fpo.audioAudit') ?? '[]'); } catch { this.audit = []; }
    this.events = events;
    this.voiceRequestId = 0;
    this.unsubscribers = [];
    if (events) this.bind(events);
  }

  bind(events) {
    this.unsubscribers.push(events.on('audio:play', ({ name }) => this.play(name)));
    this.unsubscribers.push(events.on('audio:zone', ({ zone }) => this.setZone(zone)));
    this.unsubscribers.push(events.on('audio:stop', () => this.stopMusic()));
    this.unsubscribers.push(events.on('audio:narration', ({ id }) => this.playNarration(id)));
    this.unsubscribers.push(events.on('audio:narration-preload', ({ ids }) => this.preloadNarration(ids)));
    this.unsubscribers.push(events.on('audio:narration-stop', () => this.stopNarration()));
    // Route the sting by the id the emitter actually sent. This used to discard
    // the payload and always play the failure sting, so a first-place finish was
    // scored with the defeat music — the victory pointed at Administrative Setback.
    this.unsubscribers.push(events.on('audio:sting', ({ id } = {}) => this.playSting(id)));
  }

  async unlock() {
    if (!this.context) {
      const AudioContextClass = this.window.AudioContext ?? this.window.webkitAudioContext;
      if (!AudioContextClass) return false;
      this.context = new AudioContextClass();
      this.masterGain = this.context.createGain();
      this.musicGain = this.context.createGain();
      this.effectsGain = this.context.createGain();
      this.voiceGain = this.context.createGain();
      this.musicGain.connect(this.masterGain);
      this.effectsGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.context.destination);
      this.applySettings();
      this.window.__FPO_AUDIO_AUDIT__ = this.audit;
      // setZone() early-returns when the zone is unchanged, so the zone the run
      // starts in never produces a transition record. Record it here so the
      // audit proves which music was playing from the first frame onward.
      this.record('zone', { zone: this.zone, initial: true });
      this.startZoneMusic(this.zone, { initial: true });
    }
    if (this.context.state === 'suspended') {
      // Audio availability must never block a player-facing scene transition. Some
      // headless systems and machines with a missing/default audio device leave
      // AudioContext.resume() pending indefinitely after a reload. Start the
      // resume attempt inside the user gesture, but bound how long callers wait.
      const resumeAttempt = Promise.resolve(this.context.resume()).catch(() => false);
      await Promise.race([
        resumeAttempt,
        new Promise((resolve) => this.window.setTimeout(() => resolve(false), 350)),
      ]);
    }
    this.record('unlock', { state: this.context.state });
    return this.context.state === 'running';
  }

  applySettings() {
    if (!this.masterGain) return;
    const settings = this.settingsStore.snapshot();
    const now = this.context.currentTime;
    this.musicSetting = Number(settings.musicVolume ?? 0.55);
    this.masterGain.gain.setTargetAtTime(Number(settings.masterVolume ?? 1), now, 0.015);
    this.musicGain.gain.setTargetAtTime(this.musicTargetGain(), now, 0.015);
    this.effectsGain.gain.setTargetAtTime(Number(settings.effectsVolume ?? 0.8), now, 0.015);
    this.voiceGain.gain.setTargetAtTime(Number(settings.narrationVolume ?? 0.9), now, 0.015);
    this.record('settings', {
      master: Number(settings.masterVolume ?? 1),
      music: this.musicSetting,
      effects: Number(settings.effectsVolume ?? 0.8),
      narration: Number(settings.narrationVolume ?? 0.9),
    });
  }

  musicTargetGain() {
    const base = Number(this.musicSetting ?? 0.55) * MUSIC_BASE_GAIN;
    return this.ducked ? base * DUCK_FACTOR : base;
  }

  // ---- music ---------------------------------------------------------------

  setZone(zone) {
    if (!ZONE_NOTES[zone] || this.zone === zone) return;
    this.zone = zone;
    this.musicStep = 0;
    this.record('zone', { zone });
    this.startZoneMusic(zone);
  }

  startZoneMusic(zone, { initial = false } = {}) {
    // Before the first user gesture there is no context. The zone is still
    // recorded, and unlock() starts whatever zone is current at that point.
    if (!this.context) return;
    const track = musicTrackFor(zone);
    if (!track) { this.startProceduralMusic(); return; }
    // Two zones deliberately share a track. Re-selecting the same file must let
    // it keep playing rather than restarting it from zero.
    if (this.currentTrackId === track.id && this.currentMusic) {
      this.record('music-continue', { zone, track: track.id });
      return;
    }
    this.record('music-select', { zone, track: track.id, initial });
    // Never block a scene transition on a decode.
    this.playTrack(track).catch((error) => {
      this.record('music-error', { track: track.id, message: String(error?.message ?? error) });
      this.startProceduralMusic();
    });
  }

  async loadBuffer(file) {
    if (this.buffers.has(file)) return this.buffers.get(file);
    if (this.pending.has(file)) return this.pending.get(file);
    const request = (async () => {
      const response = await this.window.fetch(file);
      if (!response.ok) throw new Error(`${file} responded ${response.status}`);
      const encoded = await response.arrayBuffer();
      const decoded = await this.context.decodeAudioData(encoded);
      this.buffers.set(file, decoded);
      this.pending.delete(file);
      return decoded;
    })();
    this.pending.set(file, request);
    request.catch(() => this.pending.delete(file));
    return request;
  }

  async playTrack(track) {
    const buffer = await this.loadBuffer(track.file);
    if (!this.context || this.context.state === 'closed') return false;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    gain.connect(this.musicGain);
    const peak = decibelsToLinear(track.gainTrimDb);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + CROSSFADE_SECONDS);
    source.start(now);
    this.fadeOutCurrentMusic(now);
    this.stopProceduralMusic();
    this.currentMusic = { source, gain, trackId: track.id };
    this.currentTrackId = track.id;
    this.record('music-start', { track: track.id, crossfade: CROSSFADE_SECONDS });
    return true;
  }

  fadeOutCurrentMusic(now) {
    const outgoing = this.currentMusic;
    if (!outgoing) return;
    outgoing.gain.gain.cancelScheduledValues(now);
    outgoing.gain.gain.setValueAtTime(outgoing.gain.gain.value, now);
    outgoing.gain.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE_SECONDS);
    try { outgoing.source.stop(now + CROSSFADE_SECONDS + 0.05); } catch {}
    this.record('music-crossfade', { from: outgoing.trackId, seconds: CROSSFADE_SECONDS });
  }

  stopMusic() {
    this.stopProceduralMusic();
    if (!this.currentMusic || !this.context) return;
    const now = this.context.currentTime;
    this.fadeOutCurrentMusic(now);
    this.currentMusic = null;
    this.currentTrackId = null;
  }

  // ---- narration -----------------------------------------------------------

  preloadNarration(ids = []) {
    if (!this.context || this.context.state === 'closed') return false;
    for (const cueId of ids) {
      const entry = narrationAudioFor(cueId);
      if (!entry) continue;
      this.loadBuffer(entry.file).catch((error) => {
        this.record('voice-preload-error', { id: cueId, message: String(error?.message ?? error) });
      });
    }
    return true;
  }

  playNarration(cueId) {
    const entry = narrationAudioFor(cueId);
    if (!entry) {
      this.record('voice-subtitle-only', { id: cueId });
      this.events?.emit('audio:narration-subtitle', { id: cueId });
      return false;
    }
    if (!this.context || this.context.state !== 'running') {
      this.events?.emit('audio:narration-failed', { id: cueId, reason: 'audio-context-unavailable' });
      return false;
    }
    const requestId = ++this.voiceRequestId;
    this.loadBuffer(entry.file)
      .then((buffer) => {
        if (requestId !== this.voiceRequestId) return false;
        return this.startVoice(cueId, buffer);
      })
      .catch((error) => {
        if (requestId !== this.voiceRequestId) return;
        this.releaseDuck();
        this.events?.emit('audio:narration-failed', { id: cueId, reason: 'decode-failed' });
        this.record('voice-error', { id: cueId, message: String(error?.message ?? error) });
      });
    return true;
  }

  startVoice(cueId, buffer) {
    if (!this.context || this.context.state !== 'running') {
      this.events?.emit('audio:narration-failed', { id: cueId, reason: 'audio-context-stopped' });
      return false;
    }
    // The director serialises narration. If something external is still using
    // the channel, refuse the newcomer instead of cutting the current take off.
    if (this.currentVoice) {
      this.events?.emit('audio:narration-failed', { id: cueId, reason: 'voice-channel-busy' });
      this.record('voice-busy', { id: cueId, current: this.currentVoice.id });
      return false;
    }
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.voiceGain);
    source.onended = () => {
      if (this.currentVoice?.source !== source) return;
      this.clearVoiceWatchdog();
      this.currentVoice = null;
      this.releaseDuck();
      this.events?.emit('audio:narration-end', { id: cueId });
      this.record('voice-end', { id: cueId });
    };
    source.start(now);
    this.currentVoice = { source, id: cueId };
    this.applyDuck();
    this.startVoiceWatchdog(cueId, buffer.duration);
    this.events?.emit('audio:narration-start', { id: cueId, seconds: buffer.duration });
    this.record('voice-start', { id: cueId, seconds: buffer.duration });
    return true;
  }

  startVoiceWatchdog(cueId, seconds) {
    this.clearVoiceWatchdog();
    const delay = (Number(seconds) || 0) + VOICE_WATCHDOG_MARGIN_SECONDS;
    this.voiceWatchdog = this.window.setTimeout(() => {
      this.voiceWatchdog = null;
      const voice = this.currentVoice;
      if (voice?.id !== cueId) return;
      this.currentVoice = null;
      try { voice.source.onended = null; voice.source.stop(); } catch {}
      this.releaseDuck();
      this.events?.emit('audio:narration-end', { id: cueId, watchdog: true });
      this.record('voice-watchdog-release', { id: cueId });
    }, delay * 1000);
  }

  clearVoiceWatchdog() {
    if (!this.voiceWatchdog) return;
    this.window.clearTimeout(this.voiceWatchdog);
    this.voiceWatchdog = null;
  }

  stopNarration({ keepDuck = false } = {}) {
    // Invalidate any decode still in flight so an old line cannot begin after a
    // scene has ended or a retry has started.
    this.voiceRequestId += 1;
    const voice = this.currentVoice;
    this.currentVoice = null;
    this.clearVoiceWatchdog();
    if (voice) {
      try { voice.source.onended = null; voice.source.stop(); } catch {}
      this.events?.emit('audio:narration-end', { id: voice.id, stopped: true });
      this.record('voice-stop', { id: voice.id });
    }
    if (!keepDuck) this.releaseDuck();
    return Boolean(voice);
  }

  applyDuck() {
    if (!this.musicGain || this.ducked) return;
    this.ducked = true;
    const now = this.context.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(this.musicTargetGain(), now + DUCK_ATTACK_SECONDS);
    this.record('duck', { factor: DUCK_FACTOR });
  }

  releaseDuck() {
    if (!this.musicGain || !this.ducked) return;
    this.ducked = false;
    const now = this.context.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(this.musicTargetGain(), now + DUCK_RELEASE_SECONDS);
    this.record('duck-release', {});
  }

  // ---- stings --------------------------------------------------------------

  // A defeat plays the failure sting; a win reprises the first-place theme. The
  // id comes from the emitter, so the two do not get crossed.
  playSting(id = 'failure') {
    const trackId = id === 'victory' ? VICTORY_STING : FAILURE_STING;
    const track = MUSIC_TRACKS[trackId];
    if (!track || !this.context || this.context.state !== 'running') return false;
    this.stopMusic();
    this.loadBuffer(track.file)
      .then((buffer) => {
        const now = this.context.currentTime;
        const source = this.context.createBufferSource();
        const gain = this.context.createGain();
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(this.musicGain);
        gain.gain.setValueAtTime(decibelsToLinear(track.gainTrimDb), now);
        source.start(now);
        this.currentMusic = { source, gain, trackId };
        this.currentTrackId = trackId;
        this.record('sting', { id, track: trackId, seconds: buffer.duration });
      })
      .catch((error) => this.record('sting-error', { message: String(error?.message ?? error) }));
    return true;
  }

  // ---- effects and procedural fallback -------------------------------------

  play(name) {
    if (!this.context || this.context.state !== 'running') return false;
    const config = EFFECTS[name];
    if (!config) return false;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = config.wave;
    oscillator.frequency.setValueAtTime(config.from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, config.to), now + config.duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(config.gain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + config.duration);
    oscillator.connect(gain);
    gain.connect(this.effectsGain);
    oscillator.start(now);
    oscillator.stop(now + config.duration + 0.02);
    if (config.noise) this.playNoise(now, config.duration, config.gain * 0.5);
    this.record('effect', { name });
    return true;
  }

  playNoise(now, duration, amount) {
    const length = Math.max(64, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(amount, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.effectsGain);
    source.start(now);
  }

  startProceduralMusic() {
    if (this.musicTimer) return;
    this.proceduralFallback = true;
    this.record('music-procedural', { zone: this.zone });
    this.musicTimer = this.window.setInterval(() => this.musicPulse(), 560);
  }

  stopProceduralMusic() {
    if (!this.musicTimer) return;
    this.window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.proceduralFallback = false;
  }

  musicPulse() {
    if (!this.context || this.context.state !== 'running') return;
    const [root, fifth] = ZONE_NOTES[this.zone] ?? ZONE_NOTES.upload;
    const pattern = [root, fifth, root * 2, fifth, root, root * 1.5, fifth, root * 2];
    const frequency = pattern[this.musicStep % pattern.length];
    this.musicStep += 1;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = this.zone === 'visual-novel' ? 'sine' : 'triangle';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(this.musicStep % 4 === 1 ? 0.055 : 0.028, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    oscillator.connect(gain);
    gain.connect(this.musicGain);
    oscillator.start(now);
    oscillator.stop(now + 0.24);
  }

  record(type, detail = {}) {
    this.audit.push({ type, at: Date.now(), ...detail });
    if (this.audit.length > 1200) this.audit.shift();
    try { this.window.sessionStorage.setItem('fpo.audioAudit', JSON.stringify(this.audit)); } catch {}
  }
}
