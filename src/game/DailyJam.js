// Today's Theme: the same climb with one rule changed, picked by the date.
//
// Everyone who plays on the same day gets the same rule, worked out from their
// own calendar, so nothing has to be fetched. Each theme changes one thing a
// player can feel within the first few jumps.
export const DAILY_THEMES = Object.freeze([
  { id: 'gravity', name: 'GRAVITY WAS OPTIONAL', rule: 'Everything falls slower, including you.', player: { gravity: 0.68 }, mode: { starMultiplier: 1.2 } },
  { id: 'deadline', name: 'THE DEADLINE MOVED UP', rule: 'The flood is faster. Stars pay 1.5x.', mode: { floodMultiplier: 1.6, starMultiplier: 1.5 } },
  { id: 'polish', name: 'EXTRA POLISH', rule: 'Every surface is slippery. You asked for polish.', player: { grip: 0.3 }, mode: { starMultiplier: 1.3 } },
  { id: 'speedrun', name: 'SPEEDRUN CATEGORY', rule: 'You run faster. So does the website.', player: { speed: 1.28 }, mode: { worldSpeedMultiplier: 1.4, hazardSpeedMultiplier: 1.3 } },
  { id: 'untested', name: 'NOBODY PLAYTESTED THIS', rule: 'Collapsing platforms collapse almost immediately.', mode: { collapseDelayMultiplier: 0.45, starMultiplier: 1.3 } },
  { id: 'combo', name: 'IT IS ALL ABOUT THE COMBO', rule: 'Stars pay double. The combo runs out twice as fast.', mode: { starMultiplier: 2, comboTimer: 1.3, comboDecay: 1.44 } },
  { id: 'onestar', name: 'ONE BAD REVIEW', rule: 'One rating. Stars pay 2.5x.', mode: { ratings: 1, starMultiplier: 2.5 } },
].map((theme) => Object.freeze({ player: {}, ...theme })));

/** The player's own calendar date, as YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayNumber(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}

export function themeForDay(key = dayKey()) {
  const index = dayNumber(key) % DAILY_THEMES.length;
  return DAILY_THEMES[(index + DAILY_THEMES.length) % DAILY_THEMES.length];
}

/** Today's stored result, or a blank one if the save is from another day. */
export function dailyRecord(game = {}, key = dayKey()) {
  const stored = game?.daily;
  const blank = { day: key, best: 0, wins: 0 };
  return stored?.day === key ? { ...blank, ...stored } : { ...blank, streak: Number(stored?.streak ?? 0), lastWin: stored?.lastWin ?? null };
}

/** Records a finished daily climb and returns the updated record. */
export function recordDaily(game, key, score) {
  const record = dailyRecord(game, key);
  const isBest = score > record.best;
  record.best = Math.max(record.best, score);
  if (record.lastWin !== key) {
    const consecutive = record.lastWin && dayNumber(key) - dayNumber(record.lastWin) === 1;
    record.streak = consecutive ? Number(record.streak ?? 0) + 1 : 1;
    record.lastWin = key;
  }
  record.wins += 1;
  game.daily = record;
  return { ...record, isBest };
}

/** A streak only still stands if the last win was today or yesterday. */
export function currentStreak(game = {}, key = dayKey()) {
  const daily = game?.daily;
  if (!daily?.lastWin) return 0;
  return dayNumber(key) - dayNumber(daily.lastWin) <= 1 ? Number(daily.streak ?? 0) : 0;
}
