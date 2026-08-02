// Act 4's boss: the rival submission that actually finished.
//
// One fight, not three. The earlier roster was three parameter variations on the
// same pattern, which reads as filler at the exact moment the game should be
// landing its climax. This is a single scripted encounter with three phases and
// a bespoke attack set.
//
// The foil is the whole point. Your game faked a crafting update and threw it
// away twenty seconds ago; this one shipped everything it promised, on time,
// and reviewed well for it. It taunts the player about the abandoned update, and
// in its final phase it attacks with the axe from the recipe you never crafted.
//
// The arena keeps the wreckage of that update — the thrown backpack, torn recipe
// pages, a dead crafting panel — so the act reads as one continuous idea rather
// than a joke followed by an unrelated fight.

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const ARENA_FLOOR_Y = 610;

export const BURST_PER_HIT = 0.26;
export const BURST_DECAY_PER_SECOND = 0.01;
// Disc hits needed to wear the Critical Acclaim shield down. The disc is the
// only thing that touches it, which finally gives the Act 3 verb a job in Act 4.
export const SHIELD_DISC_HITS = 3;

const platform = (id, x, y, width, type, extra = {}) => ({
  id, x, baseX: x, y, baseY: y, width, height: extra.height ?? 32, type, title: '',
  runtimeX: x, runtimeY: y, active: true, collisionEnabled: true,
  zone: 'boss', rotation: 0, scenery: false, breakable: extra.breakable ?? false,
});

/**
 * Phases are authored, not derived, so the fight is reproducible and the
 * certification can drive it deterministically.
 *
 * `rating` is the health bar and is never called HP: damage is dealt to the
 * boss's average rating, which is the only number this game has ever cared
 * about, and the number the player has spent three acts chasing.
 */
export const PHASES = Object.freeze([
  {
    id: 'positive',
    label: 'OVERWHELMINGLY POSITIVE',
    // Teaches the fight: readable volleys, a slam that opens a punish window.
    until: 4.0,
    interval: 2.4,
    attacks: ['reviews', 'slam'],
    driftSpeed: 0.45,
    drift: 230,
  },
  {
    id: 'acclaim',
    label: 'CRITICAL ACCLAIM',
    // Shielded. Ordinary attacks bounce; only the Star Burst removes it, which
    // is the entire reason the act's new verb exists.
    until: 4.0,
    interval: 1.85,
    attacks: ['reviews', 'reviews'],
    driftSpeed: 0.62,
    drift: 300,
    shielded: true,
  },
  {
    id: 'desperate',
    label: 'DESPERATE',
    // Faster, combos, and it starts throwing the axe from the recipe you
    // abandoned. Two arena ledges break away.
    until: 0,
    interval: 1.45,
    attacks: ['reviews', 'axe', 'slam', 'axe'],
    driftSpeed: 0.85,
    drift: 380,
  },
]);

export const TAUNTS = Object.freeze({
  positive: ['I FINISHED MINE.'],
  acclaim: ['THE CRITICS AGREED.', 'DID YOU EVEN CRAFT THE AXE?'],
  desperate: ['I IMPLEMENTED EVERYTHING.', 'YOU THREW YOURS AWAY.'],
});

export function createBossArena() {
  const g = ARENA_FLOOR_Y;
  const platforms = [
    platform('boss-floor', 0, g, ARENA_WIDTH, 'boss-floor', { height: 44 }),
    platform('boss-ledge-l', 110, g - 172, 240, 'boss-ledge', { breakable: true }),
    platform('boss-ledge-r', 930, g - 172, 240, 'boss-ledge', { breakable: true }),
    platform('boss-ledge-c', 520, g - 300, 240, 'boss-ledge'),
  ];

  return {
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    floorY: g,
    platforms,
    projectiles: [],
    axes: [],
    shockwaves: [],
    boss: {
      id: 'boss-indie-darling',
      name: 'GENERIC INDIE DARLING',
      tagline: 'DELUXE EDITION · FEATURE COMPLETE',
      ratings: '12,481 RATINGS',
      rating: 7.0,
      maxRating: 7.0,
      x: 470, y: 205, width: 340, height: 190,
      runtimeX: 470, runtimeY: 205,
      phaseIndex: 0,
      shielded: false,
      shieldBroken: false,
      attackTimer: 1.6,
      comboStep: 0,
      slamTimer: 0,
      stunTimer: 0,
      phase: 0,
      taunt: null,
      tauntTimer: 0,
      defeated: false,
    },
    // The wreckage of the abandoned update, left where it landed.
    props: {
      backpack: { x: 1090, y: g - 46 },
      pages: [
        { x: 190, y: g - 12, rot: -0.3 }, { x: 320, y: g - 8, rot: 0.22 },
        { x: 700, y: g - 14, rot: 0.4 }, { x: 860, y: g - 9, rot: -0.16 },
        { x: 430, y: g - 10, rot: 0.08 },
      ],
      deadPanel: { x: 60, y: 120 },
    },
  };
}

export function currentPhase(boss) {
  return PHASES[Math.max(0, Math.min(PHASES.length - 1, boss.phaseIndex))];
}

export function ratingLabel(value) {
  return Math.max(0, value).toFixed(1);
}
