// One shared Visual Novel layout with three narrative variations.
//
// The choice used to be forgotten the moment the overlay closed: two of the
// three answers produced an identical route, and the platform past the choice
// read YOUR ANSWER IS NOW CANON regardless of what was picked. Here the level
// itself rewrites to quote the decision back, which is cheap because the
// dialogue platforms are already the thing the player walks on.
//
// Nothing branches physically. Only text, a companion, and two callbacks later
// in the run change, which buys a system that feels far larger than it is.
export const VN_OUTCOMES = Object.freeze({
  love: Object.freeze({
    id: 'love',
    companion: Object.freeze({
      id: 'five-star-romance',
      file: 'FIVE_STAR_ROMANCE.exe',
      mood: 'smitten',
      // Stays unusually close, which is the joke.
      followDistance: 78,
      accent: '#f0a6c0',
      reaction: '♥',
    }),
    // Keyed by platform id: the level quotes the answer back.
    platformText: Object.freeze({
      'vn-choice-left': 'I LOVE YOU',
      'vn-choice-right': 'SHE HEARD THAT',
      'vn-dialogue-b': 'YOU SAID YOU LOVE ME',
      'vn-skip': 'WE HAVE BEEN DATING FOR NINE SECONDS',
      'vn-text-bridge': 'WE SHOULD PROBABLY LEARN EACH OTHER’S NAMES',
      'vn-exit': 'WAIT. THAT’S IT?',
    }),
    // A callback ten minutes later in Scope Creep.
    datingSystem: 'DATING SYSTEM (WE DID THIS ALREADY)',
    submissionTag: 'high-score · platformer · romance',
  }),
  average: Object.freeze({
    id: 'average',
    companion: Object.freeze({
      id: 'rating-optimizer',
      file: 'RATING_OPTIMIZER.exe',
      mood: 'unimpressed',
      // Keeps its distance. It knows exactly what this is.
      followDistance: 150,
      accent: '#f3c85b',
      reaction: '+0.2',
    }),
    platformText: Object.freeze({
      'vn-choice-left': 'I LOVE AVERAGES',
      'vn-choice-right': 'WOW. OKAY.',
      'vn-dialogue-b': 'YOU SAID YOU LOVE AVERAGES',
      'vn-skip': 'NOBODY HAS EVER SAID THAT TO ME',
      'vn-text-bridge': 'MY RATING DIDN’T EVEN GO UP',
      'vn-exit': 'MY RATING BETTER COUNT.',
    }),
    datingSystem: 'DATING SYSTEM (IT WENT FINE I THINK)',
    submissionTag: 'high-score · platformer · dating sim?',
  }),
  skip: Object.freeze({
    id: 'skip',
    companion: Object.freeze({
      id: 'technically-a-visual-novel',
      file: 'TECHNICALLY_A_VISUAL_NOVEL.zip',
      mood: 'reluctant',
      followDistance: 190,
      accent: '#9fb2b8',
      reaction: '...',
    }),
    platformText: Object.freeze({
      'vn-choice-left': 'YOU LITERALLY SKIPPED ME',
      'vn-choice-right': 'THIS STILL COUNTS',
      'vn-dialogue-b': 'YOU SKIPPED THE ROMANCE',
      'vn-skip': 'THIS STILL COUNTS',
      'vn-text-bridge': 'IT’S A VISUAL NOVEL NOW. TECHNICALLY.',
      'vn-exit': 'THIS WAS BARELY A VISUAL NOVEL.',
    }),
    datingSystem: 'DATING SYSTEM (TECHNICALLY)',
    submissionTag: 'high-score · platformer · technically a visual novel',
  }),
});

export function vnOutcome(choice) {
  return VN_OUTCOMES[choice] ?? null;
}

// Rewrites the Visual Novel platforms to quote the answer. Safe to call more
// than once, and a no-op for an unknown choice.
export function applyVnOutcome(level, choice) {
  const outcome = vnOutcome(choice);
  if (!outcome) return false;
  for (const platform of level.platforms) {
    const text = outcome.platformText[platform.id];
    if (text !== undefined) platform.title = text;
    if (platform.id === 'scope-dating') platform.title = outcome.datingSystem;
  }
  return true;
}
