// Turnbuckle Tussle · Main Event: the 38 wrestlers (20 Showstoppers, 12 Contenders, 6 Hall of Fame), their six named
// moves each, and the house unlock track.
// Stage 1 data (16 December 2026). Design: docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md (Version 2) on
// claude/turnbuckle-main-event, settled by docs/OWNER_DIRECTION_2026-12-16.md. Build record and every changed
// number or name: docs/MAIN_EVENT_BUILD_2026-12-16.md.
//
// The 20 Showstoppers re-use the existing Turnbuckle Tussle ids, names and stats (public/slam-deck-roster.js), so
// a card means the same wrestler in both formats. The 12 Contenders are new working names: each carries
// clearance 'pending' and is left out of everything players can pick or pull until a name check is written up.
// Basic move names are generic wrestling terms; every special, Signature and Finisher name is original.
// Plain data only: it is shared by the engine, the simulation and (in stage 2) the views.
import {ANIMS, BASICS, CLASSES, FINISHER_FLOOR, HALL_OF_FAME, MOVE_SLOTS, POWER, SHOWSTOPPERS, STAT_DIVISOR, STAT_PIVOT, TIER_OF, UNLOCK_TRACK,
  buildMoves, damageFor} from './public/main-event-roster.js';

export {ANIMS, BASICS, CLASSES, FINISHER_FLOOR, MOVE_SLOTS, POWER, STAT_DIVISOR, STAT_PIVOT, TIER_OF, UNLOCK_TRACK};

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

export const WRESTLERS = Object.freeze([
  ...SHOWSTOPPERS,
  ...CONTENDER_ROWS.map(([id, name, nickname, style, [power, speed, agility, stamina, crowd], basics, specials, signature, finisher], index) =>
    Object.freeze({id, name, set:'contenders', no:index + 1, nickname, style, stats:Object.freeze({power, speed, agility, stamina, crowd}),
      clearance:'pending', moves:buildMoves(basics, specials, signature, finisher)})),
  ...HALL_OF_FAME,
]);

export const wrestlerById = new Map(WRESTLERS.map(item => [item.id, item]));
export const moveOf = (wrestlerId, moveId) => wrestlerById.get(wrestlerId)?.moves.find(move => move.id === moveId) ?? null;

/** Damage = power + (class stat − 60) ÷ 10, rounded half up. A Finisher never does less than FINISHER_FLOOR. */
export function moveDamage(wrestlerId, moveId) {
  const wrestler = wrestlerById.get(wrestlerId);
  const move = moveOf(wrestlerId, moveId);
  if (!wrestler || !move) throw new RangeError('Unknown wrestler or move.');
  return damageFor(wrestler, move);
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
  hallOfFame:Object.freeze(HALL_OF_FAME.map(item => item.id)),
});
export function trackStep(matches) {
  const count = Number.isInteger(matches) && matches > 0 ? matches : 0;
  return UNLOCK_TRACK.reduce((best, step) => step.matches <= count ? step : best, UNLOCK_TRACK[0]);
}

/** Every wrestler and extra a house with `matches` finished matches is entitled to. */
export function entitlement(matches) {
  const step = trackStep(matches);
  return {
    wrestlers:[...UNLOCK_ORDER.showstoppers.slice(0, step.showstoppers), ...UNLOCK_ORDER.contenders.slice(0, step.contenders),
      ...UNLOCK_ORDER.hallOfFame.slice(0, step.hallOfFame ?? 0)],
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
