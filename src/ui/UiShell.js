const formatTime = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(safe / 60).toString().padStart(2, '0');
  const remainder = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
};

const formatRunTime = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safe / 60).toString().padStart(2, '0');
  const secs = Math.floor(safe % 60).toString().padStart(2, '0');
  const centis = Math.floor((safe % 1) * 100).toString().padStart(2, '0');
  return `${minutes}:${secs}.${centis}`;
};

const formatNumber = (value) => Math.round(Number(value) || 0).toLocaleString('en-US');

import { MenuMascot } from './MenuMascot.js';
import { RECORDING_SECTIONS, RECORDING_TOTAL, heardFromCursors } from '../data/narration-landmarks.js';
import { bestJamScore, neighbours, placementFor, standings, JAM_ENTRIES } from '../game/JamBoard.js';
import { currentStreak, dailyRecord, themeForDay } from '../game/DailyJam.js';

const RECORDED_IDS = new Set(RECORDING_SECTIONS.flatMap((section) => section.cues.map((cue) => cue.id)));
/** Recorded lines this save has heard. Subtitle-only lines are not counted. */
function heardRecordings(game = {}) {
  return new Set((game.heardLines ?? heardFromCursors(game.narrationVariants)).filter((id) => RECORDED_IDS.has(id)));
}

export class UiShell {
  constructor({ documentRef, config, events }) {
    this.document = documentRef;
    this.config = config;
    this.events = events;
    this.screenRoot = null;
    this.overlayRoot = null;
    this.toastRoot = null;
    this.viewportNoticeRoot = null;
    this.viewportState = null;
    this.importInput = null;
    this.narrationTimer = null;
    this.currentNarrationId = null;
    this.zoneTimer = null;
    this.hintTimer = null;
    this.inputMethod = 'keyboard';
    this.menuMascot = null;
  }

  mount() {
    this.screenRoot = this.document.querySelector('#screen-root');
    this.overlayRoot = this.document.querySelector('#overlay-root');
    this.toastRoot = this.document.querySelector('#toast-root');
    this.viewportNoticeRoot = this.document.querySelector('#viewport-notice-root');
    this.document.title = this.config.title;
    this.importInput = this.document.createElement('input');
    this.importInput.type = 'file';
    this.importInput.accept = 'application/json,.json';
    this.importInput.className = 'hidden';
    this.importInput.addEventListener('change', () => {
      const [file] = this.importInput.files ?? [];
      this.events.emit('ui:import-save', { file });
      this.importInput.value = '';
    });
    this.document.body.append(this.importInput);
    this.events.on('audio:narration-start', ({ id, seconds }) => this.startNarrationPlayback(id, seconds));
    this.events.on('audio:narration-end', ({ id }) => this.endNarrationPlayback(id));
    this.events.on('audio:narration-failed', ({ id }) => this.fallbackNarrationPlayback(id));
  }

  setViewportState(state) {
    this.viewportState = state;
    const stage = this.document.querySelector('#game-stage');
    if (stage) {
      stage.dataset.viewportWidth = String(state.width);
      stage.dataset.viewportHeight = String(state.height);
      stage.dataset.viewportMode = state.portrait ? 'portrait' : 'landscape';
    }
    if (state.portrait && !state.supported) this.openPortraitNotice();
    else if (!state.portrait) this.closeViewportNotice();
  }

  openPortraitNotice() {
    if (!this.viewportNoticeRoot) return;
    this.viewportNoticeRoot.innerHTML = `
      <section class="orientation-notice" role="dialog" aria-modal="true" aria-labelledby="orientation-title">
        <span class="notice-tape tape-left" aria-hidden="true"></span><span class="notice-tape tape-right" aria-hidden="true"></span>
        <p class="eyebrow">DISPLAY CHECK · PORTRAIT WINDOW</p>
        <div class="rotate-device" aria-hidden="true"><i></i><b>↻</b></div>
        <h1 id="orientation-title">Give the ZIP some room to climb.</h1>
        <p>This run is authored for a 16:9 landscape stage and keyboard or controller input. Rotate the device or widen the window to preserve the world, HUD, and platform spacing.</p>
        <div class="notice-actions">
          <button class="primary" data-action="portrait-proceed">Proceed Anyway</button>
          <button data-action="portrait-settings-open">Settings</button>
          <button data-action="portrait-preservation-open">Preservation</button>
          <button data-action="import-save">Import Save</button>
        </div>
        <small>Gameplay remains letterboxed instead of being stretched or crushed.</small>
      </section>`;
    this.bindViewportActions();
  }

  openPortraitSettings(settings) {
    this.viewportNoticeRoot.innerHTML = `
      <section class="orientation-notice notice-detail" role="dialog" aria-modal="true" aria-labelledby="portrait-settings-title">
        <p class="eyebrow">ACCESSIBLE BEFORE PLAY</p><h1 id="portrait-settings-title">Settings</h1>
        <form id="settings-form" class="settings-form portrait-settings-form">
          <label>Master volume <input name="masterVolume" type="range" min="0" max="1" step="0.05" value="${settings.masterVolume}"></label>
          <label>Music volume <input name="musicVolume" type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}"></label>
          <label>Effects volume <input name="effectsVolume" type="range" min="0" max="1" step="0.05" value="${settings.effectsVolume}"></label>
          <label>Narration volume <input name="narrationVolume" type="range" min="0" max="1" step="0.05" value="${settings.narrationVolume}"></label>
          <label>Text size <input name="textScale" type="range" min="0.9" max="1.25" step="0.05" value="${settings.textScale}"></label>
          <label class="check-row"><input name="reducedMotion" type="checkbox" ${settings.reducedMotion ? 'checked' : ''}> Reduce motion</label>
          <label class="check-row"><input name="showRunTimer" type="checkbox" ${settings.showRunTimer !== false ? 'checked' : ''}> Show run timer</label>
          <label class="check-row"><input name="showLocalGhost" type="checkbox" ${settings.showLocalGhost !== false ? 'checked' : ''}> Show local best-run ghost</label>
          <div class="notice-actions"><button class="primary" type="button" data-action="settings-apply">Save Settings</button><button type="button" data-action="portrait-home">Back</button></div>
        </form>
      </section>`;
    this.bindViewportActions();
  }

  openPortraitPreservation() {
    this.viewportNoticeRoot.innerHTML = `
      <section class="orientation-notice notice-detail" role="dialog" aria-modal="true" aria-labelledby="portrait-preservation-title">
        <p class="eyebrow">BUILT TO REMAIN PLAYABLE</p><h1 id="portrait-preservation-title">Preservation</h1>
        <p>This is a self-contained browser build with no account, hosted leaderboard, analytics service, remote asset host, or required server.</p>
        <p>Extract the itch ZIP and serve the folder with any basic static web server. Local save data can be exported as human-readable JSON. Best-run ghost trajectories are local-only browser data and never require a server.</p>
        <div class="notice-actions"><button class="primary" data-action="import-save">Import Save</button><button data-action="portrait-home">Back</button></div>
      </section>`;
    this.bindViewportActions();
  }

  closeViewportNotice() { this.viewportNoticeRoot?.replaceChildren(); }

  showMenu({ hasSave, lastSave }) {
    // Menus and dialogs are ordinary DOM and already tappable; the play controls
    // must not sit over them.
    this.touchControls?.setPlaying(false);
    const game = lastSave?.game ?? {};
    const remixUnlocked = Number(game.votingCompletions ?? 0) > 0;
    const theme = themeForDay();
    const today = dailyRecord(game);
    const streak = currentStreak(game);
    const heard = heardRecordings(game).size;
    const jamBest = bestJamScore(game);
    this.screenRoot.innerHTML = `
      <section class="menu-board" data-screen="menu" aria-label="First Place, Obviously main menu">
        <div class="board-cord cord-a" aria-hidden="true"></div>
        <div class="board-cord cord-b" aria-hidden="true"></div>
        <article class="title-poster physical-paper">
          <span class="tape tape-a" aria-hidden="true"></span><span class="tape tape-b" aria-hidden="true"></span>
          <p class="eyebrow">JAMBOARD COMMUNITY JAM · HIGH SCORE CHASERS</p>
          <h1>FIRST PLACE,<br><span>OBVIOUSLY</span></h1>
          <p class="poster-copy">A tiny ZIP file read the ranking page as level design. Help it climb from #1061 to #1 before anyone explains how ratings work.</p>
          <div class="poster-route" aria-hidden="true"><b>#1061</b><i></i><b>#1</b></div>
          <canvas class="menu-mascot-stage" id="menu-mascot-canvas" width="260" height="300" aria-label="The submission, celebrating"></canvas>
          <div class="submitted-stamp">SUBMITTED<br>JUST NOW</div>
        </article>

        <nav class="menu-stack" aria-label="Main menu">
          <button class="start-sticker" data-action="new-session"><b>START CLIMB</b><small>Begin at rank #1061</small></button>
          <div class="menu-row">
            <button class="rated-ticket" data-action="rated-session"><b>Rated Run</b><small>One rating. Stars pay double. Combos die fast.</small></button>
            <button class="daily-ticket" data-action="daily-session"><b>Today's Theme</b><small>${this.escape(theme.name)}</small><i>${today.best ? `Best today ${formatNumber(today.best)}` : 'Not climbed yet'}${streak > 1 ? ` · ${streak} days running` : ''}</i></button>
          </div>
          ${(game.votingUnlocked || remixUnlocked) ? `<div class="menu-row">${game.votingUnlocked ? '<button class="defend-ticket" data-action="defend-placement"><b>Defend #1</b><small>The voting period is still open</small></button>' : ''}${remixUnlocked ? '<button class="remix-ticket" data-action="remix-session"><b>Season 2</b><small>Same climb, faster mistakes</small></button>' : ''}</div>` : ''}
          <div class="menu-row">
            <button class="note-button" data-action="continue" ${hasSave ? '' : 'disabled'}><b>Continue</b><small>${hasSave ? 'Practice from the last checkpoint' : 'No checkpoint yet'}</small></button>
            <button class="note-button note-practice" data-action="practice-open"><b>Practice</b><small>Jump in anywhere</small></button>
          </div>
          <div class="menu-row">
            <button class="note-button note-score" data-action="scoreboard-open"><b>Scoreboard</b><small>${jamBest ? `#${placementFor(jamBest)} of ${JAM_ENTRIES.length + 1} in the jam` : 'Verified by this device'}</small></button>
            <button class="note-button note-tapes" data-action="recordings-open"><b>Recordings</b><small>${heard} of ${RECORDING_TOTAL} lines heard</small></button>
          </div>
          <div class="menu-row menu-tabs">
            <button class="tiny-tab" data-action="settings-open">Settings</button>
            <button class="tiny-tab" data-action="credits-open">Credits</button>
            <button class="tiny-tab" data-action="end-of-life-open">Preservation</button>
          </div>
        </nav>

        <aside class="record-slip physical-paper" aria-label="Local score summary">
          <span class="pin-head" aria-hidden="true"></span>
          <p class="eyebrow">LOCAL SCORE SLIP</p>
          <dl>
            <div><dt>Best</dt><dd>${formatNumber(game.bestScore)}</dd></div>
            <div><dt>Fastest</dt><dd>${game.bestTime ? formatTime(game.bestTime) : '--:--'}</dd></div>
            <div><dt>Combo</dt><dd>x${Number(game.highestMultiplier ?? 1).toFixed(1)}</dd></div>
            <div><dt>Wins</dt><dd>${formatNumber(game.completions)}</dd></div>
            <div><dt>Rated</dt><dd>${formatNumber(game.ratedBestScore)}</dd></div>
            <div><dt>Rated time</dt><dd>${game.ratedBestTime ? formatTime(game.ratedBestTime) : '--:--'}</dd></div>
            <div><dt>Defense</dt><dd>${game.votingBestRank ? `#${game.votingBestRank}` : '--'}</dd></div>
            ${remixUnlocked ? `<div><dt>Season 2</dt><dd>${formatNumber(game.remixBestScore)}</dd></div>` : ''}
          </dl>
          <button class="import-tab" data-action="import-save">Import Save</button>
          <small>${hasSave ? 'SAVE FOUND' : 'NO SAVE YET'}</small>
        </aside>
      </section>`;
    this.bindScreenActions();
    this.focusFirst();
    this.startMenuMascot();
  }

  startMenuMascot() {
    const canvas = this.document.querySelector('#menu-mascot-canvas');
    if (!canvas) return false;
    if (!this.menuMascot) this.menuMascot = new MenuMascot({ windowRef: this.document.defaultView });
    const reducedMotion = this.document.documentElement.dataset.reducedMotion === 'true';
    return this.menuMascot.start(canvas, { reducedMotion });
  }

  stopMenuMascot() {
    this.menuMascot?.stop();
  }

  showRuntime(saveState, { startZone, mode = 'clean', settings = {} }) {
    this.stopMenuMascot();
    this.touchControls?.setPlaying(true);
    this.screenRoot.innerHTML = `
      <section class="game-shell" data-screen="runtime" data-zone="${this.escape(startZone)}">
        <div class="rank-strip" aria-label="Run status">
          <div class="rank-plate"><small id="hud-rank-label">RANK</small><strong id="hud-rank">#1061</strong></div>
          <div class="run-classification"><span id="hud-practice">${mode === 'voting' ? 'VOTING' : mode === 'rated' ? 'RATED' : mode === 'remix' ? 'SEASON 2' : mode === 'daily' ? "TODAY'S THEME" : mode === 'practice' ? 'PRACTICE' : 'CLEAN'}</span><i id="hud-pins"></i><b id="hud-timer" class="hud-timer ${settings.showRunTimer === false ? 'hidden' : ''}">00:00.00</b></div>
          <div class="score-plate"><small>SCORE</small><strong id="hud-score">0</strong><b id="hud-multiplier">x1.0</b></div>
          <div class="rating-stickers" id="hud-ratings" aria-label="Ratings remaining">★ ★ ★</div>
          <div class="rating-need hidden" id="hud-rating-need"></div>
        </div>
        <div class="game-frame" id="game-frame">
          <canvas id="game-canvas" aria-label="Vertical platform runner game" tabindex="0"></canvas>
          <div id="zone-banner" class="zone-banner hidden"></div>
          <div id="jam-chip" class="jam-chip hidden"><small id="jam-chip-label">NEXT TO PASS</small><b id="jam-chip-title"></b><span id="jam-chip-score"></span><i><u id="jam-chip-bar"></u></i></div>
          <div id="narration-box" class="subtitle-strip" aria-live="polite"><span>THE GAME</span><p id="narration-text">Run. Jump. Collect stars. Try to look finished.</p></div>
          <div id="run-hint" class="run-hint">A/D MOVE · SPACE JUMP · SHIFT DASH · ESC PAUSE</div>
          <div id="floating-layer" class="floating-layer" aria-hidden="true"></div>
          <div id="interaction-layer" class="interaction-layer"></div>
          <div id="damage-flash" class="damage-flash" aria-hidden="true"></div>
          <div class="corner-tools">
            <button data-action="save" aria-label="Save checkpoint" ${['rated', 'voting', 'remix', 'daily'].includes(mode) ? `disabled title="${mode === 'voting' ? 'Voting attempts restart from the unlocked menu ticket' : ['remix', 'daily'].includes(mode) ? 'This run keeps its checkpoints but cannot be continued later' : 'Rated runs have no checkpoints'}"` : ''}>${['rated', 'voting', 'remix', 'daily'].includes(mode) ? 'NO SAVE' : 'SAVE'}</button>
            <button class="fullscreen-tool" data-action="fullscreen" aria-label="Enter or exit fullscreen">FULLSCREEN</button>
            <button data-action="pause" aria-label="Pause">PAUSE</button>
          </div>
        </div>
      </section>`;
    this.bindScreenActions();
    const canvas = this.document.querySelector('#game-canvas');
    canvas.focus({ preventScroll: true });
    clearTimeout(this.hintTimer);
    this.hintTimer = this.document.defaultView.setTimeout(() => this.document.querySelector('#run-hint')?.classList.add('hidden'), 4200);
    return canvas;
  }

  applyRuntimeSettings(settings = {}) {
    const timer = this.document.querySelector('#hud-timer');
    if (timer) timer.classList.toggle('hidden', settings.showRunTimer === false);
  }

  updateGameHud(state) {
    // One button, whichever meaning currently applies, or hidden.
    this.touchControls?.setContext(state.touchContext ?? null);
    const rank = this.document.querySelector('#hud-rank');
    if (!rank) return;
    // The feed is a distance act, so it reports distance. Keying purely off
    // `mode` meant a run that had passed through the Voting Period kept the
    // descent's PROJECTED RANK label and star tally for the whole of Act 3,
    // over a rank number derived from climb height that meant nothing there.
    const inFeed = state.phase === 'feed';
    rank.textContent = inFeed ? `${Math.round((state.feedProgress ?? 0) * 100)}%` : `#${state.rank}`;
    const rankLabel = this.document.querySelector('#hud-rank-label');
    if (rankLabel) rankLabel.textContent = inFeed ? 'FEED' : state.mode === 'voting' ? 'PROJECTED RANK' : 'RANK';
    const classification = this.document.querySelector('#hud-practice');
    if (classification) classification.textContent = inFeed ? `TRENDING · ${state.feedCleared ?? 0}/${state.feedRivalTotal ?? 0}` : state.mode === 'voting' ? `VOTING · ${state.votingStars ?? 0}/${state.votingStarTotal ?? 0}` : state.mode === 'rated' ? 'RATED' : state.mode === 'remix' ? 'SEASON 2' : state.mode === 'daily' ? "TODAY'S THEME" : state.practice ? 'PRACTICE' : 'CLEAN';
    this.document.querySelector('#hud-score').textContent = formatNumber(state.score);
    this.document.querySelector('#hud-multiplier').textContent = `x${state.multiplier.toFixed(1)}`;
    this.document.querySelector('#hud-ratings').textContent = `${'★ '.repeat(state.ratings)}${'☆ '.repeat(Math.max(0, (state.ratingMax ?? 3) - state.ratings))}`.trim();
    // Only climb and feed stars buy ratings back, so the promise is only made there.
    const need = this.document.querySelector('#hud-rating-need');
    if (need) {
      const show = ['climb', 'feed'].includes(state.phase) && state.ratings < (state.ratingMax ?? 3);
      need.classList.toggle('hidden', !show);
      if (show) need.textContent = `${state.starsToRating} more ${state.starsToRating === 1 ? 'star' : 'stars'} wins one back`;
    }
    this.updateJamChip(state);
    const pins = this.document.querySelector('#hud-pins');
    pins.textContent = `${state.pins}/3 PINNED`;
    pins.classList.toggle('hidden', state.phase !== 'climb' || state.zone.id !== 'discovery');
    const timer = this.document.querySelector('#hud-timer'); if (timer) timer.textContent = formatRunTime(state.time);
    // The Voting Period is a descent with a different objective from the climb,
    // and nothing on screen said so. Keep the goal and progress visible for its
    // whole duration rather than letting the control hint fade out.
    const hint = this.document.querySelector('#run-hint');
    if (hint && state.phase === 'voting') {
      const percent = Math.round((state.votingProgress ?? 0) * 100);
      hint.textContent = `DEFEND #1 · ${percent}% DOWN · ${this.strikeKey()} STRIKES RIVALS`;
      hint.classList.remove('hidden');
      clearTimeout(this.hintTimer);
    }
    // The descent's hint was only ever rewritten while the descent was running,
    // so it stayed on screen through the whole feed still telling the player to
    // descend a level they had already left.
    if (hint && inFeed) {
      const percent = Math.round((state.feedProgress ?? 0) * 100);
      hint.textContent = `OUTRUN THE PAGE · ${percent}% · ${this.strikeKey()} STRIKES RIVALS`;
      hint.classList.remove('hidden');
      clearTimeout(this.hintTimer);
    }
    const shell = this.document.querySelector('[data-screen="runtime"]');
    shell?.setAttribute('data-zone', state.zone.id);
    shell?.setAttribute('data-animation', state.animation);
  }

  strikeKey() { return this.inputMethod === 'gamepad' ? 'LB' : (this.touchControls?.enabled && this.touchControls.visible) ? 'HIT' : 'F'; }

  // Who the player is chasing. Hidden wherever score is not moving or a scene is
  // holding the screen.
  updateJamChip(state) {
    const chip = this.document.querySelector('#jam-chip');
    if (!chip) return;
    const live = Boolean(state.board) && ['climb', 'feed'].includes(state.phase);
    const announcing = chip.classList.contains('passed');
    chip.classList.toggle('hidden', !live && !announcing);
    if (!live || announcing) return;
    const { board } = state;
    this.document.querySelector('#jam-chip-label').textContent = board.top ? 'TOP OF THE JAM' : 'NEXT TO PASS';
    this.document.querySelector('#jam-chip-title').textContent = board.title;
    this.document.querySelector('#jam-chip-score').textContent = board.top ? '' : formatNumber(board.score);
    this.document.querySelector('#jam-chip-bar').style.width = `${Math.round(board.progress * 100)}%`;
  }

  showBoardPass({ entry, placement }) {
    const chip = this.document.querySelector('#jam-chip');
    if (!chip) return;
    this.document.querySelector('#jam-chip-label').textContent = `PASSED · YOU ARE #${placement}`;
    this.document.querySelector('#jam-chip-title').textContent = entry.title;
    this.document.querySelector('#jam-chip-score').textContent = `“${entry.review}”`;
    this.document.querySelector('#jam-chip-bar').style.width = '100%';
    chip.classList.remove('hidden', 'passed');
    void chip.offsetWidth;
    chip.classList.add('passed');
    clearTimeout(this.chipTimer);
    this.chipTimer = this.document.defaultView.setTimeout(() => chip.classList.remove('passed'), 2600);
  }

  ladderMarkup(score) {
    if (!(score > 0)) return '';
    return `<ol class="jam-ladder" aria-label="Your place in the jam">${neighbours(score).map((row) => `<li class="${row.you ? 'you' : ''}"><b>#${row.place}</b><span>${this.escape(row.title)}</span><strong>${formatNumber(row.score)}</strong></li>`).join('')}</ol>`;
  }

  openRecordings(saveState) {
    const heard = heardRecordings(saveState?.game);
    const sections = RECORDING_SECTIONS.map((section) => {
      const count = section.cues.filter((cue) => heard.has(cue.id)).length;
      return `<section class="tape-section"><h3>${this.escape(section.title)} <small>${count} of ${section.cues.length}</small></h3><ul>${section.cues.map((cue) => (heard.has(cue.id)
        ? `<li><button data-action="recording-play" data-cue="${cue.id}"><i aria-hidden="true"></i><span>${this.escape(cue.text)}</span></button></li>`
        : '<li class="unheard"><span>Not heard yet</span></li>')).join('')}</ul></section>`;
    }).join('');
    this.overlayRoot.innerHTML = `<section class="paper-dialog wide-dialog tape-dialog" role="dialog" aria-modal="true" aria-labelledby="tapes-title">
      <span class="tape dialog-tape"></span>
      <div class="dialog-header"><div><p class="eyebrow">ONE PERSON, ONE MICROPHONE</p><h2 id="tapes-title">Recordings</h2></div><button data-action="overlay-close">Close</button></div>
      <div class="tape-counter"><b>${heard.size}</b><span>of ${RECORDING_TOTAL} lines heard</span><i><u id="tape-bar"></u></i><button data-action="recordings-play-all" ${heard.size ? '' : 'disabled'}>Play them all</button></div>
      <p class="subtle">Every line in the game was read out loud by the person who made it. Hear one during a run and it stays here.</p>
      ${sections}</section>`;
    // Set from script: the page's content policy blocks inline style attributes.
    this.document.querySelector('#tape-bar').style.width = `${(heard.size / RECORDING_TOTAL) * 100}%`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  recordingIds() {
    return [...(this.overlayRoot?.querySelectorAll('.tape-section button') ?? [])].map((button) => button.dataset.cue);
  }

  markRecording(id) {
    this.overlayRoot?.querySelectorAll('.tape-section button').forEach((button) => {
      const playing = button.dataset.cue === id;
      button.classList.toggle('playing', playing);
      if (playing) button.scrollIntoView({ block: 'nearest' });
    });
  }

  setNarration(line) {
    const text = this.document.querySelector('#narration-text');
    const box = this.document.querySelector('#narration-box');
    if (!text || !box) return;
    text.textContent = line.text;
    this.currentNarrationId = line.id ?? null;
    box.classList.remove('speaking');
    void box.offsetWidth;
    box.classList.add('speaking');
    clearTimeout(this.narrationTimer);
    const seconds = Number(line.seconds) > 0 ? Number(line.seconds) : 5.2;
    // Recorded lines are re-timed when AudioManager reports the real start.
    // This generous guard is only for a missing event; it no longer advances the
    // narration queue, which is owned by the director's audio lifecycle.
    const hold = line.audio ? seconds + 4 : seconds;
    this.narrationTimer = this.document.defaultView.setTimeout(() => {
      if (!line.id || this.currentNarrationId === line.id) box.classList.remove('speaking');
    }, hold * 1000);
    if (line.id) this.events.emit('audio:narration', { id: line.id });
  }

  startNarrationPlayback(id, seconds) {
    if (!id || this.currentNarrationId !== id) return;
    const box = this.document.querySelector('#narration-box');
    if (!box) return;
    box.classList.add('speaking');
    clearTimeout(this.narrationTimer);
    this.narrationTimer = this.document.defaultView.setTimeout(
      () => { if (this.currentNarrationId === id) box.classList.remove('speaking'); },
      (Math.max(0.1, Number(seconds) || 0.1) + 0.2) * 1000,
    );
  }

  endNarrationPlayback(id) {
    if (!id || this.currentNarrationId !== id) return;
    clearTimeout(this.narrationTimer);
    this.document.querySelector('#narration-box')?.classList.remove('speaking');
  }

  fallbackNarrationPlayback(id) {
    if (!id || this.currentNarrationId !== id) return;
    const box = this.document.querySelector('#narration-box');
    if (!box) return;
    clearTimeout(this.narrationTimer);
    this.narrationTimer = this.document.defaultView.setTimeout(() => {
      if (this.currentNarrationId === id) box.classList.remove('speaking');
    }, 3200);
  }

  // Combat exists only during the descent, so it has to be taught at the moment
  // it unlocks. Rivals were previously visible with nothing explaining them.
  showCombatUnlock() {
    const banner = this.document.querySelector('#zone-banner');
    if (!banner) return;
    const strike = this.inputMethod === 'gamepad' ? 'LB' : 'F';
    banner.innerHTML = `RIVAL SUBMISSIONS INBOUND<br><small>PRESS ${strike} TO STRIKE · CLEARING ONE PUSHES THE RECOUNT BACK</small>`;
    banner.classList.remove('hidden');
    clearTimeout(this.zoneTimer);
    this.zoneTimer = this.document.defaultView.setTimeout(() => banner.classList.add('hidden'), 5200);
  }

  showZoneBanner(name) {
    const banner = this.document.querySelector('#zone-banner');
    if (!banner) return;
    banner.textContent = name;
    banner.classList.remove('hidden');
    clearTimeout(this.zoneTimer);
    this.zoneTimer = this.document.defaultView.setTimeout(() => banner.classList.add('hidden'), 1500);
  }

  showFloatingScore(text, x, y) {
    const layer = this.document.querySelector('#floating-layer');
    if (!layer) return;
    const node = this.document.createElement('b');
    node.className = 'floating-score';
    node.textContent = text;
    node.style.left = `${Math.max(2, Math.min(96, (x / 1280) * 100))}%`;
    node.style.top = `${Math.max(4, Math.min(90, (y / 720) * 100))}%`;
    layer.append(node);
    this.document.defaultView.setTimeout(() => node.remove(), 900);
  }

  pulseHud() {
    const multiplier = this.document.querySelector('#hud-multiplier');
    multiplier?.classList.remove('pulse');
    void multiplier?.offsetWidth;
    multiplier?.classList.add('pulse');
  }

  flashDamage() {
    const node = this.document.querySelector('#damage-flash');
    node?.classList.remove('active');
    void node?.offsetWidth;
    node?.classList.add('active');
  }

  updateContinueState(enabled) {
    const button = this.document.querySelector('[data-action="continue"]');
    if (button) button.disabled = !enabled;
  }

  openPause() {
    this.overlayRoot.innerHTML = `
      <section class="paper-dialog pause-dialog" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <span class="tape dialog-tape"></span><p class="eyebrow">RUN TEMPORARILY FOLDED</p><h2 id="pause-title">Pause</h2>
        <div class="dialog-menu">
          <button class="primary" data-action="resume">Resume Climb</button>
          <button data-action="save">Save Checkpoint</button>
          <button data-action="export-save">Export Save</button>
          <button data-action="export-runs">Export Run Data</button>
          <button data-action="settings-open">Settings</button>
          <button data-action="return-menu">Save and Return</button>
        </div>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  openPractice() {
    const zones = [
      ['upload', 'Upload Queue', '#1061'], ['numbers', 'Number Department', '#900'],
      ['visual-novel', 'Visual Novel Office', '#700'], ['trends', 'Trend District', '#500'],
      ['comments', 'Comments Section', '#400'], ['scope', 'Scope Creep Site', '#300'], ['discovery', 'Discovery Page', '#100'], ['final', 'First Place Lobby', '#2'],
    ];
    // One dialog for every act, because the two newest acts were only reachable
    // by completing the ones before them — which meant a judge with ten minutes
    // could not see two thirds of the game. The zone buttons keep their original
    // action and data-zone so the certification journeys still drive them.
    this.overlayRoot.innerHTML = `
      <section class="paper-dialog wide-dialog jump-in-dialog" role="dialog" aria-modal="true" aria-labelledby="practice-title">
        <div class="dialog-header"><div><p class="eyebrow">JUMP IN ANYWHERE · NOTHING HERE AFFECTS RECORDS</p><h2 id="practice-title">Choose a Zone</h2></div><button data-action="overlay-close">Close</button></div>

        <label class="judge-toggle"><input type="checkbox" id="judge-invincible"> <b>Invincible</b> <small>Damage is ignored so a look around cannot end early. The level itself is unchanged.</small></label>

        <p class="rack-label">ACT 1 · THE CLIMB</p>
        <div class="zone-rack">${zones.map(([id, name, rank]) => `<button data-action="practice-start" data-zone="${id}"><b>${rank}</b><span>${name}</span></button>`).join('')}</div>

        <p class="rack-label">ACT 2 &amp; 3 · UNLOCKED HERE FOR REVIEW</p>
        <div class="zone-rack act-rack">
          <button data-action="judge-start" data-target="voting"><b>ACT 2</b><span>Voting Period descent</span></button>
          <button data-action="judge-start" data-target="rearrange"><b>↻</b><span>The page rearranging</span></button>
          <button data-action="judge-start" data-target="feed"><b>ACT 3</b><span>The Trending Feed</span></button>
          <button data-action="judge-start" data-target="boss"><b>ACT 4</b><span>The update, and the boss</span></button>
        </div>

        <p class="subtle">Runs started here can reach the ending, but their records stay separate from Clean and Rated.</p>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  // The rearrangement is a cinematic. The descent HUD must not sit on top of it
  // still counting a rank and a voting tally for a run that has already ended.
  setRearrangeMode(active) {
    const shell = this.document.querySelector('[data-screen="runtime"]');
    shell?.classList.toggle('rearranging', Boolean(active));
  }

  openVisualNovelChoice() {
    if (this.isOverlayOpen()) return;
    this.overlayRoot.innerHTML = `
      <section class="world-overlay visual-novel-world" role="dialog" aria-modal="true" aria-labelledby="vn-title">
        <div class="portrait-stand" aria-hidden="true">
          <div class="vn-package">
            <div class="vn-cover">
              <span class="vn-star">★</span>
              <i class="vn-eye left"></i><i class="vn-eye right"></i>
              <i class="vn-heart a">♥</i><i class="vn-heart b">♥</i>
            </div>
            <div class="vn-legs"><i></i><i></i></div>
            <b>FIVE_STAR_ROMANCE.exe</b>
          </div>
        </div>
        <div class="dialogue-scroll">
          <span class="scroll-pin"></span>
          <p class="eyebrow">MANDATORY VISUAL NOVEL</p>
          <h2 id="vn-title">“Do you love me, or do you love what I do to your average?”</h2>
          <div class="choice-doors">
            <button data-action="visual-novel-choice" data-choice="love">I love you.</button>
            <button data-action="visual-novel-choice" data-choice="average">I love averages.</button>
            <button class="skip-choice" data-action="visual-novel-choice" data-choice="skip">This conversation technically makes it one. <b>SKIP ▶</b></button>
          </div>
        </div>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  // The submission tag remembers the Visual Novel answer.
  openFirstPlaceSequence(submissionTag = null) {
    const layer = this.document.querySelector('#interaction-layer');
    if (!layer) return;
    layer.innerHTML = `
      <section class="summit-interaction" role="dialog" aria-modal="true" aria-labelledby="first-place-title">
        <div class="summit-rail" aria-hidden="true"></div>
        <p class="summit-kicker">FIRST PLACE LOBBY</p>
        <h2 id="first-place-title">First place appears unfinished.</h2>
        <div class="ranking-mount" id="ranking-editor">
          <div class="rank-mount target-slot" id="rank-one"><b>#1</b><span>EMPTY MOUNT</span></div>
          <div class="rank-mount source-slot"><b>#2</b><div class="draggable-card" id="submission-card" tabindex="0"><span class="tiny-zip">ZIP</span><strong>FIRST PLACE, OBVIOUSLY</strong><small>${this.escape(submissionTag ?? 'high-score · platformer · technically a visual novel')}</small></div></div>
        </div>
        <p id="drag-instruction">Move the card one position. Try not to damage the entire game.</p>
        <div class="summit-controls"><button data-action="place-first">MOVE CARD</button><button id="save-first-place" data-action="first-place-save" disabled>SAVE CHANGES</button></div>
      </section>`;
    // The play controls must not sit over this dialog. It renders into the
    // interaction layer DURING a run, so setPlaying was still true and the HIT
    // button covered SAVE CHANGES: elementFromPoint at the centre of the save
    // button returned the touch button, not the save button. The CSS looks like
    // it should win (interaction layer z-index 50 against 40) and does not,
    // because the transformed stage puts them in different stacking contexts.
    // Reported from a real phone.
    this.touchControls?.setPlaying(false);
    this.bindScreenActions(); this.bindCardDrag(); this.focusFirst();
  }

  openVotingOffer() {
    this.overlayRoot.innerHTML = `
      <section class="paper-dialog voting-offer" role="dialog" aria-modal="true" aria-labelledby="voting-title">
        <span class="tape dialog-tape"></span>
        <p class="eyebrow">POST-SUBMISSION NOTICE · OPTIONAL ACT 2</p>
        <h2 id="voting-title">THE VOTING PERIOD HAS BEGUN</h2>
        <p>Defend your placement before everyone else finishes playing. Your climb score, time, and ghost are already safely recorded.</p>
        <div class="voting-warning"><b>RATINGS RECOUNT IN PROGRESS</b><small>Collapse cards are being re-added. Placement may change without notice.</small></div>
        <div class="dialog-actions"><button data-action="voting-decline">TAKE THE WIN</button><button class="primary" data-action="voting-defend">DEFEND #1</button></div>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  // The Trending Feed reports distance and rivals cleared rather than a
  // placement: the joke is that the page kept scrolling and you kept up.
  showFeedResults(result) {
    this.clearInteraction();
    const won = result.won !== false;
    this.overlayRoot.innerHTML = `
      <section class="result-docket results-dialog" role="dialog" aria-modal="true" aria-labelledby="feed-results-title">
        <span class="docket-tape"></span>
        <header class="result-heading"><div class="winner-seal">${won ? '#1' : '--'}</div><div><p class="eyebrow">TRENDING FEED CLOSED</p><h2 id="feed-results-title">${won ? 'STILL ON THE FRONT PAGE' : 'SCROLLED PAST'}</h2><p>${won ? 'You outran the feed. The other submissions are somewhere below the fold.' : 'The page kept scrolling. You did not.'}</p></div></header>
        <dl class="result-ledger">
          <div><dt>Feed time</dt><dd>${formatRunTime(result.seconds)}</dd></div>
          <div><dt>Rivals cleared</dt><dd>${result.cleared}/${result.totalRivals}</dd></div>
          <div><dt>Ratings remaining</dt><dd>${result.ratings}</dd></div>
          <div><dt>Stars collected</dt><dd>${result.stars}/${result.totalStars}</dd></div>
          <div><dt>Run score</dt><dd>${formatNumber(result.runScore)}</dd></div>
          <div><dt>Best feed time</dt><dd>${formatRunTime(result.bestTime)}</dd></div>
        </dl>
        <div class="dialog-actions"><button data-action="return-menu">Main Menu</button><button data-action="enter-feed">Run It Again</button>${result.bossUnlocked ? '<button class="primary" data-action="enter-boss">A Major Update Is Available</button>' : ''}</div>
        <small>FEED RECORD STORED LOCALLY</small>
      </section>`;
    this.bindOverlayActions();
    this.focusFirst(true);
  }

  showVotingResults(result) {
    this.clearInteraction();
    const retained = result.finalRank === 1;
    // Reaching the bottom at all is a win. Only losing every rating is a defeat,
    // so a slow-but-completed descent must not be dressed as one.
    const held = !retained && result.finalRank <= 5;
    // Losing every rating surrenders the placement outright; that is a defeat,
    // not a lower score, and must not be reported as one.
    const failed = Boolean(result.failed);
    this.overlayRoot.innerHTML = `
      <section class="result-docket results-dialog voting-results" role="dialog" aria-modal="true" aria-labelledby="voting-results-title">
        <span class="docket-tape"></span>
        <header class="result-heading"><div class="winner-seal">#${result.finalRank}</div><div><p class="eyebrow">VOTING PERIOD CLOSED</p><h2 id="voting-results-title">${failed ? 'PLACEMENT SURRENDERED' : retained ? 'FIRST PLACE, STILL OBVIOUSLY' : held ? 'PLACEMENT DEFENDED' : 'FIRST PLACE WAS BRIEFLY ACCURATE'}</h2><p>${failed ? 'Every rating was recalculated away. The submission has returned to the bottom of the page.' : retained ? 'The audience arrived and failed to improve the situation.' : held ? 'You made it to the bottom. The audience shuffled things slightly on the way.' : 'You made it to the bottom, eventually. The audience had time to think.'}</p></div></header>
        <div class="result-score-line"><span>FINAL PLACEMENT</span><strong>#${result.finalRank}</strong></div>
        <dl class="result-ledger">
          <div><dt>Original climb score</dt><dd>${formatNumber(result.climb?.score)}</dd></div>
          <div><dt>Original climb time</dt><dd>${formatRunTime(result.climb?.time)}</dd></div>
          <div><dt>Defense time</dt><dd>${formatRunTime(result.votingTime)}</dd></div>
          <div><dt>Voting stars</dt><dd>${result.votingStars}/${result.votingStarTotal ?? 31}</dd></div>
          <div><dt>Defense bonus</dt><dd>${formatNumber(result.defenseBonus)}</dd></div>
          <div><dt>Ratings remaining</dt><dd>${result.ratings}</dd></div>
          <div><dt>Best defense</dt><dd>${formatRunTime(result.bestTime)}</dd></div>
          <div><dt>Best defended rank</dt><dd>#${result.bestRank}</dd></div>
        </dl>
        <div class="record-stamps">${result.isBestTime ? '<span>NEW FASTEST DEFENSE</span>' : ''}${result.isBestRank ? '<span>NEW BEST DEFENDED RANK</span>' : ''}</div>
        <footer class="result-footer"><small>VOTING RECORD STORED LOCALLY</small><div><button data-action="return-menu">Main Menu</button><button data-action="defend-placement">Defend Again</button>${result.feedUnlocked ? '<button class="primary" data-action="enter-feed">The Page Is Rearranging</button>' : ''}</div></footer>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  bindCardDrag() {
    const card = this.document.querySelector('#submission-card');
    const target = this.document.querySelector('#rank-one');
    if (!card || !target) return;
    let dragging = false; let offsetX = 0; let offsetY = 0;
    card.addEventListener('pointerdown', (event) => {
      dragging = true;
      const rect = card.getBoundingClientRect();
      const stageRect = this.document.querySelector('#game-stage')?.getBoundingClientRect();
      const scale = stageRect ? stageRect.width / 1280 : 1;
      offsetX = (event.clientX - rect.left) / scale; offsetY = (event.clientY - rect.top) / scale;
      card.setPointerCapture(event.pointerId); card.classList.add('dragging'); this.events.emit('audio:play', { name: 'drag' });
    });
    card.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const stageRect = this.document.querySelector('#game-stage')?.getBoundingClientRect();
      const scale = stageRect ? stageRect.width / 1280 : 1;
      const stageLeft = stageRect?.left ?? 0; const stageTop = stageRect?.top ?? 0;
      card.style.position = 'fixed';
      card.style.left = `${(event.clientX - stageLeft) / scale - offsetX}px`;
      card.style.top = `${(event.clientY - stageTop) / scale - offsetY}px`;
      card.style.width = `${Math.min(620, target.getBoundingClientRect().width / scale - 110)}px`; card.style.zIndex = '180';
    });
    card.addEventListener('pointerup', (event) => {
      if (!dragging) return; dragging = false; card.releasePointerCapture(event.pointerId);
      const rect = target.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) this.placeCardFirst();
      else { card.removeAttribute('style'); card.classList.remove('dragging'); }
    });
  }

  placeCardFirst() {
    const card = this.document.querySelector('#submission-card'); const target = this.document.querySelector('#rank-one');
    if (!card || !target || target.contains(card)) return;
    card.removeAttribute('style'); card.classList.remove('dragging'); target.querySelector('span')?.remove(); target.append(card); target.classList.add('filled');
    this.document.querySelector('#save-first-place').disabled = false;
    this.document.querySelector('#drag-instruction').textContent = 'Hold it there. The page is trying to remember the old arrangement.';
    this.events.emit('audio:play', { name: 'pin' });
    this.events.emit('ui:first-place-placed');
  }

  // Tearing the interaction layer down hands the play controls back, but only
  // if a run is actually on screen — this is also called on the way out to the
  // menu, where the controls must stay down.
  clearInteraction() {
    this.document.querySelector('#interaction-layer')?.replaceChildren();
    if (this.document.querySelector('[data-screen="runtime"]')) this.touchControls?.setPlaying(true);
  }

  // The final act's receipt. Reports what Act 4 actually measures: the rival's
  // average rating driven to zero, and what the act contributed to the run.
  showBossResults(result) {
    const won = result.won !== false;
    this.overlayRoot.innerHTML = `
      <section class="result-docket results-dialog" role="dialog" aria-modal="true" aria-labelledby="results-title">
        <span class="docket-tape"></span>
        <header class="result-heading"><div class="winner-seal">${won ? '#1' : 'X'}</div><div><p class="eyebrow">FINAL ACT RECEIPT</p><h2 id="results-title">${won ? 'AVERAGE RATING: 0.0' : 'OUT-REVIEWED'}</h2><p>${won ? 'It implemented everything. It is now unrated.' : 'It finished its game. You did not finish this fight.'}</p></div></header>
        <div class="result-score-line"><span>RUN SCORE</span><strong>${formatNumber(result.runScore ?? result.score)}</strong></div>
        ${this.ladderMarkup(result.runScore ?? result.score)}
        <dl class="result-ledger">
          <div><dt>Fight time</dt><dd>${formatTime(result.seconds)}</dd></div><div><dt>This act scored</dt><dd>${formatNumber(result.actScore ?? 0)}</dd></div>
          <div><dt>Best fight time</dt><dd>${formatTime(result.bestTime ?? result.seconds)}</dd></div><div><dt>Ratings remaining</dt><dd>${result.ratings}</dd></div>
        </dl>
        <footer class="result-footer"><small>RESULT STORED LOCALLY<br><span class="consent-note">By selecting CHASE AGAIN, you agree to the Player Enjoyment Agreement.</span></small><div><button data-action="return-menu">Main Menu</button><button class="primary" data-action="retry-run">Chase Again</button></div></footer>
      </section>`;
    this.bindOverlayActions();
    this.focusFirst(true);
  }

  showResults(result) {
    this.clearInteraction();
    // Act 4 has its own receipt. Routing a boss result through the climb dialog
    // crashed on `result.multiplier.toFixed` — a boss fight has no combo,
    // no stars and no collision count, so it cannot borrow that shape.
    if (result?.boss) { this.showBossResults(result); return; }
    this.overlayRoot.innerHTML = `
      <section class="result-docket results-dialog" role="dialog" aria-modal="true" aria-labelledby="results-title">
        <span class="docket-tape"></span>
        <header class="result-heading"><div class="winner-seal">${result.won ? '#1' : 'X'}</div><div><p class="eyebrow">${result.mode === 'rated' ? 'RATED RUN RECEIPT' : result.mode === 'remix' ? 'SEASON 2 RECEIPT' : result.mode === 'daily' ? `TODAY'S THEME · ${this.escape(result.theme.name)}` : result.practice ? 'Practice climb receipt' : 'Clean climb receipt'}</p><h2 id="results-title">${result.won && result.mode === 'remix' ? 'FIRST PLACE, AGAIN' : result.won ? 'FIRST PLACE ACHIEVED' : 'RANKING TEMPORARILY MISUNDERSTOOD'}</h2><p>${result.won && result.mode === 'remix' ? 'The sequel has justified its existence internally.' : result.won ? 'Inside this game. On this device. Please do not refresh.' : 'This run will be described as experimental.'}</p></div></header>
        <div class="result-score-line"><span>FINAL SCORE</span><strong>${formatNumber(result.score)}</strong></div>
        ${this.ladderMarkup(result.score)}
        <dl class="result-ledger">
          <div><dt>Completion time</dt><dd>${formatTime(result.time)}</dd></div><div><dt>Highest combo</dt><dd>x${result.multiplier.toFixed(1)}</dd></div>
          <div><dt>Stars collected</dt><dd>${result.stars}</dd></div><div><dt>Near misses</dt><dd>${result.nearMisses ?? 0}</dd></div>
          <div><dt>Constructive collisions</dt><dd>${result.hits}</dd></div><div><dt>Ratings remaining</dt><dd>${result.ratings}</dd></div>
        </dl>
        <div class="record-stamps">${result.isBestScore ? '<span>NEW BEST SCORE</span>' : ''}${result.isBestTime ? '<span>NEW FASTEST TIME</span>' : ''}</div>
        ${result.isBestScore || result.isBestTime ? '<p class="consent-note">Congratulations. Your enjoyment is now legally documented.</p>' : ''}
        <footer class="result-footer"><small>RESULT STORED LOCALLY<br><span class="consent-note">By selecting CHASE AGAIN, you agree to the Player Enjoyment Agreement.</span></small><div><button data-action="return-menu">Main Menu</button><button class="primary" data-action="retry-run">Chase Again</button></div></footer>
      </section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  openScoreboard(saveState, ghostStatus = {}) {
    const game = saveState?.game ?? {};
    const remixUnlocked = Number(game.votingCompletions ?? 0) > 0;
    this.overlayRoot.innerHTML = `<section class="paper-dialog score-dialog" role="dialog" aria-modal="true" aria-labelledby="score-title"><span class="tape dialog-tape"></span><div class="dialog-header"><div><p class="eyebrow">LOCAL SCOREBOOK</p><h2 id="score-title">Records</h2></div><button data-action="overlay-close">Close</button></div><h3 class="ledger-heading">The jam so far</h3><ol class="jam-ladder full">${standings(bestJamScore(game)).map((row) => `<li class="${row.you ? 'you' : ''}"><b>#${row.place}</b><span>${this.escape(row.title)}</span><strong>${formatNumber(row.score)}</strong></li>`).join('')}</ol><p class="subtle">The other twelve games are made up. Nobody is being beaten without their knowledge.</p><h3 class="ledger-heading">Your numbers</h3><dl class="score-ledger"><div><dt>Clean best</dt><dd>${formatNumber(game.bestScore)}</dd></div><div><dt>Clean fastest</dt><dd>${game.bestTime ? formatTime(game.bestTime) : '--:--'}</dd></div><div><dt>Rated best</dt><dd>${formatNumber(game.ratedBestScore)}</dd></div><div><dt>Rated fastest</dt><dd>${game.ratedBestTime ? formatTime(game.ratedBestTime) : '--:--'}</dd></div><div><dt>Clean first places</dt><dd>${formatNumber(game.completions)}</dd></div><div><dt>Rated first places</dt><dd>${formatNumber(game.ratedCompletions)}</dd></div><div><dt>Climb ghost</dt><dd>${ghostStatus.climb ? `SAVED · ${formatTime(ghostStatus.climbTime)}` : ghostStatus.climbNeedsNewRoute ? 'NEEDS NEW ROUTE' : 'NONE YET'}</dd></div><div><dt>Season 2 best</dt><dd>${formatNumber(game.remixBestScore)}</dd></div><div><dt>Season 2 fastest</dt><dd>${game.remixBestTime ? formatTime(game.remixBestTime) : '--:--'}</dd></div><div><dt>Season 2 first places</dt><dd>${formatNumber(game.remixCompletions)}</dd></div><div><dt>Voting defenses</dt><dd>${formatNumber(game.votingCompletions)}</dd></div><div><dt>Best defense time</dt><dd>${game.votingBestTime ? formatTime(game.votingBestTime) : '--:--'}</dd></div><div><dt>Best defended rank</dt><dd>${game.votingBestRank ? `#${game.votingBestRank}` : '--'}</dd></div><div><dt>Best defense score</dt><dd>${formatNumber(game.votingBestScore)}</dd></div><div><dt>Feed runs</dt><dd>${formatNumber(game.feedCompletions)}</dd></div><div><dt>Best feed time</dt><dd>${game.feedBestTime ? formatTime(game.feedBestTime) : '--:--'}</dd></div><div><dt>Best feed score</dt><dd>${formatNumber(game.feedBestScore)}</dd></div><div><dt>Boss wins</dt><dd>${formatNumber(game.bossCompletions)}</dd></div><div><dt>Best boss time</dt><dd>${game.bossBestTime ? formatTime(game.bossBestTime) : '--:--'}</dd></div><div><dt>Best boss score</dt><dd>${formatNumber(game.bossBestScore)}</dd></div><div><dt>Clean full run</dt><dd>${game.fullRunBestScore ? `${formatNumber(game.fullRunBestScore)} · ${formatNumber(game.fullRunBestActs)} acts` : '--'}</dd></div><div><dt>Rated full run</dt><dd>${game.ratedFullRunBestScore ? `${formatNumber(game.ratedFullRunBestScore)} · ${formatNumber(game.ratedFullRunBestActs)} acts` : '--'}</dd></div></dl><p class="subtle">Climb records cover Act 1 alone so they stay comparable. Full-run records carry the whole run and note how many acts it reached.</p><section class="enjoyment-agreement"><h3>PLAYER ENJOYMENT AGREEMENT</h3><p>By attempting to beat your own high score, personal best, fastest time, highest rank, or any other number previously achieved by you, you hereby confirm that you experienced, at minimum, a small but legally sufficient amount of fun during the attempt. Fun may include excitement, mild amusement, satisfaction, spite, stubborn determination, or saying &ldquo;one more run&rdquo; when you absolutely should have stopped. Failure to enjoy yourself does not entitle you to compensation, damages, additional stars, a better score, or your time back. By continuing to play, you acknowledge that any repeated attempts to improve your score were undertaken voluntarily and therefore this game was, technically, fun. Probably.</p><p class="finer">&ldquo;Fun&rdquo; is defined loosely. Complaining while continuing to play still counts.</p></section><p class="subtle">One climb ghost is kept — your fastest Clean or Rated run — and it races alongside you in every mode, including Practice and Season 2.</p><p class="subtle">No remote leaderboard is required. Records and best-run ghosts stay on this device.</p></section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  openSettings(values) {
    this.overlayRoot.innerHTML = `<section class="paper-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title"><span class="tape dialog-tape"></span><div class="dialog-header"><div><p class="eyebrow">ADJUST ANYTHING EXCEPT THE RESULT</p><h2 id="settings-title">Settings</h2></div><button data-action="overlay-close">Close</button></div><form id="settings-form" class="settings-form"><label>Master volume <input name="masterVolume" type="range" min="0" max="1" step="0.05" value="${values.masterVolume}"></label><label>Music volume <input name="musicVolume" type="range" min="0" max="1" step="0.05" value="${values.musicVolume}"></label><label>Effects volume <input name="effectsVolume" type="range" min="0" max="1" step="0.05" value="${values.effectsVolume}"></label><label>Narration volume <input name="narrationVolume" type="range" min="0" max="1" step="0.05" value="${values.narrationVolume}"></label><label>Text size <input name="textScale" type="range" min="0.9" max="1.35" step="0.05" value="${values.textScale}"></label><label class="check-row"><input name="reducedMotion" type="checkbox" ${values.reducedMotion ? 'checked' : ''}> Reduce motion</label><label class="check-row"><input name="showRunTimer" type="checkbox" ${values.showRunTimer !== false ? 'checked' : ''}> Show run timer</label><label class="check-row"><input name="showLocalGhost" type="checkbox" ${values.showLocalGhost !== false ? 'checked' : ''}> Show local best-run ghost</label></form><div class="dialog-actions"><button data-action="overlay-close">Cancel</button><button class="primary" data-action="settings-apply">Apply</button></div></section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  openCredits() {
    // The roll is a joke about one person doing every job, so every card names
    // the same person differently. The AI credit is the exception: it is plain
    // and honest, because a disclosure that winks is not a disclosure.
    const roll = [
      ['Game Design', 'Me'],
      ['Programming', 'Also Me'],
      ['Level Design', 'Me Again'],
      ['Writing', 'Unfortunately, Me'],
      ['Voice of the Narrator', 'The Guy Holding the Microphone'],
      ['Additional Voice Direction', 'The Same Guy'],
      ['Music', 'SevenFoldStories'],
      ['Sound Design', 'Me, But Louder'],
      ['Art Direction', 'That Dude I See in the Mirror'],
      ['Gameplay Testing', 'Me<br>A Lot'],
      ['Balance Testing', 'My Ghost<br>Then Me Trying to Beat My Ghost'],
      ['Quality Assurance', 'Some Say James Did It'],
      ['Project Management', 'Nobody Was Qualified'],
      ['Scope Management', 'The Backpack Was Thrown Away'],
      ['AI-Assisted Development',
        'AI tools assisted with production inside a custom workflow developed, '
        + 'directed, tested, and repeatedly yelled at by the developer.'],
      ['Human Responsible for All This', 'Still Me'],
      ['Special Thanks', 'Everyone who played it before I was done messing with it.'],
      ['Extra Special Thanks',
        'Anyone who told me what was broken instead of just saying &ldquo;looks cool.&rdquo;'],
    ];
    const cards = roll
      .map(([role, name]) => `<div class="credit-card"><dt>${role}</dt><dd>${name}</dd></div>`)
      .join('');
    // Played as one more absurd credit card rather than a policy page, which is
    // the only way this lands without turning the game into a manifesto.
    const endOfLife = `<div class="credit-eol">
      <h3>END-OF-LIFE PLAN</h3>
      <p>Someday I will stop updating this game.</p>
      <p>Tragic, I know.</p>
      <p>The good news is the game does not need me to keep existing.</p>
      <ul>
        <li>No required account.</li>
        <li>No required online authentication.</li>
        <li>No developer-run server required to play.</li>
        <li>No mandatory cloud service holding the game hostage.</li>
      </ul>
      <p>The complete game is intended to remain playable as a self-contained build
      even after active support ends. If an optional online feature is ever added
      and later disappears, the actual game should continue working without it.</p>
      <p>In other words:</p>
      <p class="credit-punch">When I stop maintaining the game, you still have the game.</p>
      <p>Apparently this needed to be said.</p>
      <h3>SERVER SHUTDOWN PLAN</h3>
      <p class="credit-punch">There is no server.</p>
    </div>`;
    this.overlayRoot.innerHTML = `<section class="paper-dialog credits-dialog" role="dialog" aria-modal="true" aria-labelledby="credits-title"><span class="tape dialog-tape"></span><div class="dialog-header"><div><p class="eyebrow">RESPONSIBLY FINISHED-LOOKING</p><h2 id="credits-title">First Place, Obviously</h2></div><button data-action="overlay-close">Close</button></div><dl class="credit-roll">${cards}</dl>${endOfLife}<p class="credit-signoff">FIRST PLACE, OBVIOUSLY<br><span>Thanks for playing.</span></p></section>`;
    // Without this the Close button renders, focuses, and does nothing: the
    // dialog is a dead end, and there is no Escape handler anywhere to fall
    // back on. Every other overlay opener binds; this one was missed, and it
    // trapped a player on the credits screen.
    this.bindOverlayActions(); this.focusFirst(true);
  }

  openEndOfLife() {
    this.overlayRoot.innerHTML = `<section class="paper-dialog" role="dialog" aria-modal="true" aria-labelledby="eol-title"><span class="tape dialog-tape"></span><div class="dialog-header"><div><p class="eyebrow">BUILT TO REMAIN PLAYABLE</p><h2 id="eol-title">Preservation</h2></div><button data-action="overlay-close">Close</button></div><p>This is a self-contained browser build. It uses no account, hosted leaderboard, analytics service, remote asset host, or required server.</p><p>Download the itch ZIP, extract it, and serve the folder with any basic static web server. Save data can be exported as human-readable JSON. Best-run ghost trajectories are local-only browser data and never require a server.</p><p class="subtle">The ranking is local, the joke is local, and first place remains available when the original page is gone.</p></section>`;
    this.bindOverlayActions(); this.focusFirst(true);
  }

  closeOverlay() { this.overlayRoot.replaceChildren(); this.focusFirst(); }
  isOverlayOpen() { return this.overlayRoot.childElementCount > 0; }

  setInputMethod(method) {
    this.document.querySelector('#app').dataset.inputMethod = method;
    const hint = this.document.querySelector('#run-hint');
    if (!hint) return;
    this.inputMethod = method;
    hint.textContent = method === 'gamepad' ? 'STICK MOVE · A JUMP · X/RB DASH · LB STRIKE · MENU PAUSE' : method === 'pointer' ? 'CLICK MENUS · DRAG FINAL CARD · ESC PAUSE' : 'A/D MOVE · SPACE JUMP · SHIFT DASH · F STRIKE · ESC PAUSE';
  }

  toast(message) {
    const node = this.document.createElement('div'); node.className = 'toast'; node.textContent = message; this.toastRoot.append(node);
    this.document.defaultView.setTimeout(() => node.remove(), 2600);
  }

  bindScreenActions() { this.screenRoot.querySelectorAll('[data-action]').forEach((element) => { if (!element.dataset.bound) { element.dataset.bound = '1'; element.addEventListener('click', () => this.handleAction(element.dataset.action, element)); } }); }
  bindOverlayActions() { this.overlayRoot.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', () => this.handleAction(element.dataset.action, element))); }
  bindViewportActions() { this.viewportNoticeRoot?.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', () => this.handleAction(element.dataset.action, element))); }

  handleAction(action, element) {
    if (action === 'import-save') { this.events.emit('audio:play', { name: 'menuConfirm' }); this.importInput.click(); return; }
    if (action === 'settings-apply') {
      const data = new FormData(this.document.querySelector('#settings-form'));
      this.events.emit('ui:settings-apply', { masterVolume: Number(data.get('masterVolume')), musicVolume: Number(data.get('musicVolume')), effectsVolume: Number(data.get('effectsVolume')), narrationVolume: Number(data.get('narrationVolume')), textScale: Number(data.get('textScale')), reducedMotion: data.get('reducedMotion') === 'on', showRunTimer: data.get('showRunTimer') === 'on', showLocalGhost: data.get('showLocalGhost') === 'on' });
      return;
    }
    this.events.emit('audio:play', { name: action === 'first-place-save' ? 'stamp' : 'menuConfirm' });
    // The invincibility toggle lives on the dialog, so both entry points read it.
    const invincible = Boolean(this.document.querySelector('#judge-invincible')?.checked);
    if (action === 'practice-start') { this.events.emit('ui:practice-start', { zone: element.dataset.zone, invincible }); return; }
    if (action === 'judge-start') { this.events.emit('ui:judge-start', { target: element.dataset.target, invincible }); return; }
    if (action === 'visual-novel-choice') { this.events.emit('ui:visual-novel-choice', { choice: element.dataset.choice }); return; }
    if (action === 'place-first') { this.placeCardFirst(); return; }
    if (action === 'recording-play') { this.events.emit('ui:recording-play', { id: element.dataset.cue }); return; }
    this.events.emit(`ui:${action}`);
  }

  focusFirst(overlay = false) { const root = overlay ? this.overlayRoot : this.screenRoot; root.querySelector('button:not(:disabled), input:not(:disabled), [tabindex="0"]')?.focus({ preventScroll: true }); }
  escape(value) { const node = this.document.createElement('span'); node.textContent = String(value ?? ''); return node.innerHTML; }
}
