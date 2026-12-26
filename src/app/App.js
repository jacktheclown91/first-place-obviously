import { PROJECT_CONFIG } from '../config/project-config.js';
import { EventBus } from '../core/EventBus.js';
import { GameLoop } from '../core/GameLoop.js';
import { SceneManager } from '../core/SceneManager.js';
import { InputManager } from '../input/InputManager.js';
import { FocusManager } from '../input/FocusManager.js';
import { SettingsStore } from '../settings/SettingsStore.js';
import { SaveManager } from '../save/SaveManager.js';
import { GhostStore } from '../save/GhostStore.js';
import { AudioManager } from '../audio/AudioManager.js';
import { UiShell } from '../ui/UiShell.js';
import { TouchControls } from '../ui/TouchControls.js';
import { ViewportManager } from '../ui/ViewportManager.js';
import { MenuScene } from '../scenes/MenuScene.js';
import { RuntimeScene } from '../scenes/RuntimeScene.js';

export class App {
  constructor({ documentRef, windowRef }) {
    this.document = documentRef;
    this.window = windowRef;
    this.ready = false;
    this.events = new EventBus();
    this.settings = new SettingsStore({ windowRef, config: PROJECT_CONFIG });
    this.saves = new SaveManager({ windowRef, config: PROJECT_CONFIG });
    this.ghosts = new GhostStore({ windowRef, config: PROJECT_CONFIG });
    this.audio = new AudioManager({ windowRef, settingsStore: this.settings, events: this.events });
    this.ui = new UiShell({ documentRef, config: PROJECT_CONFIG, events: this.events });
    this.viewport = new ViewportManager({ documentRef, windowRef, onChange: (state) => this.ui.setViewportState(state) });
    this.input = new InputManager({ windowRef, events: this.events });
    // On-screen controls for touch devices. Mounted always, shown only when the
    // device is actually a touch device and a run is actually in progress.
    this.touch = new TouchControls({ documentRef, windowRef, events: this.events, input: this.input });
    this.ui.touchControls = this.touch;
    this.focus = new FocusManager({ documentRef, events: this.events });
    this.scenes = new SceneManager({ events: this.events });
    this.loop = new GameLoop({ windowRef, update: (deltaSeconds) => this.update(deltaSeconds) });
    this.autosaveElapsed = 0;
  }

  async start() {
    this.settings.load();
    this.ui.mount();
    this.touch.mount();
    this.settings.applyToDocument(this.document);
    this.bindUiActions();
    this.viewport.start();
    this.input.start();
    this.focus.start();
    this.scenes.register('menu', () => new MenuScene({ ui: this.ui, saves: this.saves, events: this.events }));
    this.scenes.register('runtime', () => new RuntimeScene({ ui: this.ui, saves: this.saves, input: this.input, events: this.events, settings: this.settings, ghosts: this.ghosts }));
    await this.scenes.go('menu');
    this.loop.start();
    this.ready = true;
    this.events.emit('app:ready', { version: PROJECT_CONFIG.version });
  }

  bindUiActions() {
    this.events.on('ui:new-session', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      const existing = this.saves.load();
      if (!existing) this.saves.createNew();
      else { this.saves.state.game.activeRun = null; this.saves.state.game.lastZone = 'upload'; this.saves.save(); }
      await this.scenes.go('runtime', { startZone: 'upload', mode: 'clean' });
    });
    this.events.on('ui:rated-session', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      if (!this.saves.snapshot()) this.saves.createNew();
      else { this.saves.state.game.activeRun = null; this.saves.save(); }
      await this.scenes.go('runtime', { startZone: 'upload', mode: 'rated' });
    });
    this.events.on('ui:daily-session', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      if (!this.saves.load()) this.saves.createNew();
      await this.scenes.go('runtime', { startZone: 'upload', mode: 'daily' });
    });
    this.events.on('ui:recordings-open', () => this.ui.openRecordings(this.saves.load()));
    this.events.on('ui:recording-play', ({ id }) => this.playRecordings([id]));
    this.events.on('ui:recordings-play-all', () => this.playRecordings(this.ui.recordingIds()));
    this.events.on('audio:narration-end', ({ id }) => this.advanceRecordings(id));
    this.events.on('audio:narration-failed', ({ id }) => this.advanceRecordings(id));
    this.events.on('ui:remix-session', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      const save = this.saves.load();
      if (!save || Number(save.game?.votingCompletions ?? 0) < 1) { this.ui.toast('Complete the Voting Period once to unlock Season 2.'); return; }
      this.saves.state.game.activeRun = null;
      this.saves.save();
      await this.scenes.go('runtime', { startZone: 'upload', mode: 'remix' });
    });
    this.events.on('ui:defend-placement', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      const save = this.saves.load();
      if (!save?.game?.votingUnlocked) { this.ui.toast('Reach first place once before defending it.'); return; }
      this.ui.closeOverlay();
      await this.scenes.go('runtime', { startZone: 'final', mode: 'voting', votingOnly: true });
    });
    this.events.on('ui:continue', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      const save = this.saves.load();
      if (!save) { this.ui.toast('No valid local save was found.'); return; }
      await this.scenes.go('runtime', { startZone: save.game?.activeRun?.zone ?? save.game?.lastZone ?? 'upload', mode: 'practice', resumeState: save.game?.activeRun ?? null });
    });
    this.events.on('ui:practice-open', () => this.ui.openPractice());
    this.events.on('ui:practice-start', async ({ zone, invincible }) => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      if (!this.saves.snapshot()) this.saves.createNew();
      this.ui.closeOverlay();
      await this.scenes.go('runtime', { startZone: zone, mode: invincible ? 'judge' : 'practice' });
    });
    // Direct entry to the later acts, which are otherwise gated behind finishing
    // the acts before them. Always non-competitive.
    this.events.on('ui:judge-start', async ({ target, invincible }) => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      if (!this.saves.snapshot()) this.saves.createNew();
      this.ui.closeOverlay();
      const mode = invincible ? 'judge' : 'practice';
      if (target === 'voting') {
        await this.scenes.go('runtime', { startZone: 'final', mode, votingOnly: true });
        return;
      }
      if (target === 'rearrange') {
        // Enter the descent, then play the handover immediately so the scene can
        // be reviewed without first running a full descent.
        await this.scenes.go('runtime', { startZone: 'final', mode, votingOnly: true });
        this.scenes.current?.startRearrange?.();
        this.loop.setPaused(false);
        return;
      }
      if (target === 'boss') {
        // Act 4 from a cold start: enter a runtime session, then hand straight to
        // the update slice. Judge access must reach every act without first
        // playing the three before it.
        await this.scenes.go('runtime', { startZone: 'upload', mode });
        this.scenes.current?.startUpdateSlice?.();
        this.loop.setPaused(false);
        return;
      }
      await this.scenes.go('runtime', { startZone: 'upload', mode, feed: true });
    });
    this.events.on('ui:scoreboard-open', () => this.ui.openScoreboard(this.saves.load(), this.ghosts.status()));
    this.events.on('ui:end-of-life-open', () => this.ui.openEndOfLife());
    this.events.on('ui:save', () => { const ok = this.scenes.current?.saveRun?.() ?? this.saves.save(); this.ui.toast(ok ? 'Checkpoint saved locally.' : 'Save was not available.'); });
    // Playtraces are balance evidence, so the player must be able to retrieve
    // them without opening a browser console.
    this.events.on('ui:export-runs', () => {
      const payload = this.ghosts.exportAll();
      const recorded = payload.summary.filter((entry) => entry.recorded);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = this.document.createElement('a');
      link.href = url;
      link.download = `${payload.projectId}-run-data.json`;
      this.document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      this.ui.toast(recorded.length
        ? `Exported ${recorded.length} recorded run(s): ${recorded.map((entry) => `${entry.mode} ${entry.seconds}s`).join(', ')}`
        : 'No runs recorded yet. Finish a Clean or Rated climb, or a Voting Period descent.');
    });
    this.events.on('ui:export-save', () => {
      const result = this.saves.exportToFile(this.document);
      this.ui.toast(result.ok ? 'Save exported.' : result.message);
    });
    this.events.on('ui:import-save', async ({ file }) => {
      const result = await this.saves.importFromFile(file);
      this.ui.toast(result.message);
      this.ui.updateContinueState(this.saves.hasSave());
    });
    this.events.on('ui:settings-open', () => this.ui.openSettings(this.settings.snapshot()));
    this.events.on('ui:credits-open', () => this.ui.openCredits());
    this.events.on('ui:overlay-close', () => this.resume());
    this.events.on('ui:portrait-proceed', () => { this.viewport.proceedInPortrait(); this.ui.closeViewportNotice(); });
    this.events.on('ui:portrait-home', () => this.ui.openPortraitNotice());
    this.events.on('ui:portrait-settings-open', () => this.ui.openPortraitSettings(this.settings.snapshot()));
    this.events.on('ui:portrait-preservation-open', () => this.ui.openPortraitPreservation());
    this.events.on('ui:settings-apply', (nextSettings) => {
      this.settings.update(nextSettings);
      this.settings.applyToDocument(this.document);
      this.audio.applySettings();
      this.ui.applyRuntimeSettings(this.settings.snapshot());
      this.scenes.current?.applySettings?.(this.settings.snapshot());
      this.resume();
      this.ui.closeViewportNotice();
      this.ui.toast('Settings saved. First place remains unchanged.');
    });
    this.events.on('ui:fullscreen', async () => {
      try {
        if (this.document.fullscreenElement) await this.document.exitFullscreen();
        else await this.document.documentElement.requestFullscreen();
      } catch { this.ui.toast('Fullscreen was not available.'); }
    });
    this.events.on('ui:pause', () => this.pause());
    this.events.on('ui:resume', () => this.resume());
    this.events.on('ui:return-menu', async () => {
      this.saves.save();
      this.resume();
      await this.scenes.go('menu');
    });
    this.events.on('ui:visual-novel-choice', ({ choice }) => this.scenes.current?.chooseVisualNovel?.(choice));
    this.events.on('ui:first-place-placed', () => this.scenes.current?.noteFirstPlacePlaced?.());
    this.events.on('ui:first-place-save', () => this.scenes.current?.finalizeFirstPlace?.());
    this.events.on('ui:enter-feed', async () => {
      await this.audio.unlock().catch(() => false);
      this.ui.closeOverlay();
      // From a live descent the page visibly rearranges into Act 3, which is
      // what the button has always claimed. Entering the feed cold (from the
      // menu or the feed's own Run It Again) has no descent on screen to take
      // apart, so it starts the level directly.
      if (this.scenes.currentName === 'runtime') {
        const session = this.scenes.current;
        if (session?.phase === 'voting' || session?.result?.voting) session?.startRearrange?.();
        else session?.startFeedLevel?.();
        this.loop.setPaused(false);
        return;
      }
      await this.scenes.go('runtime', { feed: true });
    });
    this.events.on('ui:enter-boss', async () => {
      if (!this.viewport.canPlay()) { this.ui.openPortraitNotice(); return; }
      await this.audio.unlock().catch(() => false);
      this.ui.closeOverlay();
      if (this.scenes.currentName === 'runtime') {
        this.scenes.current?.startUpdateSlice?.();
        this.loop.setPaused(false);
        return;
      }
      await this.scenes.go('runtime', { boss: true });
    });
    this.events.on('ui:voting-defend', () => this.scenes.current?.startVotingPeriod?.());
    this.events.on('ui:voting-decline', () => this.scenes.current?.declineVotingPeriod?.());
    this.events.on('ui:retry-run', () => {
      this.ui.closeOverlay();
      // The agreement is only funny if the game acts like it is binding.
      this.ui.showZoneBanner?.('FUN ACCEPTED');
      this.scenes.current?.restart?.();
      this.loop.setPaused(false);
    });
    this.events.on('input:method', ({ method }) => this.ui.setInputMethod(method));
    this.events.on('input:action', ({ action }) => {
      if ((action === 'pause' || action === 'back') && this.scenes.currentName === 'runtime') {
        this.ui.isOverlayOpen() ? this.resume() : this.pause();
      } else if (action === 'back' && this.ui.isOverlayOpen()) this.resume();
    });
  }

  // The recordings page plays the same files through the same voice channel, so
  // the player's narration volume applies and the music steps back as usual.
  async playRecordings(ids) {
    this.recordings = null;
    this.audio.stopNarration();
    await this.audio.unlock().catch(() => false);
    this.recordings = [...ids];
    this.advanceRecordings();
  }

  advanceRecordings(finishedId = null) {
    if (!this.recordings || (finishedId && finishedId !== this.recordingId)) return;
    this.recordingId = this.recordings.shift() ?? null;
    this.ui.markRecording(this.recordingId);
    if (!this.recordingId) { this.recordings = null; return; }
    if (!this.audio.playNarration(this.recordingId)) { this.recordings = null; this.ui.markRecording(null); this.ui.toast('Sound is not available in this browser right now.'); }
  }

  stopRecordings() {
    if (!this.recordings && !this.recordingId) return;
    this.recordings = null;
    this.recordingId = null;
    this.audio.stopNarration();
  }

  pause() {
    if (this.scenes.currentName !== 'runtime') return;
    this.loop.setPaused(true);
    this.ui.openPause();
  }

  resume() {
    this.stopRecordings();
    this.ui.closeOverlay();
    this.loop.setPaused(false);
  }

  update(deltaSeconds) {
    this.input.update();
    this.scenes.update(deltaSeconds);
    if (this.scenes.currentName === 'runtime' && !this.loop.paused) {
      this.autosaveElapsed += deltaSeconds;
      this.saves.addPlayTime(deltaSeconds);
      if (this.autosaveElapsed >= PROJECT_CONFIG.autosaveIntervalSeconds) {
        this.autosaveElapsed = 0;
        this.saves.save();
      }
    }
  }
}
