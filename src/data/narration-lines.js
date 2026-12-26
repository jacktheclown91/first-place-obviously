const cue = (id, text, group, { zone = null, priority = 20, cooldown = 12, once = false } = {}) => Object.freeze({
  id,
  text,
  group,
  zone,
  priority,
  cooldown,
  once,
  audioFile: `${id}_${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44)}.wav`,
});

export const NARRATION_LINES = Object.freeze({
  start: Object.freeze([
    cue('NAR_START_001', 'There are one thousand sixty games above us. So, only one thousand fifty-nine problems.', 'start', { once: true, priority: 100 }),
    cue('NAR_START_002', 'Get this thing to first place. I already named it. My work here is mostly done.', 'start', { once: true, priority: 100 }),
    cue('NAR_START_003', 'Run. Jump. Grab stars. Try not to look homemade.', 'start', { once: true, priority: 100 }),
  ]),
  upload: Object.freeze([
    cue('NAR_UPLOAD_001', 'The theme is High Score Chasers. So naturally, we\'re climbing the damn website.', 'upload', { zone: 'upload', once: true, priority: 90 }),
    cue('NAR_UPLOAD_002', 'Is this what the theme meant? Probably not. Keep moving.', 'upload', { zone: 'upload' }),
    cue('NAR_UPLOAD_003', 'It says recently updated. Yeah. We touched it again.', 'upload', { zone: 'upload' }),
  ]),
  firstStar: Object.freeze([
    cue('NAR_STAR_001', 'Five stars. Finally, an informed review.', 'firstStar', { once: true, priority: 80 }),
    cue('NAR_STAR_002', 'Another five-star rating. Completely normal. Shut up.', 'firstStar'),
    cue('NAR_STAR_003', 'Two ratings. We\'re basically famous.', 'firstStar'),
  ]),
  flood: Object.freeze([
    cue('NAR_FLOOD_001', 'The other games found us. Run.', 'flood', { priority: 85 }),
    cue('NAR_FLOOD_002', 'Don\'t look down. Some of those bastards have animated thumbnails.', 'flood', { priority: 85 }),
    cue('NAR_FLOOD_003', 'The deadline is coming up our ass now.', 'flood', { priority: 85 }),
  ]),
  thumbnails: Object.freeze([
    cue('NAR_THUMB_001', 'Ah, the thumbnail wall. Where good games go to die quietly.', 'thumbnails', { zone: 'thumbnails', once: true, priority: 90 }),
    cue('NAR_THUMB_002', 'Half the pictures are still loading. Ours is probably the ugly one.', 'thumbnails', { zone: 'thumbnails' }),
    cue('NAR_THUMB_003', 'Two stars are lit. That\'s almost enough to lie about.', 'thumbnails', { zone: 'thumbnails' }),
  ]),
  numbers: Object.freeze([
    cue('NAR_NUMBER_001', 'Good news. The rank number is going down. Apparently that\'s the good direction.', 'numbers', { zone: 'numbers', once: true, priority: 90 }),
    cue('NAR_NUMBER_002', 'Big score good. Small rank good. Very simple. Try to keep up.', 'numbers', { zone: 'numbers' }),
    cue('NAR_NUMBER_003', 'This elevator makes the numbers better. That\'s gameplay.', 'numbers', { zone: 'numbers' }),
    cue('NAR_NUMBER_004', 'The number went up. Holy shit. We made a game.', 'numbers', { zone: 'numbers' }),
    cue('NAR_NUMBER_005', 'Same number. Faster. Next-gen stuff.', 'numbers', { zone: 'numbers' }),
  ]),
  // Keyed by zone id. checkZone dispatches with the LevelData zone ('visual-novel'),
  // so a camelCase key here silently resolves to no cues at all.
  'visual-novel': Object.freeze([
    cue('NAR_VN_001', 'People like visual novels, so I shoved one in here.', 'visual-novel', { zone: 'visual-novel', once: true, priority: 95 }),
    cue('NAR_VN_002', 'Congratulations. You\'re dating a star now. Don\'t make it weird.', 'visual-novel', { zone: 'visual-novel' }),
    cue('NAR_VN_003', 'Pick one. I wrote both answers five minutes ago.', 'visual-novel', { zone: 'visual-novel' }),
    cue('NAR_VN_004', 'This conversation is somehow holding the level together.', 'visual-novel', { zone: 'visual-novel' }),
  ]),
  visualNovelChoice: Object.freeze([
    cue('NAR_VN_CHOICE_001', 'Good choice. Probably. We\'re not changing it now.', 'visualNovelChoice', { zone: 'visual-novel', once: true, priority: 95 }),
    cue('NAR_VN_CHOICE_002', 'You skipped the talking. The relationship survived somehow.', 'visualNovelChoice', { zone: 'visual-novel' }),
    cue('NAR_VN_CHOICE_003', 'Great. Now we can pretend this game is also that kind of game.', 'visualNovelChoice', { zone: 'visual-novel' }),
  ]),
  trends: Object.freeze([
    cue('NAR_TREND_001', 'Up ahead, everything shoots at you because that\'s popular.', 'trends', { zone: 'trends', once: true, priority: 90 }),
    cue('NAR_TREND_002', 'We\'re different. Our bullets are opinions.', 'trends', { zone: 'trends' }),
    cue('NAR_TREND_003', 'Don\'t compare us to a good game. You\'ll hurt my feelings.', 'trends', { zone: 'trends' }),
    cue('NAR_TREND_004', 'Totally different game. We moved some words around.', 'trends', { zone: 'trends' }),
    cue('NAR_TREND_005', 'An original idea. Quick, hide it before somebody adds crafting.', 'trends', { zone: 'trends' }),
  ]),
  comments: Object.freeze([
    cue('NAR_COMMENTS_001', 'Oh good. The comments. Nothing bad has ever happened here.', 'comments', { zone: 'comments', once: true, priority: 90 }),
    cue('NAR_COMMENTS_002', 'Every reply is making this worse.', 'comments', { zone: 'comments' }),
    cue('NAR_COMMENTS_003', 'The ratio is so bad it\'s bending the floor.', 'comments', { zone: 'comments' }),
  ]),
  scope: Object.freeze([
    cue('NAR_SCOPE_001', 'We\'re coming up on all the crap I said I was gonna add.', 'scope', { zone: 'scope', once: true, priority: 90 }),
    cue('NAR_SCOPE_002', 'The game is finished, except for all the stuff that isn\'t.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_003', 'I added crafting last night. Seemed smart at the time.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_004', 'I deleted crafting this morning. Even smarter.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_005', 'That platform says online multiplayer. Don\'t touch it. Don\'t even breathe on it.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_006', 'Fishing got cut. The fish are still in there somewhere.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_007', 'What this really needs is a dating system.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_008', 'No. Bad idea. Keep climbing.', 'scope', { zone: 'scope' }),
    cue('NAR_SCOPE_009', 'Perfect. We fixed the feature list by running away from it.', 'scope', { zone: 'scope' }),
  ]),
  discovery: Object.freeze([
    cue('NAR_DISCOVERY_001', 'We\'ve reached the part of the website nobody knows how the hell to use.', 'discovery', { zone: 'discovery', once: true, priority: 90 }),
    cue('NAR_DISCOVERY_002', 'The order changed again. We\'re going up. Or sideways. Whatever.', 'discovery', { zone: 'discovery' }),
    cue('NAR_DISCOVERY_003', 'Our score disappeared. That\'s probably fine.', 'discovery', { zone: 'discovery' }),
    cue('NAR_DISCOVERY_004', 'The thumbnail looks confident. More confident than I am.', 'discovery', { zone: 'discovery' }),
    cue('NAR_DISCOVERY_005', 'No matching tags. We\'re literally standing on one.', 'discovery', { zone: 'discovery' }),
  ]),
  pin: Object.freeze([
    cue('NAR_PIN_001', 'Pin the damn card before it moves again.', 'pin', { zone: 'discovery', priority: 95, cooldown: 0 }),
    cue('NAR_PIN_002', 'Good. Now the website knows we exist.', 'pin', { zone: 'discovery', priority: 95, cooldown: 0 }),
    cue('NAR_PIN_003', 'Nice. We\'re officially annoying to scroll past.', 'pin', { zone: 'discovery', priority: 95, cooldown: 0 }),
  ]),
  refresh: Object.freeze([
    cue('NAR_REFRESH_001', 'Somebody refreshed. Everybody act like this is normal.', 'refresh', { zone: 'discovery', priority: 95, cooldown: 0 }),
    cue('NAR_REFRESH_002', 'And now we\'re somewhere else. Cool.', 'refresh', { zone: 'discovery', priority: 95, cooldown: 0 }),
    cue('NAR_REFRESH_003', 'The page keeps unfucking what we\'re trying to fuck with.', 'refresh', { zone: 'discovery', priority: 95, cooldown: 0 }),
  ]),
  final: Object.freeze([
    cue('NAR_FINAL_001', 'First place is empty. That\'s convenient.', 'final', { zone: 'final', once: true, priority: 100 }),
    cue('NAR_FINAL_002', 'Grab our card. Move it up one spot. Nice and stupid.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_003', 'Hold it. Don\'t screw this up now.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_004', 'Save it. Save it before reality notices.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_005', 'There. First place.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_006', 'In this game.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_007', 'On your computer.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_008', 'Don\'t refresh. Seriously.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
    cue('NAR_FINAL_009', 'Perfect. The website believes us now.', 'final', { zone: 'final', priority: 100, cooldown: 0 }),
  ]),
  // The Trending Feed: the third act, where the page turns sideways and the
  // rivals from the descent start blocking the route instead of chasing it.
  feed: Object.freeze([
    cue('NAR_FEED_001', 'Good news. We made trending. Bad news. So did every other asshole.', 'feed', { zone: 'feed', once: true, priority: 95 }),
    cue('NAR_FEED_002', 'These games have combat now. Guess we started some shit.', 'feed', { zone: 'feed' }),
    cue('NAR_FEED_003', 'Keep moving. The damn page is leaving without us.', 'feed', { zone: 'feed' }),
    cue('NAR_FEED_004', 'That one has a trailer. Kill it.', 'feed', { zone: 'feed' }),
    cue('NAR_FEED_005', 'Oh good. Ranged combat. Somebody had free time.', 'feed', { zone: 'feed' }),
    cue('NAR_FEED_006', 'We\'re losing to a farming game. Hit something.', 'feed', { zone: 'feed' }),
    cue('NAR_FEED_007', 'Don\'t trust the cozy one. People actually like it.', 'feed', { zone: 'feed' }),
  ]),
  // Called by name from checkFeedPowerup, not dispatched by zone, so camelCase
  // is correct here in the same way as visualNovelChoice.
  feedPowerup: Object.freeze([
    cue('NAR_FEEDPOWER_001', 'Here. Take this. I found it in the do-not-ship folder.', 'feed', { zone: 'feed', once: true, priority: 96 }),
    cue('NAR_FEEDPOWER_002', 'It comes back. Probably.', 'feed', { zone: 'feed' }),
    cue('NAR_FEEDPOWER_003', 'Now you can hit shit from far away.', 'feed', { zone: 'feed' }),
  ]),
  sliceRecipe: Object.freeze([
    cue('NAR_SLICE_001', 'Okay. Wood makes sticks.', 'sliceRecipe', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_SLICE_002', 'Sticks make handles.', 'sliceRecipe', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_SLICE_003', 'Handles make tools.', 'sliceRecipe', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_SLICE_004', 'Tools break now. Great.', 'sliceRecipe', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_SLICE_005', 'Ah, shit. This was a mistake.', 'sliceRecipe', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // The backpack. Act 4 opens scripted and the player has no gathering verb
  // until this lands, the way the Trending Feed hands over the ranged disc.
  packOffer: Object.freeze([
    cue('NAR_PACK_001', 'Oh good. An update.', 'packOffer', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_PACK_002', 'Take the backpack. Every game has one now.', 'packOffer', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_PACK_003', 'You can carry shit now. That\'s the update.', 'packOffer', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  packDiscard: Object.freeze([
    cue('NAR_PACK_010', 'Put that shit down.', 'packDiscard', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_PACK_011', 'Yeah. We\'re not finishing this.', 'packDiscard', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // The door. The ZIP points, a bubble appears, and the narrator defends a
  // locked door for exactly three lines before deleting it out of the level.
  // The sequence only works in order, so every cue holds priority and no
  // cooldown, the way the Act 4 escalation already does.
  doorRefusal: Object.freeze([
    cue('NAR_DOOR_001', 'You need a wooden key.', 'doorRefusal', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_002', 'Not a bug. That\'s on purpose.', 'doorRefusal', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_003', 'I meant to do that. Shut up.', 'doorRefusal', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_004', '...Yeah. That\'s bullshit.', 'doorRefusal', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  doorDelete: Object.freeze([
    cue('NAR_DOOR_005', 'Hang on.', 'doorDelete', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_006', 'Don\'t look.', 'doorDelete', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_007', 'Delete.', 'doorDelete', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  doorGone: Object.freeze([
    cue('NAR_DOOR_008', 'What door?', 'doorGone', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_DOOR_009', 'Keep walking.', 'doorGone', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // Mid-fight callback. The boss asks whether you ever crafted the axe, and the
  // ZIP turns on the narrator, because the narrator is the reason it went in the
  // bin. Same shape as the door: accused, defensive, then a partial concession.
  axeBlame: Object.freeze([
    cue('NAR_AXE_001', 'We\'re in the middle of a boss fight.', 'axeBlame', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_AXE_002', 'Fine. I made you throw it away.', 'axeBlame', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_AXE_003', 'Still think I was right.', 'axeBlame', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // The axe is built at the station. The narrator is briefly, genuinely proud,
  // which is what makes throwing it away twenty seconds later worse.
  craftAxe: Object.freeze([
    cue('NAR_CRAFT_001', 'Holy shit. We made an axe out of sticks and a rock.', 'craftAxe', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // Past the deleted door, still carrying the backpack and the whole fake UI.
  // The narrator does not take the hint and starts pitching the next system,
  // which is the beat the ZIP finally refuses. The joke is the accumulation, so
  // these only work in order.
  coldOpenOneMore: Object.freeze([
    cue('NAR_MORE_001', 'Right. Next up: hunger.', 'coldOpenOneMore', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_MORE_002', 'And temperature. Because being cold is gameplay now.', 'coldOpenOneMore', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_MORE_003', 'And a skill tree. Tiny one. Only twelve fucking nodes.', 'coldOpenOneMore', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // --- Act 4's second fake update: CINEMATIC STORY MODE ----------------------
  //
  // The crafting update collapses and the game immediately overcorrects into a
  // prestige narrative experience. This costs almost no new logic because the
  // act is already heavily scripted — it is the presentation language of a story
  // game, not a story mode.
  //
  // These are played dead straight. The comedy is entirely in a deadpan voice
  // treating "I threw away a backpack" as a character study, so nothing here
  // winks at the audience.
  storyChapter: Object.freeze([
    cue('NAR_STORY_001', 'The backpack was gone.', 'storyChapter', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_STORY_002', 'Good.', 'storyChapter', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  storyLore: Object.freeze([
    cue('NAR_STORY_010', 'The backpack was more than a backpack.', 'storyLore', { zone: 'boss', priority: 95, cooldown: 0 }),
    cue('NAR_STORY_011', 'It was a promise.', 'storyLore', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  storyBossIntro: Object.freeze([
    cue('NAR_STORY_020', 'We meet at last.', 'storyBossIntro', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  storyPhase: Object.freeze([
    cue('NAR_STORY_030', 'Well. This got worse.', 'storyPhase', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // Fires once, after the single quick-time gag. One is a joke about cinematic
  // action games; a fight of them is one of those games.
  storyQte: Object.freeze([
    cue('NAR_STORY_040', 'Storytelling.', 'storyQte', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),

  // --- The Visual Novel companion, returning at the worst possible moment ----
  //
  // One group per outcome, because the joke is that the game remembered which
  // answer was given. The companion's own line is a bubble, as it was in Act 2;
  // only the narrator is voiced.
  vnReunionLove: Object.freeze([
    cue('NAR_VN_100', 'Yeah. Love\'s a pain in the ass.', 'vnReunionLove', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  vnReunionAverage: Object.freeze([
    cue('NAR_VN_101', 'Yep. That\'s apparently romance.', 'vnReunionAverage', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  vnReunionSkip: Object.freeze([
    cue('NAR_VN_102', 'Technically, yeah. You do.', 'vnReunionSkip', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  // Shared closer, whichever variant played.
  vnReunionClose: Object.freeze([
    cue('NAR_VN_010', 'Oh good. The romance thing is back. Right now.', 'vnReunionClose', { zone: 'boss', priority: 95, cooldown: 0 }),
  ]),
  coldOpenRelent: Object.freeze([
    cue('NAR_COLD_003', 'Fair.', 'coldOpenRelent', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  coldOpenOffer: Object.freeze([
    cue('NAR_COLD_004', 'Here. Take this instead.', 'coldOpenOffer', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  feedCombat: Object.freeze([
    cue('NAR_FEED_010', 'Kill them. Then it opens. Incredible.', 'feedCombat', { zone: 'feed', priority: 90, cooldown: 30 }),
    cue('NAR_FEED_011', 'Can\'t walk past this one. Somebody finally thought of that.', 'feedCombat', { zone: 'feed', priority: 90, cooldown: 30 }),
  ]),
  feedRanged: Object.freeze([
    cue('NAR_FEED_020', 'They\'re shooting at us now. From way the hell over there.', 'feedRanged', { zone: 'feed', priority: 90, cooldown: 30 }),
    cue('NAR_FEED_021', 'Ranged opinions. Great.', 'feedRanged', { zone: 'feed', priority: 90, cooldown: 30 }),
  ]),
  feedEdge: Object.freeze([
    cue('NAR_FEED_030', 'The page is leaving us. Move your ass.', 'feedEdge', { zone: 'feed', priority: 90, cooldown: 30 }),
    cue('NAR_FEED_031', 'We\'re about to fall off the damn page.', 'feedEdge', { zone: 'feed', priority: 90, cooldown: 30 }),
  ]),
  dungeonQuiet: Object.freeze([
    cue('NAR_DUNGEON_001', 'Backpack\'s over there. Don\'t start.', 'dungeonQuiet', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_DUNGEON_002', 'Those are the recipes. Step over that shit.', 'dungeonQuiet', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  bossNearDeath: Object.freeze([
    cue('NAR_BOSS_060', 'One rating left. Use the damn star.', 'bossNearDeath', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_061', 'One more hit and we\'re fucked.', 'bossNearDeath', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  boss: Object.freeze([
    cue('NAR_BOSS_001', 'Oh shit. This one is actually good.', 'boss', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_002', 'Twelve thousand likes. We have three ratings and a ZIP file.', 'boss', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_003', 'Hit it till the number goes down. That\'s worked so far.', 'boss', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  // The shield phase. It tells the player their ordinary hits bounce; what
  // actually removes the shield is the disc, which the HUD spells out. The
  // "use the star" line used to live here, from the old design where the star
  // broke the shield — but the star is the low-rating finisher now, so it fired
  // far too early, telling the player to use a move that was not available yet.
  bossShield: Object.freeze([
    cue('NAR_BOSS_010', 'Great. People liked it.', 'bossShield', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_011', 'Five-star shield. Your regular crap won\'t work.', 'bossShield', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  // Fires only when the finisher prompt arms, i.e. once the boss is actually low
  // enough for the star to end it.
  bossFinisherPrompt: Object.freeze([
    cue('NAR_BOSS_012', 'Use the star. That\'s why I gave you the damn thing.', 'bossFinisherPrompt', { zone: 'boss', priority: 92, cooldown: 20 }),
  ]),
  bossShieldBreak: Object.freeze([
    cue('NAR_BOSS_020', 'Not anymore.', 'bossShieldBreak', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_021', 'There. Nobody likes it now.', 'bossShieldBreak', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  bossDesperate: Object.freeze([
    cue('NAR_BOSS_040', 'It\'s got the axe. The axe I made you throw away.', 'bossDesperate', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_041', 'It finished its game. Fucking show-off.', 'bossDesperate', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  bossFirstBurst: Object.freeze([
    cue('NAR_BOSS_030', 'There. Crafting.', 'bossFirstBurst', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  endingWon: Object.freeze([
    cue('NAR_END_001', 'That\'s it. First place. Holy shit, we actually did it.', 'endingWon', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  endingHold: Object.freeze([
    cue('NAR_END_002', 'Nobody can take this away from us. It\'s a local file. We\'re safe.', 'endingHold', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  endingTwist: Object.freeze([
    cue('NAR_END_003', 'Oh. Somebody just uploaded a game.', 'endingTwist', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_END_004', 'Well. Shit. We were first for a minute.', 'endingTwist', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  bossDown: Object.freeze([
    cue('NAR_BOSS_050', 'Zero stars. No reviews. Never happened.', 'bossDown', { zone: 'boss', priority: 90, cooldown: 30 }),
    cue('NAR_BOSS_051', 'One down. Don\'t think about the rest.', 'bossDown', { zone: 'boss', priority: 90, cooldown: 30 }),
  ]),
  votingStart: Object.freeze([
    cue('NAR_VOTING_001', 'Congratulations. Now real people get to ruin everything.', 'votingStart', { zone: 'final', once: true, priority: 100 }),
  ]),
  hit: Object.freeze([
    cue('NAR_HIT_001', 'One-star behavior.', 'hit', { priority: 90, cooldown: 8 }),
    cue('NAR_HIT_002', 'That thing clearly hates the game.', 'hit', { priority: 90, cooldown: 8 }),
    cue('NAR_HIT_003', 'Ow. Good feedback.', 'hit', { priority: 90, cooldown: 8 }),
    cue('NAR_HIT_004', 'That felt personal.', 'hit', { priority: 90, cooldown: 8 }),
    cue('NAR_HIT_005', 'Not a bug. That\'s just the floor being an asshole.', 'hit', { priority: 90, cooldown: 8 }),
  ]),
  combo: Object.freeze([
    cue('NAR_COMBO_001', 'See? Now it looks like we meant to do that.', 'combo', { cooldown: 14 }),
    cue('NAR_COMBO_002', 'Careful. We\'re starting to look competent.', 'combo', { cooldown: 14 }),
    cue('NAR_COMBO_003', 'That jump\'s going straight in the screenshots.', 'combo', { cooldown: 14 }),
    cue('NAR_COMBO_004', 'We\'re huge right now. In this room.', 'combo', { cooldown: 14 }),
  ]),
  idle: Object.freeze([
    cue('NAR_IDLE_001', 'You gonna move, or are we living here now?', 'idle', { cooldown: 20 }),
    cue('NAR_IDLE_002', 'The deadline did not stop because you did.', 'idle', { cooldown: 20 }),
    cue('NAR_IDLE_003', 'I can hear somebody else finishing their game.', 'idle', { cooldown: 20 }),
    cue('NAR_IDLE_004', 'Any time now. No rush. Except, you know, the rush.', 'idle', { cooldown: 20 }),
  ]),
  // --- Added in 1.1.0 and not recorded yet ----------------------------------
  // These show as subtitles until James records them. They are listed in
  // docs/NARRATOR_RECORDING_SCRIPT.md with everything else.
  overtake: Object.freeze([
    cue('NAR_BOARD_001', 'We passed somebody. Don\'t wave.', 'overtake', { priority: 60, cooldown: 20 }),
    cue('NAR_BOARD_002', 'Another one behind us. They worked hard on that. Anyway.', 'overtake', { priority: 60, cooldown: 20 }),
  ]),
  boardTop: Object.freeze([
    cue('NAR_BOARD_003', 'Top of the board. I made the board up. Still counts.', 'boardTop', { priority: 80, cooldown: 0 }),
  ]),
  popupAd: Object.freeze([
    cue('NAR_AD_001', 'A pop-up. On our page. Hit the X.', 'popupAd', { zone: 'feed', priority: 80, cooldown: 0 }),
  ]),
  popupClosed: Object.freeze([
    cue('NAR_AD_002', 'It was the real X. I\'m as surprised as you.', 'popupClosed', { zone: 'feed', priority: 80, cooldown: 0 }),
  ]),
  dailyTheme: Object.freeze([
    cue('NAR_DAILY_001', 'New theme today. Same website. Good luck.', 'dailyTheme', { priority: 100, cooldown: 0 }),
  ]),
  descentFishing: Object.freeze([
    cue('NAR_DESCENT_001', 'Fishing\'s back. Nobody told the fish.', 'descentFishing', { zone: 'scope', priority: 70, cooldown: 0 }),
  ]),
  // These four moments used to write their text straight to the subtitle strip,
  // bypassing the director entirely: they could not rotate, could not be voiced,
  // and could clobber a line that was still being spoken.
  ghost: Object.freeze([
    cue('NAR_GHOST_001', 'You\'re beating your old run. Finally, somebody here is improving.', 'ghost', { priority: 60, cooldown: 30 }),
  ]),
  ratio: Object.freeze([
    cue('NAR_RATIO_001', 'The ratio got better. Don\'t ask questions.', 'ratio', { zone: 'comments', priority: 70, cooldown: 12 }),
  ]),
  roller: Object.freeze([
    cue('NAR_ROLLER_001', 'You touched the number. Now it\'s doing shit.', 'roller', { zone: 'numbers', priority: 70, cooldown: 12 }),
  ]),
  recount: Object.freeze([
    cue('NAR_RECOUNT_001', 'The ratings changed again. Bad news. Keep running.', 'recount', { zone: 'final', priority: 85, cooldown: 10 }),
  ]),
  // Being struck by the audience during the Voting Period, as opposed to being
  // caught by the recount. This was the last line writing straight to the
  // subtitle strip instead of going through the director.
  audienceHit: Object.freeze([
    cue('NAR_AUDIENCE_HIT_001', 'Yep. Somebody hated that.', 'audienceHit', { zone: 'final', priority: 85, cooldown: 10 }),
  ]),
  resultBest: Object.freeze([
    cue('NAR_RESULT_001', 'New personal best. Look at you, actually getting good at this.', 'resultBest', { priority: 100, cooldown: 0 }),
    cue('NAR_RESULT_002', 'Fastest first-place robbery yet.', 'resultBest', { priority: 100, cooldown: 0 }),
    cue('NAR_RESULT_003', 'Again. Apparently stealing first place has replay value.', 'resultBest', { priority: 100, cooldown: 0 }),
  ]),
  resultNormal: Object.freeze([
    cue('NAR_RESULT_004', 'Not a record. Let\'s never talk about that run again.', 'resultNormal', { priority: 100, cooldown: 0 }),
    cue('NAR_RESULT_005', 'That run was... something. Hit restart.', 'resultNormal', { priority: 100, cooldown: 0 }),
    cue('NAR_RESULT_006', 'Restart before somebody sees the score.', 'resultNormal', { priority: 100, cooldown: 0 }),
  ]),
});

export const NARRATION_MANIFEST = Object.freeze(Object.values(NARRATION_LINES).flat());
