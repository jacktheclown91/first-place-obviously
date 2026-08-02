import { GameSession } from '../game/GameSession.js';

export class RuntimeScene {
  constructor({ ui, saves, input, events, settings, ghosts }) {
    this.ui = ui;
    this.saves = saves;
    this.input = input;
    this.events = events;
    this.settings = settings;
    this.ghosts = ghosts;
    this.session = null;
  }

  async enter(payload = {}) {
    if (!this.saves.snapshot()) this.saves.createNew();
    const resumeState = payload.resumeState ?? null;
    const startZone = payload.startZone ?? resumeState?.zone ?? this.saves.snapshot()?.game?.lastZone ?? 'upload';
    // Judge access wins over the votingOnly default, which otherwise forced the
    // mode back to 'voting' and silently discarded the invincible run config.
    const mode = payload.mode === 'judge'
      ? 'judge'
      : (payload.votingOnly ? 'voting' : (resumeState ? 'practice' : (payload.mode ?? (startZone === 'upload' ? 'clean' : 'practice'))));
    const settings = this.settings.snapshot();
    const canvas = this.ui.showRuntime(this.saves.snapshot(), { startZone, mode, settings });
    this.session = new GameSession({ canvas, input: this.input, ui: this.ui, saves: this.saves, startZone, mode, events: this.events, resumeState, settings, ghosts: this.ghosts, votingOnly: Boolean(payload.votingOnly) });
    // Entering the third act directly, from the menu or a finished descent.
    if (payload.feed) this.session.startFeedLevel();
  }

  update(deltaSeconds) { this.session?.update(deltaSeconds); }
  async exit() { this.session?.destroy(); this.session = null; }
  chooseVisualNovel(choice) { this.session?.chooseVisualNovel(choice); }
  noteFirstPlacePlaced() { this.session?.noteFirstPlacePlaced?.(); }
  finalizeFirstPlace() { this.session?.finalizeFirstPlace(); }
  startVotingPeriod() { this.session?.startVotingPeriod(); }
  startFeedLevel() { this.session?.startFeedLevel(); }

  startBossAct() { return this.session?.startBossAct?.(); }
  startColdOpen() { return this.session?.startColdOpen?.(); }
  startUpdateSlice() { return this.session?.startUpdateSlice?.(); }

  // Cold boot straight into Act 4, used by the receipt route and judge access.
  enterBossAct() { return this.session?.startUpdateSlice?.(); }
  startRearrange() { this.session?.startRearrange(); }
  // The scene owns a session; callers outside need its phase to choose between
  // the rearrangement and a cold start into the feed.
  get phase() { return this.session?.phase ?? null; }
  get result() { return this.session?.result ?? null; }
  declineVotingPeriod() { this.session?.declineVotingPeriod(); }
  restart() { this.session?.restart(); }
  saveRun() { return this.session?.persistRun?.() ?? false; }
  applySettings(settings) { this.session?.applySettings?.(settings); }
}
