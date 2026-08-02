const TOTAL_HEIGHT = 7820;

// Zone backgrounds are spread across hue deliberately, not decorated.
//
// They were previously all near-black variants within a few RGB points of each
// other — Comments and Scope Creep were 3 apart, Visual Novel and Trend District
// 5. A blind reviewer looking at Trend District said "purple is the visual
// novel", and was reading the actual background. Two adjacent zones sharing a
// field is most of the way to the "recoloured version of the same composition"
// rejection condition.
//
// The constraint is that every one stays dark page chrome, so separation is
// bought with hue rather than brightness. Worst consecutive-zone distance is now
// 23, up from 3. If a zone is ever added or retuned, check the consecutive pairs
// rather than the palette as a whole: zones the player never sees back to back
// can afford to be closer.
export const ZONES = Object.freeze([
  { id: 'final', name: 'First Place Lobby', from: 0, to: 620, accent: '#f3c85b', bg: '#0d0a02', geometry: 'summit' },
  { id: 'discovery', name: 'Discovery Page', from: 620, to: 1540, accent: '#5fc5bd', bg: '#06191d', geometry: 'shelves' },
  { id: 'scope', name: 'Scope Creep Construction Site', from: 1540, to: 2460, accent: '#e9925f', bg: '#2e0b09', geometry: 'construction' },
  { id: 'comments', name: 'Comments Section', from: 2460, to: 3380, accent: '#e0a85d', bg: '#262004', geometry: 'replies' },
  { id: 'trends', name: 'Trend District', from: 3380, to: 4300, accent: '#d56b9d', bg: '#280614', geometry: 'street' },
  { id: 'visual-novel', name: 'Visual Novel Compliance Office', from: 4300, to: 5220, accent: '#b98be6', bg: '#130826', geometry: 'dialogue' },
  { id: 'numbers', name: 'Number Goes Up Department', from: 5220, to: 6140, accent: '#80c95e', bg: '#091f06', geometry: 'counter' },
  // Upload used to run 6140 to the world floor: double every other zone, with a
  // single hazard across the whole opening quarter of the climb. Splitting it
  // gives two zones of ordinary size and lets the presentation half have its own
  // identity, music, and threat density.
  { id: 'thumbnails', name: 'Thumbnail Review Board', from: 6140, to: 7100, accent: '#c96f8b', bg: '#210919', geometry: 'gallery' },
  { id: 'upload', name: 'Upload Queue', from: 7100, to: TOTAL_HEIGHT + 200, accent: '#58aede', bg: '#04122a', geometry: 'queue' },
]);

const p = (id, x, y, width, type, title = '', extra = {}) => ({
  id, x, baseX: x, y, width, height: extra.height ?? 46, type, title,
  tag: extra.tag ?? '', zone: zoneForY(y).id, rotation: extra.rotation ?? 0,
  phase: extra.phase ?? 0, moveRange: extra.moveRange ?? 0, moveSpeed: extra.moveSpeed ?? 0,
  collapseDelay: extra.collapseDelay ?? 0, checkpoint: extra.checkpoint ?? false,
  scoreBonus: extra.scoreBonus ?? 0, route: extra.route ?? 'main', group: extra.group ?? null,
  requiresPin: extra.requiresPin ?? null, attachToPlatform: extra.attachToPlatform ?? null,
  phaseOnly: extra.phaseOnly ?? null,
  // Which wall a ledge is bolted to, so its brackets point at it. Authored
  // rather than inferred from x: this factory drops any key it does not name,
  // and the value was silently undefined for a full render pass before the
  // capture printed it.
  anchor: extra.anchor ?? null,
  // Marks a platform whose text names its own zone, so the title-hidden review
  // aid can suppress it without touching diegetic text.
  zoneLabel: extra.zoneLabel ?? false,
  respawnDelay: extra.respawnDelay ?? 0, respawnTimer: null, patched: false, collisionEnabled: true,
  runtimeX: x, runtimeY: y, active: true, collapseTimer: null, pinned: false,
});
const s = (id, x, y, zone, bonus = 0, extra = {}) => ({ id, x, y, baseX: x, baseY: y, runtimeX: x, runtimeY: y, zone, collected: false, bonus, attachToPlatform: extra.attachToPlatform ?? null, runPhase: extra.runPhase ?? 'climb' });
const h = (id, x, y, type, zone, extra = {}) => ({
  id, x, baseX: x, y, baseY: y, type, zone, radius: extra.radius ?? 16,
  phase: extra.phase ?? 0, range: extra.range ?? 150, speed: extra.speed ?? 1.4,
  axis: extra.axis ?? 'x', runtimeX: x, runtimeY: y, nearMissed: false,
});

const c = (id, x, y, zone, title, extra = {}) => ({
  id, x, baseX: x, y, baseY: y, zone, title,
  width: extra.width ?? 92, height: extra.height ?? 64,
  range: extra.range ?? 210, speed: extra.speed ?? 0.85, phase: extra.phase ?? 0,
  runtimeX: x, runtimeY: y, defeated: false,
});

function zoneForY(y) {
  return ZONES.find((zone) => y >= zone.from && y < zone.to) ?? (y < ZONES[0].from ? ZONES[0] : ZONES.at(-1));
}

// The climb's right-hand edge has open falls, and that is a deliberate trade.
//
// The gutter rails below close them for the descent and are voting-only, because
// as climb geometry they became dead ends at the wall with nothing reachable
// above. The climb therefore keeps gaps of up to 1660px on the right.
//
// Widening existing platforms to catch a wall-hugging fall was tried on
// 2026-07-19 and reverted. It works for the climb and breaks the descent: a
// platform that interrupts a fall also blocks a fall. Twelve widened platforms
// stalled `verify:voting` twice — first walking into the wall on a platform
// ending at 1240, five pixels under the driver's 1245 turnaround threshold, then
// wedged against the left wall travelling 164px in 33 seconds once that was
// fixed. Raising the driver's iteration budget only moved where it stopped.
//
// The two requirements genuinely conflict. Closing the climb's edges needs
// geometry that is solid downward and passable during the descent, which is a
// design problem rather than a width tweak. Do not retry this with widths alone.

export function createLevel() {
  const platforms = [
    // Upload Queue: unstable stacks, bounce comments, and two interpretations that fail differently.
    // Gutter ledges. Neither wall had a single platform spanning it anywhere in
    // the descent, so hugging an edge was an unobstructed 7180px fall straight to
    // the win. These alternate sides so each wall is interrupted roughly every
    // 1000px, forcing the descent to be navigated rather than held.
    // Gutter ledges, descent only. Neither wall had a platform spanning it
    // anywhere in the descent, so hugging an edge was an unobstructed fall to
    // the win. They are inert during the climb: as climb geometry they became
    // dead ends at the walls with nothing reachable above them.
    // They alternate sides and are placed with at least ~58px of vertical
    // clearance from existing platform rows: an earlier pass put one 10px below
    // discovery-pin-a and created a step that trapped movement entirely.
    p('gutter-l1', 0, 570, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r2', 1140, 1130, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l3', 0, 1620, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r4', 1140, 2110, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l5', 0, 2680, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r6', 1140, 3040, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l7', 0, 3640, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r8', 1140, 4245, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l9', 0, 4575, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r10', 1140, 5190, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l11', 0, 5545, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r12', 1140, 6165, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('gutter-l13', 0, 6650, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'left' }),
    p('gutter-r14', 1140, 7125, 140, 'gutter-ledge', '', { height: 24, phaseOnly: 'voting', anchor: 'right' }),
    p('upload-start', 95, 7680, 1090, 'upload-deck', 'UPLOAD FLOOR', { checkpoint: true, height: 60, zoneLabel: true }),
    p('upload-crate-a', 100, 7548, 560, 'upload-crate', '', { rotation: -0.018 }),
    p('upload-sheet-a', 430, 7432, 720, 'upload-sheet', '', { rotation: 0.012 }),
    p('upload-comment-a', 730, 7312, 430, 'bounce-comment', '', { scoreBonus: 75 }),
    p('upload-stack-a', 220, 7190, 840, 'upload-stack', '', { rotation: -0.026 }),
    p('upload-literal', 80, 7060, 690, 'collapse-interpretation', 'LITERAL INTERPRETATION', { collapseDelay: 2.6, rotation: 0.018 }),
    p('upload-creative', 430, 6950, 720, 'collapse-interpretation', 'CREATIVE INTERPRETATION', { collapseDelay: 2.2, rotation: -0.015 }),
    p('upload-comment-b', 330, 6820, 500, 'bounce-comment', '', { scoreBonus: 100 }),
    p('upload-billboard', 90, 6708, 1050, 'thumbnail-billboard', '', { checkpoint: true }),
    p('upload-exit', 610, 6588, 540, 'upload-sheet', '', { rotation: 0.024 }),
    p('upload-bridge', 230, 6468, 820, 'tag-rail', '', { route: 'bonus' }),
    p('upload-top', 70, 6348, 760, 'upload-crate', '', { checkpoint: true }),
    p('upload-transition', 500, 6225, 670, 'progress-lift', '', { moveRange: 55, moveSpeed: 0.8 }),

    // Number Goes Up Department: mechanical digits and a moving progress lift.
    p('numbers-entry', 70, 6102, 1140, 'counter-floor', 'SMALL RANK GOOD. BIG SCORE GOOD.', { checkpoint: true, height: 58 }),
    p('numbers-zero', 75, 5982, 450, 'counter-digit', '0', { rotation: -0.03 }),
    p('numbers-one', 380, 5862, 450, 'counter-digit', '1', { rotation: 0.035 }),
    p('numbers-two', 730, 5742, 390, 'counter-digit', '2', { rotation: -0.02 }),
    p('numbers-lift', 330, 5610, 620, 'progress-lift', 'PROGRESS', { moveRange: 72, moveSpeed: 0.82, checkpoint: true }),
    p('numbers-gate-a', 85, 5480, 430, 'combo-gate', 'x2 ROUTE', { scoreBonus: 250, route: 'bonus' }),
    p('numbers-roller', 450, 5370, 630, 'counter-roller', '0000042', { moveRange: 75, moveSpeed: 1.3 }),
    p('numbers-gate-b', 760, 5250, 360, 'combo-gate', 'NUMBER FASTER', { scoreBonus: 350, route: 'bonus' }),

    // Visual Novel: portrait elevators, dialogue ribbons, and a choice-dependent route.
    p('vn-entry', 70, 5128, 1140, 'vn-stage', '', { checkpoint: true, height: 58 }),
    p('vn-portrait-left', 80, 5008, 330, 'portrait-lift', 'FIVE-STAR', { moveRange: 70, moveSpeed: 0.75 }),
    p('vn-dialogue-a', 420, 4890, 660, 'dialogue-ribbon', '“Do you love me, or the average?”', { rotation: -0.012 }),
    p('vn-choice-left', 95, 4768, 430, 'choice-door', 'I LOVE AVERAGES', { group: 'choice-left' }),
    p('vn-choice-right', 650, 4768, 500, 'choice-door', 'THAT COUNTS. TECHNICALLY.', { group: 'choice-right' }),
    p('vn-dialogue-b', 330, 4640, 730, 'dialogue-ribbon', 'SAY SOMETHING', { rotation: 0.014 }),
    p('vn-skip', 95, 4510, 360, 'skip-launch', 'SKIP', { scoreBonus: 500 }),
    p('vn-text-bridge', 430, 4410, 710, 'text-bridge', '', { checkpoint: true }),
    p('vn-exit', 150, 4308, 650, 'portrait-lift', '', { moveRange: 85, moveSpeed: 0.9 }),

    // Trend District: dense stalls and readable projectile lanes.
    p('trends-entry', 70, 4180, 1140, 'trend-street', '', { checkpoint: true, height: 58 }),
    p('trends-stall-a', 70, 4062, 450, 'trend-stall', 'AUTO-FIRE', { rotation: -0.022 }),
    p('trends-sign-a', 560, 3942, 560, 'projectile-sign', 'OPINIONS', { rotation: 0.018 }),
    p('trends-stall-b', 680, 3820, 450, 'trend-stall', 'CURRENTLY TRENDING', { rotation: -0.016 }),
    p('trends-idea', 300, 3700, 480, 'original-idea', 'ORIGINAL IDEA', { scoreBonus: 750, route: 'bonus' }),
    p('trends-stall-c', 80, 3580, 500, 'trend-stall', 'SAME, BUT UPWARD', { checkpoint: true, rotation: 0.012 }),
    p('trends-exit', 590, 3458, 560, 'projectile-sign', '', { rotation: -0.02 }),

    // Comments Section: nested replies form the route; the ratio lift reacts to one authored star.
    p('comments-entry', 70, 3340, 1140, 'comment-floor', 'COMMENTS SECTION', { checkpoint: true, height: 58, zoneLabel: true }),
    p('comments-reply-a', 90, 3220, 900, 'comment-reply', 'SEE 4,001 MORE REPLIES'),
    p('comments-reply-b', 130, 3100, 810, 'comment-reply', 'THIS.'),
    p('comments-ratio-lift', 560, 2980, 500, 'ratio-lift', '▲ 12 / ▼ 48', { moveRange: 110 }),
    p('comments-reply-c', 170, 2860, 730, 'comment-reply', 'WHO ASKED (STRUCTURAL SUPPORT)'),
    p('comments-reply-d', 210, 2740, 650, 'comment-reply', 'SOURCE?'),
    p('comments-reply-e', 250, 2620, 585, 'comment-reply', 'I AIN’T READING ALL THAT'),
    p('comments-deleted', 690, 2505, 420, 'comment-deleted', '[deleted]', { collapseDelay: 1.4 }),
    p('comments-exit', 120, 2465, 720, 'comment-reply', 'LOAD MORE', { checkpoint: true }),

    // Scope Creep: feature rigs and collapsing cut cards.
    p('scope-entry', 70, 2415, 1140, 'construction-deck', '', { checkpoint: true, height: 60 }),
    p('scope-crafting', 70, 2292, 470, 'feature-collapse', 'CRAFTING', { collapseDelay: 2.2, respawnDelay: 4.5 }),
    p('scope-crane-a', 535, 2170, 430, 'crane-platform', '', { moveRange: 170, moveSpeed: 0.7 }),
    p('scope-multiplayer', 700, 2050, 450, 'feature-collapse', 'ONLINE MULTIPLAYER', { collapseDelay: 2.0, respawnDelay: 4.5 }),
    p('scope-fishing', 280, 1928, 500, 'feature-collapse', 'FISHING', { collapseDelay: 2.0, respawnDelay: 4.5 }),
    p('scope-roadmap', 80, 1805, 560, 'roadmap', 'ROADMAP', { rotation: -0.024 }),
    p('scope-dating', 620, 1683, 500, 'feature-collapse', 'DATING SYSTEM', { collapseDelay: 2.2, checkpoint: true, respawnDelay: 4.5 }),
    p('scope-feature-complete', 260, 1560, 760, 'feature-stamp', 'FEATURE COMPLETE', { collapseDelay: 1.6 }),

    // Discovery Page: shelf groups reorder together; pins stop the movement.
    p('discovery-entry', 70, 1430, 1140, 'discovery-floor', '', { checkpoint: true, height: 60 }),
    p('discovery-shelf-a', 65, 1310, 520, 'sort-shelf', 'MOST RECENT', { group: 'sort-a', moveRange: 190, moveSpeed: 0.9 }),
    p('discovery-pin-a', 750, 1190, 360, 'visibility-pin', 'PIN 1', { group: 'sort-a', scoreBonus: 300 }),
    p('discovery-shelf-b', 475, 1070, 610, 'sort-shelf', 'NEW & RISING', { group: 'sort-b', requiresPin: 'sort-a', moveRange: 210, moveSpeed: 0.72 }),
    p('discovery-refresh', 75, 950, 430, 'refresh-pad', 'REFRESH', { requiresPin: 'sort-a', scoreBonus: 150 }),
    p('discovery-pin-b', 720, 830, 390, 'visibility-pin', 'PIN 2', { group: 'sort-b', requiresPin: 'sort-a', scoreBonus: 300 }),
    p('discovery-shelf-c', 270, 710, 650, 'sort-shelf', 'SORT SOMEHOW', { group: 'sort-c', requiresPin: 'sort-b', moveRange: 230, moveSpeed: 0.82, checkpoint: true }),
    p('discovery-pin-c', 80, 650, 380, 'visibility-pin', 'PIN 3', { group: 'sort-c', requiresPin: 'sort-b', scoreBonus: 400 }),

    // Summit: sparse, physical, and focused on the player's own card.
    p('final-approach', 400, 492, 520, 'summit-step', '', { checkpoint: true }),
    p('final-card-world', 120, 365, 820, 'submission-summit', '#2  FIRST PLACE, OBVIOUSLY', { rotation: -0.014 }),
    p('final-slot', 690, 238, 430, 'rank-slot-world', '#1', { rotation: 0.01 }),
    p('finish', 190, 118, 900, 'finish', 'SAVE CHANGES', { height: 62 }),
  ];

  const stars = [
    s('star-u1', 300, 7495, 'upload'), s('star-u2', 805, 7380, 'upload'), s('star-u3', 1020, 7260, 'upload'),
    s('star-u4', 625, 7135, 'upload'), s('star-u5', 260, 7008, 'thumbnails'), s('star-u6', 890, 6898, 'thumbnails'),
    s('star-u7', 570, 6768, 'thumbnails'), s('star-u8', 650, 6418, 'thumbnails', 100),
    s('star-n1', 215, 5928, 'numbers'), s('star-n2', 570, 5808, 'numbers'), s('star-n3', 980, 5688, 'numbers'),
    s('star-n4', 610, 5550, 'numbers'), s('star-n5', 240, 5428, 'numbers', 100), s('star-n6', 800, 5318, 'numbers'),
    s('star-v1', 230, 4952, 'visual-novel'), s('star-v2', 760, 4834, 'visual-novel'), s('star-v3', 260, 4714, 'visual-novel'),
    s('star-v4', 780, 4585, 'visual-novel'), s('star-v5', 230, 4458, 'visual-novel', 150),
    s('star-t1', 245, 4010, 'trends'), s('star-t2', 875, 3888, 'trends'), s('star-t3', 935, 3765, 'trends'),
    s('star-t4', 515, 3645, 'trends', 250), s('star-t5', 360, 3528, 'trends'),
    s('star-c1', 320, 3170, 'comments'), s('star-c2', 955, 3045, 'comments', 200),
    s('star-c3', 1035, 2940, 'comments', 300), s('star-c4', 870, 2815, 'comments', 250),
    s('star-c5', 470, 2695, 'comments', 150), s('star-c6', 870, 2485, 'comments', 450),
    s('star-s1', 250, 2238, 'scope'), s('star-s2', 750, 2118, 'scope'), s('star-s3', 980, 1998, 'scope'),
    s('star-s4', 500, 1876, 'scope'), s('star-s5', 355, 1752, 'scope'), s('star-s6', 910, 1630, 'scope'),
    s('star-d1', 255, 1258, 'discovery'), s('star-d2', 985, 1138, 'discovery'), s('star-d3', 760, 1018, 'discovery'),
    s('star-d4', 250, 898, 'discovery'), s('star-d5', 970, 778, 'discovery'), s('star-d6', 590, 658, 'discovery'),
    s('star-u9', 315, 7030, 'thumbnails', 350), s('star-u10', 865, 6730, 'thumbnails', 200), s('star-u11', 875, 6200, 'thumbnails', 300, { attachToPlatform: 'upload-transition' }),
    s('star-n7', 575, 5900, 'numbers', 150), s('star-n8', 785, 5380, 'numbers', 300), s('star-n9', 650, 5580, 'numbers', 250, { attachToPlatform: 'numbers-lift' }),
    s('star-v6', 645, 4425, 'visual-novel', 200), s('star-v7', 385, 4780, 'visual-novel', 250),
    s('star-t6', 1080, 3830, 'trends', 350), s('star-t7', 365, 3710, 'trends', 500), s('star-t8', 650, 3470, 'trends', 200),
    s('star-s7', 755, 2180, 'scope', 250, { attachToPlatform: 'scope-crane-a' }), s('star-s8', 570, 1572, 'scope', 500), s('star-s9', 890, 1695, 'scope', 350),
    s('star-d7', 930, 1080, 'discovery', 250, { attachToPlatform: 'discovery-shelf-b' }), s('star-d8', 425, 720, 'discovery', 300, { attachToPlatform: 'discovery-shelf-c' }), s('star-d9', 960, 830, 'discovery', 350),
    s('star-f1', 655, 315, 'final', 500), s('star-f2', 900, 188, 'final', 500),
    // Voting Period: eleven descent-only risk stars. These never appear during the mandatory climb.
    s('vote-d1', 1020, 1235, 'discovery', 250, { runPhase: 'voting' }),
    s('vote-d2', 405, 760, 'discovery', 350, { runPhase: 'voting', attachToPlatform: 'discovery-shelf-c' }),
    s('vote-c1', 1040, 3130, 'comments', 300, { runPhase: 'voting' }),
    s('vote-c2', 360, 2570, 'comments', 400, { runPhase: 'voting' }),
    s('vote-s1', 875, 2210, 'scope', 300, { runPhase: 'voting', attachToPlatform: 'scope-crane-a' }),
    s('vote-s2', 430, 1710, 'scope', 400, { runPhase: 'voting' }),
    s('vote-t1', 1035, 3680, 'trends', 300, { runPhase: 'voting' }),
    s('vote-v1', 1080, 4610, 'visual-novel', 250, { runPhase: 'voting' }),
    s('vote-n1', 180, 5435, 'numbers', 300, { runPhase: 'voting' }),
    s('vote-u1', 1050, 6940, 'thumbnails', 350, { runPhase: 'voting' }),
    s('vote-u2', 185, 7440, 'upload', 450, { runPhase: 'voting' }),
    // Additional descent-only pickups. Placed just above platforms the descent
    // already passes, so they are collected on the way down rather than needing
    // a climb back up, which would fight the race against the recount.
    s('vote-d3', 900, 772, 'discovery', 200, { runPhase: 'voting' }),
    s('vote-d4', 700, 1012, 'discovery', 250, { runPhase: 'voting' }),
    s('vote-s3', 800, 1625, 'scope', 200, { runPhase: 'voting' }),
    s('vote-s4', 880, 1992, 'scope', 250, { runPhase: 'voting' }),
    s('vote-c3', 470, 2682, 'comments', 200, { runPhase: 'voting' }),
    s('vote-c4', 760, 2922, 'comments', 250, { runPhase: 'voting' }),
    s('vote-t2', 300, 3522, 'trends', 200, { runPhase: 'voting' }),
    s('vote-t3', 850, 3762, 'trends', 250, { runPhase: 'voting' }),
    s('vote-t4', 250, 4004, 'trends', 300, { runPhase: 'voting' }),
    s('vote-v2', 700, 4352, 'visual-novel', 200, { runPhase: 'voting' }),
    s('vote-v3', 850, 4710, 'visual-novel', 250, { runPhase: 'voting' }),
    s('vote-n2', 700, 5312, 'numbers', 200, { runPhase: 'voting' }),
    s('vote-n3', 560, 5552, 'numbers', 250, { runPhase: 'voting' }),
    s('vote-n4', 560, 5804, 'numbers', 300, { runPhase: 'voting' }),
    s('vote-th2', 750, 6167, 'thumbnails', 200, { runPhase: 'voting' }),
    s('vote-th3', 560, 6410, 'thumbnails', 250, { runPhase: 'voting' }),
    s('vote-th4', 500, 6650, 'thumbnails', 300, { runPhase: 'voting' }),
    s('vote-up3', 560, 7132, 'upload', 200, { runPhase: 'voting' }),
    s('vote-up4', 880, 7254, 'upload', 250, { runPhase: 'voting' }),
    s('vote-up5', 330, 7490, 'upload', 300, { runPhase: 'voting' }),
  ];

  const hazards = [
    h('opinion-a', 730, 3985, 'opinion', 'trends', { range: 0, speed: 0, radius: 10, phase: 0 }),
    h('opinion-b', 900, 3862, 'opinion', 'trends', { range: 150, speed: 1.25, radius: 13, phase: 2.1 }),
    h('opinion-c', 430, 3628, 'opinion', 'trends', { range: 180, speed: 1.1, radius: 14, phase: 3.4 }),
    h('hot-take-a', 420, 3035, 'hot-take', 'comments', { range: 230, speed: 1.4, radius: 12, phase: 0.7 }),
    h('hot-take-b', 820, 2735, 'hot-take', 'comments', { range: 250, speed: 1.4, radius: 12, phase: 3.5 }),
    h('roadmap-sweep', 640, 1764, 'roadmap-sweep', 'scope', { range: 390, speed: 0.65, radius: 18, phase: 1.2 }),
    h('cursor-a', 620, 890, 'cursor', 'discovery', { range: 350, speed: 0.55, radius: 19, phase: 2.4 }),
    h('upload-progress-bar', 640, 6675, 'upload-progress', 'thumbnails', { range: 300, speed: 0.5, radius: 14 }),
    // The opening stretch used to carry a single hazard across double the height
    // of any other zone, which is why the first quarter of the climb read as
    // empty. These bring both halves to the density the rest of the game runs at.
    h('upload-scanner-a', 500, 7480, 'upload-progress', 'upload', { range: 320, speed: 0.6, radius: 14, phase: 1.1 }),
    h('upload-scanner-b', 700, 7250, 'upload-progress', 'upload', { range: 280, speed: 0.75, radius: 13, phase: 2.6 }),
    h('thumbnail-cursor', 560, 6520, 'cursor', 'thumbnails', { range: 330, speed: 0.6, radius: 17, phase: 0.9 }),
    h('decimal-point-a', 555, 5800, 'decimal-point', 'numbers', { axis: 'y', range: 60, speed: 1.6, radius: 8 }),
    h('decimal-point-b', 700, 5670, 'decimal-point', 'numbers', { axis: 'y', range: 60, speed: 1.6, radius: 8, phase: 3.14 }),
    h('affection-meter', 780, 4375, 'affection-meter', 'visual-novel', { range: 420, speed: 0.4, radius: 16 }),
    h('deadline', 750, 2040, 'deadline', 'scope', { range: 0, speed: 0, radius: 16, phase: 0 }),
    h('cursor-b', 640, 1030, 'cursor', 'discovery', { range: 280, speed: 0.7, radius: 17, phase: 4.0 }),
  ];

  // Rival submissions, present only during the Voting Period descent. They are
  // authored rather than spawned so the descent stays reproducible and the
  // certification can drive it deterministically.
  const contestants = [
    c('rival-discovery', 300, 1100, 'discovery', 'ALSO A PLATFORMER', { phase: 0.4 }),
    c('rival-scope', 720, 2000, 'scope', 'ROGUELIKE (UNFINISHED)', { phase: 1.7, speed: 0.95 }),
    c('rival-comments', 240, 2900, 'comments', 'DISCOURSE SIMULATOR', { phase: 2.9 }),
    c('rival-trends', 780, 3800, 'trends', 'SAME BUT WITH FISHING', { phase: 0.9, speed: 1.05 }),
    c('rival-vn', 320, 4750, 'visual-novel', 'GENUINE VISUAL NOVEL', { phase: 3.4 }),
    c('rival-numbers', 700, 5650, 'numbers', 'IDLE CLICKER', { phase: 1.2, speed: 1.1 }),
    c('rival-thumbnails', 280, 6600, 'thumbnails', 'BETTER THUMBNAIL', { phase: 2.2 }),
    c('rival-upload', 690, 7400, 'upload', 'SUBMITTED ON TIME', { phase: 0.6, speed: 0.9 }),
  ];

  return {
    totalHeight: TOTAL_HEIGHT,
    platforms,
    stars,
    hazards,
    contestants,
    zones: ZONES,
    sortPins: new Set(),
    sortPhase: 0,
    vnChoice: null,
  };
}

export function getZoneForY(y) { return zoneForY(y); }
export function getZoneStartY(zoneId) {
  const zone = ZONES.find((item) => item.id === zoneId) ?? ZONES.at(-1);
  return Math.min(TOTAL_HEIGHT - 140, zone.to - 130);
}
export function getWorldBottomTriggerY() { return TOTAL_HEIGHT - 240; }
export { TOTAL_HEIGHT };
