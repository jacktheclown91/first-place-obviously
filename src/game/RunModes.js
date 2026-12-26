import { themeForDay } from './DailyJam.js';

export const RUN_MODES = Object.freeze({
  clean: Object.freeze({
    id: 'clean', label: 'CLEAN', ratings: 3, starMultiplier: 1, comboTimer: 2.6, comboDecay: 0.72,
    competitive: true, practice: false,
    allowRespawnCheckpoints: true, allowPersistentContinue: true,
    collapseDelayMultiplier: 1, worldSpeedMultiplier: 1, hazardSpeedMultiplier: 1, floodMultiplier: 1,
  }),
  practice: Object.freeze({
    id: 'practice', label: 'PRACTICE', ratings: 3, starMultiplier: 1, comboTimer: 2.6, comboDecay: 0.72,
    competitive: false, practice: true,
    allowRespawnCheckpoints: true, allowPersistentContinue: true,
    collapseDelayMultiplier: 1, worldSpeedMultiplier: 1, hazardSpeedMultiplier: 1, floodMultiplier: 1,
  }),
  rated: Object.freeze({
    id: 'rated', label: 'RATED', ratings: 1, starMultiplier: 2, comboTimer: 1.3, comboDecay: 1.44,
    competitive: true, practice: false,
    allowRespawnCheckpoints: false, allowPersistentContinue: false,
    collapseDelayMultiplier: 1, worldSpeedMultiplier: 1, hazardSpeedMultiplier: 1, floodMultiplier: 1,
  }),
  remix: Object.freeze({
    id: 'remix', label: 'SEASON 2', ratings: 3, starMultiplier: 1.5, comboTimer: 2.6, comboDecay: 0.72,
    competitive: false, practice: false,
    allowRespawnCheckpoints: true, allowPersistentContinue: false,
    collapseDelayMultiplier: 0.7, worldSpeedMultiplier: 1.25, hazardSpeedMultiplier: 1.25, floodMultiplier: 1.2,
  }),
  voting: Object.freeze({
    id: 'voting', label: 'VOTING', ratings: 3, starMultiplier: 1, comboTimer: 2.6, comboDecay: 0.72,
    competitive: false, practice: false,
    allowRespawnCheckpoints: true, allowPersistentContinue: false,
    collapseDelayMultiplier: 1, worldSpeedMultiplier: 1, hazardSpeedMultiplier: 1, floodMultiplier: 1,
  }),
});

/**
 * Judge access. A jam judge has minutes, not the twenty a full climb takes, and
 * every act after the first is normally locked behind completing the one before
 * it — so the two newest acts were effectively unreachable for review.
 *
 * It is deliberately non-competitive and marked as practice, so nothing entered
 * this way can reach the competitive records or the best-run ghosts. Damage is
 * suppressed rather than the world being made easier, so a judge sees the real
 * level at its real pacing without a run ending mid-look.
 */
const judge = Object.freeze({
  id: 'judge', label: 'JUDGE', ratings: 3, starMultiplier: 1, comboTimer: 2.6, comboDecay: 0.72,
  competitive: false, practice: true, invincible: true,
  allowRespawnCheckpoints: true, allowPersistentContinue: false,
  collapseDelayMultiplier: 1, worldSpeedMultiplier: 1, hazardSpeedMultiplier: 1, floodMultiplier: 1,
});

export function getRunMode(mode = 'clean') {
  if (mode === 'judge') return judge;
  if (mode === 'daily') {
    const theme = themeForDay();
    // Not competitive: a changed rule must never write a Clean or Rated record,
    // or replace the best-run ghost.
    return Object.freeze({
      ...RUN_MODES.clean, id: 'daily', label: "TODAY'S THEME", competitive: false, allowPersistentContinue: false,
      ...theme.mode, theme, player: theme.player,
    });
  }
  return RUN_MODES[mode] ?? RUN_MODES.clean;
}
