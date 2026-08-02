// Act 4, first half: the fake content update, as a playable stretch.
//
// This is deliberately NOT a cutscene. The player walks through it, jumps a
// couple of gaps, and passes harvestable-looking props with gather prompts,
// because the joke needs a few seconds of genuine uncertainty — "wait, did the
// game actually add crafting?" — and you do not get that from a panel that
// flashes past. A fake promise is funnier than a gag.
//
// The gathering is real. Earlier this file argued the opposite — that a prompt
// and a counter that ticks would buy the joke for none of the cost — and that
// was wrong. A rejection only hurts if the player did the work: mimed labour
// makes the ZIP's abandoned update a gag, actual labour makes it a loss.
//
// So chopping, mining and picking are playable, with resistance and feedback
// that differ per material. What stays fake is everything downstream: there is
// no inventory management, no drag and drop, no equipment logic, and no way
// past the bottleneck. The update still writes a cheque it cannot honour; the
// player just gets to earn the money first.

// The slice runs well past the door. The camera clamps at `length - 1280`, and
// at 3600 that pinned the door against the right edge underneath the fake
// survival HUD — the confrontation played out in the one part of the screen
// already covered in meters and minimaps. The extra ground is also where the
// player walks after the door is deleted.
export const SLICE_LENGTH = 4000;
export const SLICE_GROUND_Y = 610;
export const BENCH_X = 3180;
// The crafting station where the axe is made, well before the door. It sits
// between the hand-gathering stretch and the felling stretch: you pick loose
// materials by hand, build the tool here, and only then can you chop and mine.
//
// It must stand on solid ground. At 1180 it sat in the gap between ground-a and
// ground-b, drawn at ground level directly beneath a ledge — so the player got
// the craft prompt (which only measures horizontal distance) while standing on
// the ledge above a bench floating in mid-air. It now opens ground-b, where the
// player lands after the jump and cannot walk past it.
export const CRAFT_X = 1480;

const platform = (id, x, y, width, type, extra = {}) => ({
  id, x, baseX: x, y, baseY: y, width, height: extra.height ?? 40, type,
  title: extra.title ?? '', runtimeX: x, runtimeY: y,
  active: true, collisionEnabled: true, zone: 'update', rotation: extra.rotation ?? 0,
  scenery: false,
});

/**
 * How each material fights back.
 *
 * The numbers matter more than they look. A tree that yields on one press is
 * indistinguishable from the old fake gather; a tree that takes twelve is a
 * chore in an act that has a boss fight to get to. Four swings is long enough
 * to feel like work and short enough that the third one is still interesting.
 *
 * `swing` is the cooldown between strikes, and it is what actually separates
 * the materials by feel: the axe is quick and light, the pick is slow and
 * heavy, and picking berries is neither.
 */
// `tool` marks the materials that cannot be worked by hand. The backpack grants
// hand-gathering — loose branches, pebbles, grass, berries — and that is all it
// grants. Trees and rock need the axe, which is why they carry `tool: true` and
// why the axe has to be crafted before the felling stretch is playable.
export const HARVEST = Object.freeze({
  branch: { hits: 1, swing: 0.24, verb: 'GATHER', felling: false, tool: false },
  pebble: { hits: 1, swing: 0.24, verb: 'GATHER', felling: false, tool: false },
  grass: { hits: 1, swing: 0.22, verb: 'PULL', felling: false, tool: false },
  berry: { hits: 2, swing: 0.26, verb: 'PICK', felling: false, tool: false },
  tree: { hits: 4, swing: 0.34, verb: 'CHOP', felling: true, tool: true },
  rock: { hits: 6, swing: 0.48, verb: 'MINE', felling: false, tool: true },
});

// The axe recipe, as one object the check and the display both read, so the
// prompt can never ask for a different cost than crafting actually charges.
// Everything it needs is hand-gatherable: two branches for the sticks, one
// pebble for the head. The point is that the player builds the tool out of the
// stuff the update let them pick up, and then the update throws it in a hole.
export const AXE_COST = Object.freeze({ STICK: 2, STONE: 1 });
export const AXE_COST_LABEL = 'STICK x2 · STONE x1';

// Props the player actually works on. `hits` accumulates, `lean` and `shake`
// carry the per-strike recoil, and `fall` runs the felling animation for
// anything tall enough to come down.
const prop = (id, x, kind, yield_, count) => ({
  id, x, kind, yield: yield_, count, gathered: false,
  hits: 0, required: HARVEST[kind]?.hits ?? 1,
  lean: 0, shake: 0, fall: 0, felled: false,
});

export function createUpdateSlice() {
  const g = SLICE_GROUND_Y;
  const platforms = [
    platform('upd-ground-a', 0, g, 980, 'earth'),
    // Two small jumps, so it plays as a level rather than a corridor.
    platform('upd-ledge-a', 1080, g - 130, 240, 'earth-ledge'),
    platform('upd-ground-b', 1400, g, 760, 'earth'),
    platform('upd-ledge-b', 2240, g - 160, 220, 'earth-ledge'),
    platform('upd-ground-c', 2540, g, 1460, 'earth'),
  ];

  const props = [
    // Hand-gather stretch: loose materials, no tool required. Enough branches
    // and pebbles to build the axe, with slack so a missed pickup is not a
    // soft-lock.
    // Every prop is drawn standing on the ground line, so every one of them has
    // to sit over a ground platform — not over a gap with a ledge floating
    // above it. Three did not: a berry and a tree hung in mid-air, and so did
    // the crafting bench. Ground spans are [0,980], [1400,2160], [2540,4000].
    prop('prop-branch-c', 200, 'branch', 'STICK', 1),
    prop('prop-branch-a', 360, 'branch', 'STICK', 1),
    prop('prop-pebble-a', 560, 'pebble', 'STONE', 1),
    prop('prop-branch-b', 720, 'branch', 'STICK', 1),
    prop('prop-grass-a', 880, 'grass', 'FIBRE', 1),
    // Felling stretch: past the crafting station, and only reachable as gameplay
    // once the axe exists. Spaced so a tree's canopy (about 100px each side)
    // never overlaps its neighbour or overhangs the platform edge.
    prop('prop-berry-a', 1620, 'berry', 'BERRY', 2),
    prop('prop-tree-a', 1800, 'tree', 'WOOD', 3),
    prop('prop-rock-a', 2020, 'rock', 'STONE', 2),
    prop('prop-tree-b', 2650, 'tree', 'WOOD', 3),
    prop('prop-rock-b', 2900, 'rock', 'STONE', 2),
    prop('prop-berry-b', 3050, 'berry', 'BERRY', 2),
  ];

  // UI layers in as the player advances, rather than arriving all at once.
  // Progressive overload is what makes it believable.
  const layers = [
    { at: 120, id: 'hotbar', toast: 'MAJOR UPDATE FOUND' },
    { at: 380, id: 'inventory', toast: 'INVENTORY SYSTEM' },
    { at: 900, id: 'crafting', toast: 'CRAFTING UNLOCKED' },
    { at: 1450, id: 'materials', toast: 'NEW RECIPE: AXE' },
    { at: 1950, id: 'meters', toast: 'SURVIVAL SYSTEMS ONLINE' },
    { at: 2450, id: 'quests', toast: 'QUEST TRACKER ADDED' },
    { at: 2950, id: 'map', toast: 'WORLD MAP UNLOCKED' },
  ];

  return {
    length: SLICE_LENGTH,
    groundY: g,
    platforms,
    props,
    layers,
    benchX: BENCH_X,
    craftX: CRAFT_X,
    // Whether the axe has been built at the station. The tool grant on the
    // player mirrors this, but the slice keeps its own copy so the renderer can
    // dim the crafting prompt the instant it is spent.
    axeCrafted: false,
    // Counters the gathering fills. STICK and STONE are spent by the recipe; the
    // rest are real numbers from real work, spent on nothing.
    counts: { WOOD: 0, STONE: 0, FIBRE: 0, BERRY: 0, STICK: 0 },
    unlocked: new Set(),
    // Debris thrown by strikes. Not decoration: chips are the evidence that the
    // last swing connected, which is the only per-hit feedback a flat, unlit
    // art style has available.
    chips: [],
  };
}


// The inventory the update's interface shows. Populated, because empty slots
// read as a mockup and full ones read as a game — these are the items a
// crafting tutorial always starts with.
export const INVENTORY_ITEMS = Object.freeze([
  { slot: 0, icon: 'wood', label: 'OAK LOG', count: 12 },
  { slot: 1, icon: 'stick', label: 'STICK', count: 4 },
  { slot: 2, icon: 'stone', label: 'ROUGH STONE', count: 7 },
  { slot: 4, icon: 'fibre', label: 'PLANT FIBRE', count: 23 },
  { slot: 5, icon: 'ore', label: 'IRON ORE', count: 2 },
  { slot: 8, icon: 'berry', label: 'SUSPICIOUS BERRY', count: 1 },
]);

export const RECIPES = Object.freeze([
  { name: 'AXE', needs: AXE_COST_LABEL },
  { name: 'CAMPFIRE', needs: 'STONE x4 · FIBRE x2' },
  { name: 'HEALTH SOUP', needs: 'BERRY x2 · WATER x1' },
]);

/** Whether the counts hold enough to build the axe. */
export function canCraftAxe(counts) {
  return Object.entries(AXE_COST).every(([mat, need]) => (counts[mat] ?? 0) >= need);
}

// The bottleneck. The door asks for a tool the game has no intention of letting
// anyone craft, which is the point at which the ZIP gives up on all of it.
export const GATE_REQUIREMENT = 'REQUIRES: WOODEN KEY';

// Door geometry, shared by the renderer and the deletion scene. The scene has to
// know exactly where the door is to put a mouse pointer on it, and a second copy
// of these numbers would drift the first time the door moved.
export const DOOR_X = BENCH_X + 190;
export const DOOR_W = 130;
export const DOOR_H = 250;
