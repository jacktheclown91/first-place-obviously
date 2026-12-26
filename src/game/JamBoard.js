// The rest of the jam.
//
// The theme is High Score Chasers and there was nobody to chase. These twelve
// games do not exist, nothing is sent anywhere, and the menu says so. They are
// fixed numbers so a score means the same thing on every visit.
export const JAM_ENTRIES = Object.freeze([
  { title: 'UNTITLED (2)', score: 2500, review: 'It loads.' },
  { title: 'CUBE MOVES', score: 6000, review: 'The cube moves.' },
  { title: 'SNAKE BUT SAD', score: 12000, review: 'I called my dad after.' },
  { title: 'MY FIRST GAME, BE NICE', score: 20000, review: 'We were nice.' },
  { title: 'INVENTORY: THE GAME', score: 32000, review: 'Ran out of pockets.' },
  { title: 'GOOSE DENTIST', score: 46000, review: 'Geese have teeth now?' },
  { title: 'POTION SHOP DIVORCE', score: 64000, review: 'She got the cauldron.' },
  { title: 'ONE-BUTTON FUNERAL', score: 85000, review: 'I pressed it too early.' },
  { title: 'DECKBUILDER ABOUT SOUP', score: 110000, review: 'Broth is overpowered.' },
  { title: 'LIGHTHOUSE FEELINGS', score: 145000, review: 'Cried. Not sure at what.' },
  { title: 'COUCH CO-OP, NO COUCH', score: 190000, review: 'We stood the whole time.' },
  { title: 'ACTUALLY FINISHED', score: 250000, review: 'It has a pause menu.' },
]);

/** How many entries a score beats. */
export function entriesBeaten(score) {
  return JAM_ENTRIES.filter((entry) => Number(score) > entry.score).length;
}

/** Placement on the board, counting the player's own entry. */
export function placementFor(score) { return JAM_ENTRIES.length + 1 - entriesBeaten(score); }

export function nextEntry(score) { return JAM_ENTRIES[entriesBeaten(score)] ?? null; }

/** The whole board from the top, with the player slotted in. */
export function standings(score) {
  const rows = JAM_ENTRIES.map((entry) => ({ ...entry, you: false }));
  if (Number(score) > 0) rows.push({ title: 'FIRST PLACE, OBVIOUSLY', score: Number(score), review: '', you: true });
  return rows.sort((a, b) => b.score - a.score || Number(a.you) - Number(b.you))
    .map((row, index) => ({ ...row, place: index + 1 }));
}

/** The player's row with its neighbours, for a results screen. */
export function neighbours(score) {
  const rows = standings(score);
  const at = rows.findIndex((row) => row.you);
  if (at < 0) return [];
  const from = Math.max(0, Math.min(rows.length - 3, at - 1));
  return rows.slice(from, from + 3);
}

/** Best score this save has ever reached, whichever mode it came from. */
export function bestJamScore(game = {}) {
  return Math.max(0, ...['bestScore', 'ratedBestScore', 'remixBestScore', 'fullRunBestScore', 'ratedFullRunBestScore',
    'votingBestScore', 'feedBestScore', 'bossBestScore'].map((key) => Number(game?.[key] ?? 0)));
}

/** Watches a live score and reports each entry the first time it is passed. */
export class JamBoard {
  constructor(score = 0) {
    this.beaten = entriesBeaten(score);
    this.passedThisRun = 0;
  }

  update(score) {
    const beaten = entriesBeaten(score);
    if (beaten <= this.beaten) return null;
    // Several can fall to one big bonus. Announce the best of them.
    this.passedThisRun += beaten - this.beaten;
    this.beaten = beaten;
    return { entry: JAM_ENTRIES[beaten - 1], placement: placementFor(score), top: beaten === JAM_ENTRIES.length };
  }

  chip(score) {
    const target = nextEntry(score);
    if (!target) return { title: 'NOBODY LEFT', score: 0, progress: 1, top: true };
    const floor = JAM_ENTRIES[entriesBeaten(score) - 1]?.score ?? 0;
    return {
      title: target.title,
      score: target.score,
      progress: Math.max(0, Math.min(1, (Number(score) - floor) / (target.score - floor))),
      top: false,
    };
  }
}
