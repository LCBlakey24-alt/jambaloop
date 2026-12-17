// Turnbuckle Tussle · Main Event: the 32 wrestlers, their six named moves each, and the house unlock track.
// Stage 1 data (16 December 2026). Design: docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md (Version 2) on
// claude/turnbuckle-main-event, settled by docs/OWNER_DIRECTION_2026-12-16.md. Build record and every changed
// number or name: docs/MAIN_EVENT_BUILD_2026-12-16.md.
//
// The 20 Showstoppers re-use the existing Turnbuckle Tussle ids, names and stats (public/slam-deck-roster.js), so
// a card means the same wrestler in both formats. The 12 Contenders are new working names: each carries
// clearance 'pending' and is left out of everything players can pick or pull until a name check is written up.
// Basic move names are generic wrestling terms; every special, Signature and Finisher name is original.
// Plain data only: it is shared by the engine, the simulation and (in stage 2) the views.
import {ROSTER as SHOWSTOPPER_CARDS} from './public/slam-deck-roster.js';

/** A move's class picks the stat that scales it. A defender who Counters names the class (optional reaction). */
export const CLASSES = Object.freeze({
  strike:Object.freeze({label:'Strike', stat:'power'}),
  grapple:Object.freeze({label:'Grapple', stat:'stamina'}),
  aerial:Object.freeze({label:'Aerial', stat:'agility'}),
});

/** Animation ids the stage 2 ring will play, and the class each one belongs to (from the look test's moves.js). */
export const ANIMS = Object.freeze({
  punch:'strike', chop:'strike', clothesline:'strike', dropkick:'strike', rebound:'strike',
  bodyslam:'grapple', suplex:'grapple', backbreaker:'grapple', 'fin-lift':'grapple',
  elbow:'aerial', splash:'aerial', crossbody:'aerial', missile:'aerial', moonsault:'aerial', 'fin-rocket':'aerial',
});

/** Basics: generic moves. Each wrestler brings two; they are always ready. Every basic is a Strike. */
export const BASICS = Object.freeze({
  punch:Object.freeze({name:'Punch', anim:'punch', power:9}),
  forearm:Object.freeze({name:'Forearm Smash', anim:'punch', power:10}),
  bigboot:Object.freeze({name:'Big Boot', anim:'punch', power:10}),
  chop:Object.freeze({name:'Knife-edge Chop', anim:'chop', power:10}),
  clothesline:Object.freeze({name:'Clothesline', anim:'clothesline', power:11}),
  lariat:Object.freeze({name:'Running Lariat', anim:'clothesline', power:11}),
  dropkick:Object.freeze({name:'Dropkick', anim:'dropkick', power:11}),
  shoulder:Object.freeze({name:'Shoulder Block', anim:'rebound', power:11}),
});

/**
 * Base power by tier (the brief's first numbers, kept after the simulation: see the build record).
 * Specials depend on their class; the Signature and Finisher are the same for every wrestler.
 */
export const POWER = Object.freeze({
  special:Object.freeze({strike:13, grapple:16, aerial:20}),
  signature:24,
  finisher:35,
});
/** A Finisher never does less than this, so one that is allowed always ends that wrestler's match. */
export const FINISHER_FLOOR = 35;
/** Damage = power + (class stat − STAT_PIVOT) ÷ STAT_DIVISOR, rounded half up. */
export const STAT_PIVOT = 60;
export const STAT_DIVISOR = 10;

/** The six move slots every wrestler has, in card order. A command names one of these. */
export const MOVE_SLOTS = Object.freeze(['basic-1', 'basic-2', 'special-1', 'special-2', 'signature', 'finisher']);
export const TIER_OF = Object.freeze({'basic-1':'basic', 'basic-2':'basic', 'special-1':'special', 'special-2':'special',
  signature:'signature', finisher:'finisher'});

// [id, [basic, basic], [[special, anim], [special, anim]], [signature, anim], [finisher, anim]]
// Names follow the look test (prototypes/turnbuckle-main-event/roster.js) except where the build record lists a
// change: Turbo Tortoise's Finisher (was "Shell Shock") and Bernie Marsh's first special (was "Old School Suplex").
const SHOWSTOPPER_MOVES = [
  ['granite-gran', ['forearm', 'chop'], [['Tea Tray Slam', 'bodyslam'], ['Kerbside Elbow', 'elbow']], ['Mortar Mixer', 'suplex'], ['Kerbstone Drop', 'fin-lift']],
  ['polite-yeti', ['bigboot', 'shoulder'], [['Avalanche Apology', 'bodyslam'], ['Snowdrift Splash', 'splash']], ['Excuse Me Express', 'rebound'], ['Terribly Sorry Tumble', 'fin-lift']],
  ['dot-dynamo', ['dropkick', 'chop'], [['Spoke Spinner', 'suplex'], ['Rail Ride Crossbody', 'crossbody']], ['Wheelie Whirl', 'dropkick'], ['Ramp Rocket', 'fin-rocket']],
  ['marmalade-max', ['punch', 'dropkick'], [['Scratch Post Suplex', 'suplex'], ['Cat Flap Crossbody', 'crossbody']], ['Curiosity Kick', 'dropkick'], ['Nine Lives Spiral', 'fin-rocket']],
  ['turbo-tortoise', ['forearm', 'shoulder'], [['Shell Backbreaker', 'backbreaker'], ['Slow Motion Splash', 'splash']], ['Hare Today', 'rebound'], ['Tortoise Topple', 'fin-lift']],
  ['masked-librarian', ['chop', 'dropkick'], [['Due Date Suplex', 'suplex'], ['Overdue Elbow', 'elbow']], ['Quiet Please', 'chop'], ['Final Chapter', 'fin-rocket']],
  ['glitter-goliath', ['bigboot', 'lariat'], [['Sequin Slam', 'bodyslam'], ['Spotlight Splash', 'splash']], ['Glitter Lariat', 'clothesline'], ['Grand Finale', 'fin-lift']],
  ['neon-nightjar', ['dropkick', 'forearm'], [['Night Shift Suplex', 'suplex'], ['Neon Moonsault', 'moonsault']], ['Glow Kick', 'dropkick'], ['Midnight Swoop', 'fin-rocket']],
  ['hailstorm-hattie', ['lariat', 'chop'], [['Gale Force Suplex', 'suplex'], ['Hailstone Crossbody', 'crossbody']], ['Cold Front', 'clothesline'], ['Weather Warning', 'fin-lift']],
  ['iron-pudding', ['shoulder', 'punch'], [['Custard Slam', 'bodyslam'], ['Wobble Splash', 'splash']], ['Jelly Belly Bump', 'rebound'], ['Pudding Plunge', 'splash']],
  ['jetpack-juno', ['dropkick', 'forearm'], [['Launchpad Suplex', 'suplex'], ['Booster Missile', 'missile']], ['Thruster Kick', 'dropkick'], ['Afterburner Dive', 'fin-rocket']],
  ['banjo-bouncer', ['forearm', 'clothesline'], [['Guest List Slam', 'bodyslam'], ['Velvet Rope Elbow', 'elbow']], ['Last Dance Lariat', 'clothesline'], ['Closing Time', 'fin-lift']],
  ['captain-compost', ['punch', 'shoulder'], [['Wheelbarrow Backbreaker', 'backbreaker'], ['Muck Spreader Elbow', 'elbow']], ['Second Wind Shoulder', 'rebound'], ['Compost Heap', 'splash']],
  ['pixel-pirate', ['dropkick', 'chop'], [['Save Point Suplex', 'suplex'], ['Pixel Missile', 'missile']], ['Speedrun Kick', 'dropkick'], ['Level Up Leap', 'fin-rocket']],
  ['duchess-drizzle', ['chop', 'forearm'], [['Puddle Suplex', 'suplex'], ['Downpour Crossbody', 'crossbody']], ['Umbrella Poke', 'punch'], ['Brolly Spin', 'fin-lift']],
  ['professor-pretzel', ['chop', 'dropkick'], [['Knotted Backbreaker', 'backbreaker'], ['Downward Moonsault', 'moonsault']], ['Salted Kick', 'dropkick'], ['Twisted Pretzel', 'suplex']],
  ['thunderwool', ['shoulder', 'clothesline'], [['Shearing Slam', 'bodyslam'], ['Hilltop Elbow', 'elbow']], ['Sheepdog Sprint', 'rebound'], ['Flock Drop', 'fin-lift']],
  ['kettlebell-kai', ['punch', 'lariat'], [['Deadlift Suplex', 'suplex'], ['Cooldown Splash', 'splash']], ['Rep Count Lariat', 'clothesline'], ['Rep Max Press', 'fin-lift']],
  ['moonbeam-mabel', ['dropkick', 'chop'], [['Upside-Down Suplex', 'suplex'], ['Crescent Moonsault', 'moonsault']], ['Starlight Kick', 'dropkick'], ['Full Moon Flip', 'fin-rocket']],
  ['sir-scone', ['forearm', 'chop'], [['Teatime Slam', 'bodyslam'], ['Clotted Crossbody', 'crossbody']], ['Jam Tomorrow Jab', 'punch'], ['Cream Tea Crash', 'splash']],
];

// The realistic set. Original people; no likeness of any real wrestler is intended. Working names only.
// [id, name, nickname, style, [power, speed, agility, stamina, crowd], [basics], [specials], signature, finisher]
const CONTENDER_ROWS = [
  ['rosa-valdera', 'Rosa Valdera', 'Skylark', 'High-flyer', [45, 92, 95, 60, 58], ['dropkick', 'chop'], [['Skylark Moonsault', 'moonsault'], ['Valdera Suplex', 'suplex']], ['Wingbeat Kick', 'dropkick'], ['Skylark Spiral', 'fin-rocket']],
  ['dayo-adeyemi', 'Dayo Adeyemi', 'The Anchor', 'Powerhouse', [96, 48, 40, 90, 76], ['punch', 'shoulder'], [['Harbour Slam', 'bodyslam'], ['Dockside Splash', 'splash']], ['Tidebreaker Lariat', 'clothesline'], ['Anchor Drop', 'fin-lift']],
  ['hana-mori', 'Hana Mori', 'Iron Lotus', 'Striker', [70, 88, 80, 62, 50], ['chop', 'dropkick'], [['Lotus Backbreaker', 'backbreaker'], ['Falling Petal', 'missile']], ['Petal Storm', 'dropkick'], ['Iron Bloom', 'fin-rocket']],
  ['callum-reid', 'Callum Reid', 'Highland Hammer', 'Brawler', [92, 60, 45, 85, 68], ['forearm', 'lariat'], [['Caber Toss', 'bodyslam'], ['Peak Elbow', 'elbow']], ['Glen Hammer', 'clothesline'], ['Highland Fling', 'fin-lift']],
  ['priya-shah', 'Priya Shah', 'The Comet', 'All-rounder', [62, 90, 86, 58, 54], ['dropkick', 'forearm'], [['Orbit Suplex', 'suplex'], ['Comet Trail', 'crossbody']], ['Meteor Kick', 'dropkick'], ['Starfall', 'fin-rocket']],
  ['tomasz-nowak', 'Tomasz Nowak', 'Timber', 'Giant', [98, 35, 40, 95, 82], ['bigboot', 'chop'], [['Sawmill Slam', 'bodyslam'], ['Treetop Elbow', 'elbow']], ['Lumber Lariat', 'clothesline'], ['Timber Fall', 'fin-lift']],
  ['jada-brooks', 'Jada Brooks', 'Bulldozer', 'Powerhouse', [90, 66, 50, 84, 60], ['shoulder', 'forearm'], [['Groundwork Slam', 'bodyslam'], ['Site Clearance Splash', 'splash']], ['Full Throttle', 'rebound'], ['Bulldozer Drop', 'fin-lift']],
  ['mateo-rios', 'Mateo Ríos', 'The Rooftop', 'High-flyer', [48, 94, 96, 55, 57], ['dropkick', 'chop'], [['Rooftop Crossbody', 'crossbody'], ['Chimney Suplex', 'suplex']], ['Skyline Kick', 'dropkick'], ['Rooftop Corkscrew', 'fin-rocket']],
  ['grace-lind', 'Grace Lind', 'Northern Light', 'Technician', [74, 70, 66, 82, 58], ['forearm', 'dropkick'], [['Fjord Suplex', 'suplex'], ['Polar Elbow', 'elbow']], ['Midnight Sun Kick', 'dropkick'], ['Aurora Bridge', 'suplex']],
  ['samir-haddad', 'Samir Haddad', 'The Engineer', 'Technician', [76, 68, 62, 88, 56], ['punch', 'chop'], [['Load-bearing Backbreaker', 'backbreaker'], ['Cantilever Elbow', 'elbow']], ['Precision Strike', 'punch'], ['Blueprint Slam', 'fin-lift']],
  ['ika-fale', 'Ika Fale', 'Tidewall', 'Gentle giant', [95, 40, 52, 93, 70], ['bigboot', 'shoulder'], [['Breakwater Slam', 'bodyslam'], ['High Tide Splash', 'splash']], ['Undertow Lariat', 'clothesline'], ['King Tide Drop', 'fin-lift']],
  ['bernie-marsh', 'Bernie Marsh', 'Old Reliable', 'Veteran brawler', [80, 50, 45, 90, 85], ['punch', 'lariat'], [['Vintage Suplex', 'suplex'], ['Veteran’s Elbow', 'elbow']], ['Thirty Years Lariat', 'clothesline'], ['Long Service Slam', 'fin-lift']],
];

function buildMoves(basics, specials, signature, finisher) {
  const make = (id, name, anim, power) => Object.freeze({id, tier:TIER_OF[id], name, anim, cls:ANIMS[anim], power});
  return Object.freeze([
    ...basics.map((key, index) => make('basic-' + (index + 1), BASICS[key].name, BASICS[key].anim, BASICS[key].power)),
    ...specials.map(([name, anim], index) => make('special-' + (index + 1), name, anim, POWER.special[ANIMS[anim]])),
    make('signature', signature[0], signature[1], POWER.signature),
    make('finisher', finisher[0], finisher[1], POWER.finisher),
  ]);
}

const showstopperById = new Map(SHOWSTOPPER_CARDS.map(card => [card.id, card]));
const freezeStats = stats => Object.freeze({power:stats.power, speed:stats.speed, agility:stats.agility, stamina:stats.stamina, crowd:stats.crowd});

export const WRESTLERS = Object.freeze([
  ...SHOWSTOPPER_MOVES.map(([id, basics, specials, signature, finisher], index) => {
    const card = showstopperById.get(id);
    if (!card) throw new Error('Unknown Showstopper ' + id);
    return Object.freeze({id, name:card.name, set:'showstoppers', no:index + 1, gimmick:card.gimmick, stats:freezeStats(card.stats),
      colours:Object.freeze([...card.colours]), clearance:'existing', moves:buildMoves(basics, specials, signature, finisher)});
  }),
  ...CONTENDER_ROWS.map(([id, name, nickname, style, [power, speed, agility, stamina, crowd], basics, specials, signature, finisher], index) =>
    Object.freeze({id, name, set:'contenders', no:index + 1, nickname, style, stats:Object.freeze({power, speed, agility, stamina, crowd}),
      clearance:'pending', moves:buildMoves(basics, specials, signature, finisher)})),
]);

export const wrestlerById = new Map(WRESTLERS.map(item => [item.id, item]));
export const moveOf = (wrestlerId, moveId) => wrestlerById.get(wrestlerId)?.moves.find(move => move.id === moveId) ?? null;

/** Damage = power + (class stat − 60) ÷ 10, rounded half up. A Finisher never does less than FINISHER_FLOOR. */
export function moveDamage(wrestlerId, moveId) {
  const wrestler = wrestlerById.get(wrestlerId);
  const move = moveOf(wrestlerId, moveId);
  if (!wrestler || !move) throw new RangeError('Unknown wrestler or move.');
  const raw = Math.floor(move.power + (wrestler.stats[CLASSES[move.cls].stat] - STAT_PIVOT) / STAT_DIVISOR + 0.5);
  return Math.max(move.tier === 'finisher' ? FINISHER_FLOOR : 1, raw);
}

// ---- House collection (held on the TV; the engine only reads it and reports what a match adds) ----

/** A brand-new house: 8 Showstoppers and 4 Contenders, enough to seat 8 players with no duplicates. */
export const NEW_HOUSE = Object.freeze({
  showstoppers:Object.freeze(['granite-gran', 'polite-yeti', 'dot-dynamo', 'marmalade-max', 'turbo-tortoise', 'masked-librarian',
    'thunderwool', 'glitter-goliath']),
  contenders:Object.freeze(['rosa-valdera', 'dayo-adeyemi', 'priya-shah', 'callum-reid']),
});
/** The order further wrestlers join a house: the new-house set first, then roster number. */
export const UNLOCK_ORDER = Object.freeze({
  showstoppers:Object.freeze([...NEW_HOUSE.showstoppers, ...WRESTLERS.filter(item => item.set === 'showstoppers'
    && !NEW_HOUSE.showstoppers.includes(item.id)).map(item => item.id)]),
  contenders:Object.freeze([...NEW_HOUSE.contenders, ...WRESTLERS.filter(item => item.set === 'contenders'
    && !NEW_HOUSE.contenders.includes(item.id)).map(item => item.id)]),
});
/** After this many finished matches the house has this many of each set, plus the named cosmetic extras. */
export const UNLOCK_TRACK = Object.freeze([
  Object.freeze({matches:0, showstoppers:8, contenders:4, extras:Object.freeze([])}),
  Object.freeze({matches:1, showstoppers:10, contenders:5, extras:Object.freeze([])}),
  Object.freeze({matches:3, showstoppers:12, contenders:6, extras:Object.freeze(['entrance-flourishes'])}),
  Object.freeze({matches:5, showstoppers:14, contenders:7, extras:Object.freeze(['gold-frames'])}),
  Object.freeze({matches:10, showstoppers:18, contenders:9, extras:Object.freeze(['alternative-specials'])}),
  Object.freeze({matches:20, showstoppers:20, contenders:12, extras:Object.freeze(['legend-frames'])}),
]);

export function trackStep(matches) {
  const count = Number.isInteger(matches) && matches > 0 ? matches : 0;
  return UNLOCK_TRACK.reduce((best, step) => step.matches <= count ? step : best, UNLOCK_TRACK[0]);
}

/** Every wrestler and extra a house with `matches` finished matches is entitled to. */
export function entitlement(matches) {
  const step = trackStep(matches);
  return {
    wrestlers:[...UNLOCK_ORDER.showstoppers.slice(0, step.showstoppers), ...UNLOCK_ORDER.contenders.slice(0, step.contenders)],
    extras:UNLOCK_TRACK.filter(item => item.matches <= step.matches).flatMap(item => item.extras),
  };
}

/**
 * Check a collection sent by a TV: keep only known ids, never more than the track allows for its match count,
 * and always the new-house set (a guest is never at a disadvantage). Never throws on bad input.
 * The result is plain data: {v, matches, unlocked, rares, extras}.
 */
export function sanitiseHouse(house) {
  const raw = house && typeof house === 'object' ? house : {};
  const matches = Number.isInteger(raw.matches) && raw.matches >= 0 ? Math.min(raw.matches, 100000) : 0;
  const allowed = entitlement(matches);
  const allowedSet = new Set(allowed.wrestlers);
  const claimed = new Set(Array.isArray(raw.unlocked) ? raw.unlocked.filter(id => typeof id === 'string') : []);
  const newHouse = new Set([...NEW_HOUSE.showstoppers, ...NEW_HOUSE.contenders]);
  const unlocked = allowed.wrestlers.filter(id => newHouse.has(id) || claimed.has(id));
  const rares = [];
  const seenRare = new Set();
  for (const item of Array.isArray(raw.rares) ? raw.rares : []) {
    if (!item || !allowedSet.has(item.id) || !['foil', 'prism'].includes(item.rarity)) continue;
    const key = item.id + ':' + item.rarity;
    if (!seenRare.has(key)) { seenRare.add(key); rares.push({id:item.id, rarity:item.rarity}); }
  }
  const extras = Array.isArray(raw.extras) ? allowed.extras.filter(id => raw.extras.includes(id)) : [];
  return {v:1, matches, unlocked, rares, extras};
}

/**
 * The wrestlers players may pick or pull from this house. Pending wrestlers (the Contenders until their name check
 * is written up) are left out unless a test asks for them with includePending.
 */
export function offeredWrestlers(house, {includePending = false} = {}) {
  const checked = sanitiseHouse(house);
  return checked.unlocked.filter(id => includePending || wrestlerById.get(id).clearance !== 'pending');
}

/** What finishing one more match adds to a house: the next step of the track and any rare cards pulled. */
export function matchUnlocks(house, pulledRares = []) {
  const before = sanitiseHouse(house);
  const matches = before.matches + 1;
  const now = entitlement(matches);
  const had = new Set(before.unlocked);
  const newlyUnlocked = now.wrestlers.filter(id => !had.has(id));
  const newExtras = now.extras.filter(id => !before.extras.includes(id));
  const rareKeys = new Set(before.rares.map(item => item.id + ':' + item.rarity));
  const newRares = [];
  for (const item of pulledRares) {
    const key = item.id + ':' + item.rarity;
    if (['foil', 'prism'].includes(item.rarity) && wrestlerById.has(item.id) && !rareKeys.has(key)) { rareKeys.add(key); newRares.push({id:item.id, rarity:item.rarity}); }
  }
  return {
    newlyUnlocked, newExtras, newRares,
    house:{v:1, matches, unlocked:[...before.unlocked, ...newlyUnlocked], rares:[...before.rares, ...newRares], extras:[...before.extras, ...newExtras]},
  };
}
