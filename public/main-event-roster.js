// Turnbuckle Tussle · Main Event: the cleared roster data the TV and phones draw with (stage 2, 17 December 2026).
// The 20 Showstoppers (the existing Turnbuckle Tussle wrestlers, already cleared), their six named moves each, the
// move classes, the damage rule and the unlock track's counts. The 12 Contenders stay on the server only
// (main-event-roster.js) until their name check is written up, so this file never names them.
// Plain data, shared by the server (main-event-roster.js re-exports it) and the browser.
import {ROSTER as SHOWSTOPPER_CARDS} from './slam-deck-roster.js';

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
export const SHOWSTOPPER_MOVES = [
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

export function buildMoves(basics, specials, signature, finisher) {
  const make = (id, name, anim, power) => Object.freeze({id, tier:TIER_OF[id], name, anim, cls:ANIMS[anim], power});
  return Object.freeze([
    ...basics.map((key, index) => make('basic-' + (index + 1), BASICS[key].name, BASICS[key].anim, BASICS[key].power)),
    ...specials.map(([name, anim], index) => make('special-' + (index + 1), name, anim, POWER.special[ANIMS[anim]])),
    make('signature', signature[0], signature[1], POWER.signature),
    make('finisher', finisher[0], finisher[1], POWER.finisher),
  ]);
}

const cardById = new Map(SHOWSTOPPER_CARDS.map(card => [card.id, card]));

/**
 * The Hall of Fame (17 December 2026): a top tier above the Showstoppers, earned by playing (UNLOCK_TRACK). Original
 * veteran characters, a small step up: their five stats add up to 365, where every Contender and Showstopper adds up
 * to 350, with the same six-move card and no extra hit points. The simulation keeps their edge small (370 gave them
 * up to 1.29 times an even share in an 8-player Tournament; 365 keeps them within about 0.95 to 1.10 in every match
 * type): docs/MAIN_EVENT_MATCH_TYPES_2026-12-17.md. Names had a general web search for
 * clashes with real wrestlers (none found); no trade mark register was searched.
 * [id, name, gimmick, [power, speed, agility, stamina, crowd], [plate, accent], [basics], [specials], signature, finisher]
 */
export const HALL_OF_FAME_ROWS = [
  ['lighthouse-lionel', 'Lighthouse Lionel', 'Retired lighthouse keeper, seven feet tall, whose stare can be seen from the sea',
    [91, 47, 55, 89, 83], ['#1d3557', '#ffd23f'], ['bigboot', 'lariat'], [['Foghorn Slam', 'bodyslam'], ['Beacon Splash', 'splash']], ['Lamp Room Lariat', 'clothesline'], ['Rocks Ahead Drop', 'fin-lift']],
  ['clockwork-clara', 'Clockwork Clara', 'Master clockmaker who has never once been late for a bell',
    [74, 76, 77, 85, 53], ['#7b2cbf', '#e9c46a'], ['forearm', 'chop'], [['Pendulum Suplex', 'suplex'], ['Cuckoo Crossbody', 'crossbody']], ['Second Hand Kick', 'dropkick'], ['Grandfather Clock', 'fin-lift']],
  ['volcano-vera', 'Volcano Vera', 'Island powerhouse who has been rumbling for thirty years',
    [94, 51, 55, 89, 76], ['#9d0208', '#ffba08'], ['shoulder', 'punch'], [['Lava Flow Slam', 'bodyslam'], ['Ash Cloud Elbow', 'elbow']], ['Magma Lariat', 'clothesline'], ['Caldera Crash', 'fin-lift']],
  ['stormchaser-sid', 'Stormchaser Sid', 'Veteran high-flyer who chases weather fronts on his days off',
    [51, 87, 93, 71, 63], ['#264653', '#90e0ef'], ['dropkick', 'chop'], [['Twister Moonsault', 'moonsault'], ['Eye of the Storm Suplex', 'suplex']], ['Thunderclap Kick', 'dropkick'], ['Supercell Dive', 'fin-rocket']],
  ['barnacle-bea', 'Barnacle Bea', 'Old sea captain who has been wrestling longer than the ring has existed',
    [87, 49, 65, 89, 75], ['#2a9d8f', '#f4a261'], ['punch', 'clothesline'], [['Gangplank Backbreaker', 'backbreaker'], ['Crow’s Nest Elbow', 'elbow']], ['Broadside Lariat', 'clothesline'], ['Man Overboard', 'fin-lift']],
  ['the-headmistress', 'The Headmistress', 'Strict, silver-haired and unbeaten at parents’ evening',
    [75, 75, 87, 73, 55], ['#3c096c', '#f8f9fa'], ['chop', 'forearm'], [['Detention Suplex', 'suplex'], ['Bell Tower Missile', 'missile']], ['Hundred Lines Kick', 'dropkick'], ['Top of the Class', 'fin-rocket']],
];
export const HALL_OF_FAME = Object.freeze(HALL_OF_FAME_ROWS.map(([id, name, gimmick, [power, speed, agility, stamina, crowd], colours, basics, specials, signature, finisher], index) =>
  Object.freeze({id, name, set:'hall-of-fame', no:index + 1, gimmick, stats:Object.freeze({power, speed, agility, stamina, crowd}),
    colours:Object.freeze([...colours]), clearance:'checked', moves:buildMoves(basics, specials, signature, finisher)})));
const freezeStats = stats => Object.freeze({power:stats.power, speed:stats.speed, agility:stats.agility, stamina:stats.stamina, crowd:stats.crowd});

export const SHOWSTOPPERS = Object.freeze(SHOWSTOPPER_MOVES.map(([id, basics, specials, signature, finisher], index) => {
  const card = cardById.get(id);
  if (!card) throw new Error('Unknown Showstopper ' + id);
  return Object.freeze({id, name:card.name, set:'showstoppers', no:index + 1, gimmick:card.gimmick, stats:freezeStats(card.stats),
    colours:Object.freeze([...card.colours]), clearance:'existing', moves:buildMoves(basics, specials, signature, finisher)});
}));
/** Every wrestler the TV and phones can draw (the cleared sets), by id. The name is kept from stage 2. */
export const showstopperById = new Map([...SHOWSTOPPERS, ...HALL_OF_FAME].map(item => [item.id, item]));
/** The cleared wrestlers in card order: the Showstoppers, then the Hall of Fame. */
export const CLEARED = Object.freeze([...SHOWSTOPPERS, ...HALL_OF_FAME]);

/** Damage = power + (class stat − 60) ÷ 10, rounded half up. A Finisher never does less than FINISHER_FLOOR. */
export function damageFor(wrestler, move) {
  const raw = Math.floor(move.power + (wrestler.stats[CLASSES[move.cls].stat] - STAT_PIVOT) / STAT_DIVISOR + 0.5);
  return Math.max(move.tier === 'finisher' ? FINISHER_FLOOR : 1, raw);
}

/**
 * After this many finished matches the house has this many of each set, plus the named cosmetic extras. The Hall of
 * Fame joins from 5 matches (two at a time), so a new house never meets it and every guest can still pick it.
 */
export const UNLOCK_TRACK = Object.freeze([
  Object.freeze({matches:0, showstoppers:8, contenders:4, hallOfFame:0, extras:Object.freeze([])}),
  Object.freeze({matches:1, showstoppers:10, contenders:5, hallOfFame:0, extras:Object.freeze([])}),
  Object.freeze({matches:3, showstoppers:12, contenders:6, hallOfFame:0, extras:Object.freeze(['entrance-flourishes'])}),
  Object.freeze({matches:5, showstoppers:14, contenders:7, hallOfFame:2, extras:Object.freeze(['gold-frames'])}),
  Object.freeze({matches:10, showstoppers:18, contenders:9, hallOfFame:4, extras:Object.freeze(['alternative-specials'])}),
  Object.freeze({matches:20, showstoppers:20, contenders:12, hallOfFame:6, extras:Object.freeze(['legend-frames'])}),
]);

