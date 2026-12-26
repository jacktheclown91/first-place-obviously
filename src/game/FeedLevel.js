// The Trending Feed: the third act, where the ranking page turns sideways.
//
// This level lives in its own horizontal coordinate space rather than being
// bolted onto the vertical world, because almost nothing transfers: the camera
// tracks x, the threat advances from the left instead of chasing up or down,
// and progress is measured in distance travelled rather than height gained.
//
// The design rule is that combat graduates here. In the descent a rival could be
// ignored; here ranged rivals sit across gaps you cannot cross while being shot,
// and LOAD MORE gates refuse to open until their group is cleared. The player
// keeps every earlier verb and gains one: a dash that strikes.

export const FEED_LENGTH = 9600;
export const FEED_HEIGHT = 720;
export const FEED_GROUND_Y = 560;
// The feed scrolls whether or not the player does. Falling behind this edge
// costs a rating, matching the recount's rule so the punishment is familiar.
export const FEED_SCROLL_SPEED = 96;
export const FEED_START_X = 220;
// How far behind the scroll edge the player may drift before it bites.
export const FEED_EDGE_GRACE = 90;
// The edge never trails further than this behind the furthest point reached, so
// it is a constant presence rather than a threat that only exists if the player
// stops for half a minute. Stop moving and it closes this distance in seconds.
export const FEED_EDGE_WINDOW = 860;
// A rival's shot travels this fast and expires at the edge of the screen.
export const PROJECTILE_SPEED = 330;

// Where wreckage from the Act 2 descent comes to rest once the page has
// rearranged itself. These are set dressing only: they are never added to the
// level's platforms, never collidable, and never carry a gate group. The feed
// owns the positions because they are part of its composition, not the
// transition's.
//
// Placed heaviest around the opening runway, which is where the player has time
// to look at anything, and thinning out along the level.
export const FEED_DEBRIS_SLOTS = Object.freeze([
  { x: 120, y: 470, rot: -0.34, depth: 'back' },
  { x: 520, y: 596, rot: 0.12, depth: 'back' },
  { x: 880, y: 428, rot: 0.46, depth: 'back' },
  { x: 1240, y: 604, rot: -0.18, depth: 'front' },
  { x: 1610, y: 372, rot: 0.28, depth: 'back' },
  { x: 2020, y: 588, rot: -0.52, depth: 'back' },
  { x: 2380, y: 452, rot: 0.2, depth: 'back' },
  { x: 2860, y: 610, rot: 0.38, depth: 'front' },
  { x: 3320, y: 400, rot: -0.26, depth: 'back' },
  { x: 3980, y: 592, rot: 0.44, depth: 'back' },
  { x: 4620, y: 436, rot: -0.4, depth: 'back' },
  { x: 5240, y: 600, rot: 0.16, depth: 'back' },
]);

const platform = (id, x, y, width, type, title = '', extra = {}) => ({
  id, x, baseX: x, y, baseY: y, width, height: extra.height ?? 46, type, title,
  runtimeX: x, runtimeY: y, active: true, collisionEnabled: true,
  // A gate stays solid until every rival in its group is cleared, and is a
  // real wall rather than a ledge: the player must not walk through it.
  gateGroup: extra.gateGroup ?? null,
  advert: extra.advert ?? false,
  blocking: extra.blocking ?? Boolean(extra.gateGroup),
  checkpoint: extra.checkpoint ?? false,
  zone: 'feed', rotation: extra.rotation ?? 0,
});

const rival = (id, x, y, title, extra = {}) => ({
  id, x, baseX: x, y, baseY: y,
  width: extra.width ?? 74, height: extra.height ?? 92,
  runtimeX: x, runtimeY: y,
  title,
  group: extra.group ?? null,
  // Ranged rivals fire on a cycle; the offset stops a group firing in unison.
  ranged: extra.ranged !== false,
  fireInterval: extra.fireInterval ?? 2.1,
  fireTimer: extra.fireTimer ?? (extra.fireOffset ?? 0),
  hits: extra.hits ?? 1,
  defeated: false,
  phase: extra.phase ?? 0,
  bob: extra.bob ?? 5,
  // An advert's X is a target like any other, so the strike and the disc both
  // close it with no extra control. It is not a rival and is not counted as one.
  advert: extra.advert ?? false,
});

const ADVERT_WIDTH = 230;
const ADVERT_HEIGHT = 212;
const ADVERT_X_SIZE = 38;

// A pop-up is a solid window with one weak point. It can be closed for points or
// jumped over entirely, so it costs time and never locks the route.
const advert = (id, x, title) => ({
  window: platform(id, x, FEED_GROUND_Y - ADVERT_HEIGHT, ADVERT_WIDTH, 'feed-advert', title, {
    gateGroup: id, height: ADVERT_HEIGHT, advert: true,
  }),
  close: rival(`${id}-x`, x + ADVERT_WIDTH - ADVERT_X_SIZE - 4, FEED_GROUND_Y - ADVERT_HEIGHT + 4, 'X', {
    group: id, width: ADVERT_X_SIZE, height: ADVERT_X_SIZE, ranged: false, bob: 0, advert: true,
  }),
});

// Runs of stars that sketch the line worth taking: over a gap, up to a ledge,
// through the middle of a fight.
const starRun = (prefix, points, bonus = 0) => points.map(([x, y], index) => ({
  id: `${prefix}-${index + 1}`, x, y: FEED_GROUND_Y - y, bonus, collected: false,
}));

// The first power-up in the game, sitting in the opening runway before any
// threat. Act 3's rivals shoot from across gaps, and a playtest found the ranged
// threat simply was not being noticed — the answer is to give the player a
// ranged verb of their own and stage it loudly, rather than making the rivals
// shout.
export const FEED_POWERUP_X = 640;
// Deliberately at body height, not overhead. This is the tutorial pickup for a
// verb the player is currently not noticing they need, so it must be collected
// by simply walking right. At -140 it sat above the ZIP's head and a walking
// player passed underneath it without touching it.
export const FEED_POWERUP_Y = FEED_GROUND_Y - 104;
export const BOOMERANG_RANGE = 430;
export const BOOMERANG_SPEED = 620;

export function createFeedLevel() {
  const g = FEED_GROUND_Y;
  const platforms = [
    // Opening runway: no threat, so the sideways camera reads before anything
    // is asked of the player.
    platform('feed-start', 0, g, 900, 'feed-floor', 'TRENDING', { checkpoint: true }),
    platform('feed-floor-a', 980, g, 620, 'feed-floor'),
    platform('feed-step-a', 1700, g - 150, 300, 'feed-card', 'NEW & POPULAR'),
    platform('feed-floor-b', 2100, g, 700, 'feed-floor', '', { checkpoint: true }),

    // First ranged pair across a gap: the player cannot simply walk through.
    platform('feed-pillar-a', 2960, g - 190, 260, 'feed-card', 'FEATURED'),
    platform('feed-floor-c', 3380, g, 560, 'feed-floor'),
    platform('feed-gate-a', 4020, g - 320, 90, 'feed-gate', 'LOAD MORE', { gateGroup: 'gate-a', height: 320 }),
    platform('feed-floor-d', 4200, g, 760, 'feed-floor', '', { checkpoint: true }),

    // Staggered ledges with rivals shooting along the lane.
    platform('feed-step-b', 5080, g - 170, 280, 'feed-card', 'RISING'),
    platform('feed-step-c', 5520, g - 300, 260, 'feed-card', 'HOT'),
    platform('feed-floor-e', 5900, g, 640, 'feed-floor'),
    platform('feed-gate-b', 6620, g - 320, 90, 'feed-gate', 'LOAD MORE', { gateGroup: 'gate-b', height: 320 }),
    platform('feed-floor-f', 6800, g, 820, 'feed-floor', '', { checkpoint: true }),

    // Final stretch, deliberately open so the scroll edge is the last pressure.
    platform('feed-step-d', 7740, g - 200, 320, 'feed-card', 'ALSO TRENDING'),
    platform('feed-floor-g', 8180, g, 700, 'feed-floor'),
    platform('feed-finish', 8980, g, 620, 'feed-finish', '#1 FEED SLOT', { checkpoint: true }),
  ];

  const rivals = [
    rival('feed-rival-a', 3120, g - 282, 'DEMO TRAILER', { group: 'gate-a', fireOffset: 0.3 }),
    rival('feed-rival-b', 3600, g - 92, 'EARLY ACCESS', { group: 'gate-a', fireOffset: 1.2 }),
    rival('feed-rival-c', 5180, g - 262, 'COZY FARMING', { group: 'gate-b', fireOffset: 0.6, fireInterval: 2.4 }),
    rival('feed-rival-d', 5620, g - 392, 'OVERWHELMINGLY POSITIVE', { group: 'gate-b', fireOffset: 1.5 }),
    rival('feed-rival-e', 6060, g - 92, 'SEQUEL TO A HIT', { group: 'gate-b', fireOffset: 2.0 }),
    // Past the last gate: pressure without a lock, so the finish is a sprint.
    rival('feed-rival-f', 7860, g - 292, 'GAME OF THE YEAR (SELF-AWARDED)', { fireOffset: 0.9, fireInterval: 1.9 }),
    rival('feed-rival-g', 8300, g - 92, 'FREE WEEKEND', { fireOffset: 1.7 }),
  ];

  const adverts = [
    advert('feed-advert-a', 2420, 'YOU ARE VISITOR 1,061!'),
    advert('feed-advert-b', 7130, 'HOT GAMES IN YOUR AREA'),
  ];
  platforms.push(...adverts.map((item) => item.window));
  rivals.push(...adverts.map((item) => item.close));

  const stars = [
    ...starRun('feed-star-gap-a', [[880, 120], [940, 180], [1000, 120]]),
    ...starRun('feed-star-step-a', [[1640, 130], [1720, 230], [1850, 230], [1980, 230]]),
    ...starRun('feed-star-ad-a', [[2480, 330], [2560, 330]], 100),
    ...starRun('feed-star-pillar', [[2860, 200], [3020, 280], [3280, 220]]),
    ...starRun('feed-star-fight-a', [[3480, 60], [3760, 60], [3880, 60]]),
    ...starRun('feed-star-runway', [[4420, 60], [4540, 150], [4660, 60]]),
    ...starRun('feed-star-ledges', [[5000, 210], [5320, 250], [5560, 390], [5740, 390], [5840, 250]], 50),
    ...starRun('feed-star-fight-b', [[6200, 60], [6380, 60]]),
    ...starRun('feed-star-ad-b', [[7190, 330], [7270, 330]], 100),
    ...starRun('feed-star-sprint', [[7680, 190], [7960, 290], [8120, 170], [8480, 60], [8640, 130], [8920, 150]]),
  ];

  return {
    stars,
    length: FEED_LENGTH,
    height: FEED_HEIGHT,
    groundY: g,
    platforms,
    rivals,
    projectiles: [],
    powerup: {
      id: 'feed-powerup', x: FEED_POWERUP_X, y: FEED_POWERUP_Y,
      width: 44, height: 44, collected: false,
    },
    // Ordered left to right; the run resumes from the last one passed.
    checkpoints: platforms.filter((p) => p.checkpoint).map((p) => ({ id: p.id, x: p.x + 90, y: p.y - 84 })),
  };
}

// A gate is passable once every rival carrying its group id is defeated.
export function gateIsOpen(level, gateGroup) {
  if (!gateGroup) return true;
  return level.rivals.filter((r) => r.group === gateGroup).every((r) => r.defeated);
}

export function feedProgress(playerX) {
  return Math.max(0, Math.min(1, playerX / (FEED_LENGTH - 400)));
}

export function feedFinishX() {
  return FEED_LENGTH - 500;
}
