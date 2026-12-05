/**
 * Relic Riot's original, authoritative card-battle rules (rules version original-2026-12-05).
 * Twelve original characters in two factions, each with their own 24-card deck; a free-for-all
 * and a Heroes v Monsters team battle for 2–12 players; a short pick phase before the cards are dealt.
 * Private engine state must never be sent to a browser; use publicView().
 * The room adapter authenticates actors and supplies node:crypto.randomInt.
 * Rules: docs/RELIC_RIOT_RULES_2026-12-05.md. Every name, card and effect here is original Jambaloop work.
 */

const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 128;
const LOG_LIMIT = 8;
const HEALTH = 12;
const SHIELD_LIMIT = 5;
const HAND_LIMIT = 7;
const PLAY_LIMIT = 3;
const OPENING_TURN_LIMIT = 2;
// An uneven team battle: the smaller side moves first, each of its characters starts with extra health, and the
// side shares out a little shield one at a time from its first seat. Measured, not guessed: see the review document.
const UNEVEN = Object.freeze({1:{health:13, shield:1}, 2:{health:6, shield:2}, 3:{health:4, shield:2}, 4:{health:1, shield:11}, 5:{health:1, shield:7}});
// Going second is a small handicap, so the duellist or the side that moves second starts with this much shield
// in total, handed out one at a time from that side's first seat (see secondShields).
const SECOND_SHIELD = Object.freeze({2:1, 4:2, 6:3, 8:3, 10:4, 12:0});
// The storm at each table size: [first lap, first damage and each rise, laps between rises]. It starts later and
// grows more slowly than before, so players rather than the storm settle more games (owner's decision, 5 December
// 2026). In a team battle of 8 to 10 a longer game tips towards the Heroes, so there it starts early but weak.
// Measured, not guessed: see the review document.
const STORM = Object.freeze({
  ffa:Object.freeze({2:[9, 1, 1], 3:[6, 1, 1], 4:[6, 1, 1], 5:[6, 1, 3], 6:[6, 1, 3], 7:[6, 1, 3], 8:[6, 1, 3], 9:[5, 1, 3], 10:[5, 1, 3], 11:[4, 1, 3], 12:[3, 1, 3]}),
  teams:Object.freeze({2:[9, 1, 1], 3:[8, 1, 1], 4:[7, 1, 1], 5:[5, 1, 3], 6:[4, 1, 3], 7:[4, 1, 3], 8:[2, 1, 3], 9:[2, 1, 3], 10:[2, 1, 2], 11:[3, 2, 2], 12:[3, 2, 2]}),
});
// In a duel the second player also starts with one extra card.
const SECOND_CARDS = 1;
/** How a side's starting shield is shared out, seat by seat, from the side's first seat. */
export const secondShields = (total, size) => Array.from({length:size}, (_, index) => Math.floor(total / size) + (index < total % size ? 1 : 0));
export const RULES_VERSION = 'original-2026-12-05';
export const MODES = Object.freeze(['ffa', 'teams']);
export const SIDES = Object.freeze(['heroes', 'monsters']);
export const PLAYER_LIMITS = Object.freeze({min:2, max:12});

/**
 * The few numbers that change with the size of the table. Each is one line in the rules and on the TV.
 * stormStart: the lap the gathering storm begins; stormStep: its first damage, and how much harder it gets each
 *   time it rises; stormEvery: how many laps pass between rises.
 * creep: after lap one a lap lasts one turn more than the characters still standing, so the storm lands one
 *   seat later every lap and no seat is always the last to act before it.
 * openingFloor: nobody can be attacked below this health in lap one.
 * reach: at a big free-for-all you can only attack the two nearest rivals on each side of you.
 * secondShield: the shield the duellist or even side that moves second starts with (shared out from its first seat);
 *   secondCards: the extra cards the second duellist starts with. smallHealth, smallShield: the smaller side's head start.
 */
export function tableRules(mode, count) {
  const teams = mode === 'teams';
  // A one-against-one team battle is simply a duel.
  const size = Math.min(PLAYER_LIMITS.max, Math.max(PLAYER_LIMITS.min, count));
  const [stormStart, stormStep, stormEvery] = STORM[teams ? 'teams' : 'ffa'][size];
  const uneven = teams && count % 2 === 1 ? UNEVEN[(count - 1) / 2] : null;
  return {stormStart, stormStep, stormEvery, creep:count > 2 ? 1 : 0, openingFloor:count <= 4 ? 0 : 6, reach:!teams && count >= 7 ? 2 : 0,
    secondShield:count === 2 || teams && count % 2 === 0 ? SECOND_SHIELD[count] : 0, secondCards:count === 2 ? SECOND_CARDS : 0, smallHealth:uneven?.health ?? 0, smallShield:uneven?.shield ?? 0};
}

// Shared icon cards. Every character's deck is a different mix of these plus three named cards of their own.
const SHARED = Object.freeze({
  rattle:{label:'Relic Rattle', hit:3},
  jab:{label:'Quick Jab', hit:1, again:true},
  ward:{label:'Pocket Ward', shield:2},
  mend:{label:'Campfire Snack', heal:2},
  idea:{label:'Bright Idea', draw:1, again:true},
  bash:{label:'Shield Bash', hit:2, shield:1},
  swipe:{label:'Cheeky Swipe', hit:2, heal:1},
});

const character = (id, side, name, title, colour, style, description, reason, limit, mix, own) => Object.freeze({id, side, name, title, colour, style, description, reason, limit,
  mix:Object.freeze(mix), own:Object.freeze(own.map(([key, label, copies, text, effect]) => Object.freeze({key, label, copies, text, ...effect})))});

export const CHARACTERS = Object.freeze([
  character('lantern', 'heroes', 'Luma Reed', 'Lantern Scout', '#f8c66a', 'Direct attacks',
    'A fearless bog explorer whose lantern packs a bright little punch.',
    'The clearest attacker: point at a rival and hit hard.', 'Her own cards add no healing, shield or extra cards.',
    {rattle:7, jab:4, ward:3, mend:2, idea:2}, [
      ['lunge', 'Lantern Lunge', 3, 'Hit a rival for 4.', {hit:4}],
      ['flash', 'Blinding Flash', 2, 'Hit the nearest rival on each side of you for 2.', {hitSides:2}],
      ['marsh', 'Marsh Light', 1, 'Hit a rival for 3. Shield cannot stop it.', {hit:3, pierce:true}]]),
  character('brass', 'heroes', 'Bramble-8', 'Brass Gardener', '#8edcb1', 'Attack and protect',
    'A cheerful garden automaton who grows protection while causing a little chaos.',
    'A steady fighter who rebuilds a little protection while attacking.', 'Shield never stops the storm, so hiding cannot win.',
    {rattle:8, jab:3, mend:3, idea:3, swipe:1}, [
      ['hammer', 'Hedge Hammer', 3, 'Hit a rival for 3. If you have no shield, gain 1.', {hit:3, shieldIfNone:1}],
      ['trellis', 'Iron Trellis', 1, 'Block the next hit on you completely.', {guard:true}],
      ['greenhouse', 'Greenhouse', 2, 'You and every teammate gain 2 shield.', {teamShield:2}]]),
  character('cloud', 'heroes', 'Nimbus Nell', 'Cloud Shepherd', '#91c9ff', 'Attack and recover',
    'A skyward wanderer who finds a soft landing in the middle of every scuffle.',
    'Attacks while repairing a little of the damage already taken.', 'Healing is wasted at full health and cannot bring anyone back.',
    {rattle:5, jab:6, ward:2, mend:1, idea:4}, [
      ['cushion', 'Cloud Cushion', 3, 'Hit a rival for 3 and heal 1.', {hit:3, heal:1}],
      ['lining', 'Silver Lining', 2, 'Heal yourself or a teammate 3.', {friendHeal:3}],
      ['rain', 'Gentle Rain', 1, 'You and every teammate heal 2. Go again.', {teamHeal:2, again:true}]]),
  character('spore', 'heroes', 'Mox Cap', 'Mushroom Courier', '#ef9ed6', 'Cards and combinations',
    'A speedy forest courier with one more surprise tucked inside every parcel.',
    'More cards in hand means a better second and third play.', 'Seven cards in hand and three plays a turn are the limit.',
    {rattle:7, jab:3, ward:5, mend:2, swipe:1}, [
      ['pounce', 'Parcel Pounce', 3, 'Hit a rival for 1, draw 2 cards, go again.', {hit:1, draw:2, again:true}],
      ['sender', 'Return to Sender', 2, 'Take the top card of your discard pile back. Go again.', {returnLast:true, again:true}],
      ['delivery', 'Special Delivery', 1, 'Draw 3 cards.', {draw:3}]]),
  character('wizard', 'heroes', 'Pip Thimble', 'Sock Wizard', '#c9a6ff', 'Tricks and theft',
    'A very small wizard whose spells mostly do what they were told.',
    'Borrows a rival’s shield and keeps the cards coming.', 'His hits are small, and the Brolly is weak against a rival with no shield.',
    {rattle:9, jab:2, ward:2, mend:2, idea:1, bash:2}, [
      ['wand', 'Wonky Wand', 3, 'Hit a rival for 2 and draw 1 card.', {hit:2, draw:1}],
      ['brolly', 'Borrowed Brolly', 2, 'Take all of a rival’s shield for yourself, then hit them for 1. Go again.', {stealShield:true, hit:1, again:true}],
      ['vanish', 'Vanishing Trick', 1, 'A rival loses 2 cards at random. Go again.', {discard:2, again:true}]]),
  character('kite', 'heroes', 'Captain Marigold', 'Kite Pilot', '#ffb37a', 'Quick combinations',
    'A daring pilot who never plays one card when three will do.',
    'Strings small hits together in one turn.', 'Three plays a turn is still the limit, and each hit is small.',
    {rattle:8, jab:3, ward:2, mend:3, idea:2}, [
      ['loop', 'Loop the Loop', 3, 'Hit a rival for 2. Go again.', {hit:2, again:true}],
      ['dive', 'Dive Bomb', 2, 'Hit a rival for 2, plus 1 for each card you already played this turn.', {hit:2, combo:true}],
      ['tailwind', 'Tailwind', 1, 'Draw 2 cards and gain 1 shield. Go again.', {draw:2, shield:1, again:true}]]),
  character('troll', 'monsters', 'Grumble Gus', 'Bridge Troll', '#b9c27a', 'Heavy hits',
    'A bridge troll who only wants his toll, a nap and for everyone to stop being so loud.',
    'Hits hard and knocks a card out of a rival’s hand.', 'Slow: almost nothing in his deck lets him go again.',
    {rattle:6, jab:3, ward:3, mend:3, idea:1, bash:2}, [
      ['toll', 'Toll, Please', 3, 'Hit a rival for 3. They lose 1 card at random.', {hit:3, discard:1}],
      ['stomp', 'Bridge Stomp', 2, 'Hit the nearest rival on each side of you for 2.', {hitSides:2}],
      ['sulk', 'Big Sulk', 1, 'Heal 4.', {heal:4}]]),
  character('slime', 'monsters', 'Fizzwick', 'Soda Slime', '#7fe0c3', 'Bounces back',
    'A fizzy little slime who bounces back from absolutely everything.',
    'Heals and shields at once, then sneaks a hit past a shield.', 'Not much damage, and healing is wasted at full health.',
    {rattle:7, jab:4, ward:2, idea:2, swipe:3}, [
      ['bubble', 'Bubble Up', 2, 'Heal 2 and gain 1 shield.', {heal:2, shield:1}],
      ['splat', 'Sticky Splat', 3, 'Hit a rival for 2. Shield cannot stop it. Go again.', {hit:2, pierce:true, again:true}],
      ['pop', 'Fizz Pop', 1, 'You and every teammate heal 2. Go again.', {teamHeal:2, again:true}]]),
  character('goblin', 'monsters', 'Snaggle', 'Sock Goblin', '#9ad36b', 'Pinches cards',
    'A goblin with a sack of odd socks and absolutely no idea how they got there.',
    'Empties a rival’s hand while filling her own.', 'Pinching cards does not hurt anyone by itself.',
    {rattle:8, jab:4, ward:1, mend:2, idea:3}, [
      ['pocket', 'Pickpocket', 3, 'A rival loses 1 card at random and you draw 1. Go again.', {discard:1, draw:1, again:true}],
      ['snatch', 'Snatch and Grab', 2, 'Take all of a rival’s shield for yourself, then hit them for 2.', {stealShield:true, hit:2}],
      ['drawer', 'Sock Drawer', 1, 'Draw 3 cards.', {draw:3}]]),
  character('moth', 'monsters', 'Madame Moth', 'Jumper Nibbler', '#d9b8a3', 'Nibble and heal',
    'A very grand moth who considers your best jumper a light lunch.',
    'Every nibble hurts a rival and patches her up.', 'Her hits are small, and the healing is wasted at full health.',
    {rattle:7, jab:1, ward:3, mend:3, idea:3, swipe:1}, [
      ['nibble', 'Nibble Nibble', 3, 'Hit a rival for 2 and heal 2.', {hit:2, heal:2}],
      ['lamp', 'Lamp Dance', 1, 'Block the next hit on you completely. Draw 1 card.', {guard:true, draw:1}],
      ['flutter', 'Flutter By', 2, 'Hit the nearest rival on each side of you for 2.', {hitSides:2}]]),
  character('golem', 'monsters', 'Boulder Bob', 'Pebble Golem', '#b7b3c9', 'Shield wall',
    'A golem made of friendly pebbles. Slow to anger, slower to move.',
    'Builds a big shield, shares it, then hits harder for each shield he holds.', 'Landslide is weak without a shield, and the storm ignores shield.',
    {rattle:9, jab:2, ward:2, mend:1, idea:2, bash:2}, [
      ['behind', 'Stand Behind Me', 2, 'Give 2 shield to yourself or a teammate. Go again.', {friendShield:2, again:true}],
      ['landslide', 'Landslide', 3, 'Hit a rival for 2, plus 1 for each shield you have.', {hit:2, hitPerShield:true}],
      ['skip', 'Skipping Stone', 1, 'Hit the nearest rival on each side of you for 1. Go again.', {hitSides:1, again:true}]]),
  character('ghost', 'monsters', 'Whoops', 'Bedsheet Ghost', '#e6ecf7', 'Spooks and dodges',
    'A ghost who is far more startled than startling.',
    'Breaks a shield, dodges a hit and makes rivals drop cards.', 'Easily hurt once the one dodge is used.',
    {rattle:6, jab:4, ward:2, mend:2, idea:2, swipe:2}, [
      ['boo', 'Boo!', 3, 'Hit a rival for 2. They lose 1 card at random.', {hit:2, discard:1}],
      ['walls', 'Walk Through Walls', 1, 'Block the next hit on you completely. Go again.', {guard:true, again:true}],
      ['chains', 'Rattle the Chains', 2, 'Break all of a rival’s shield, then hit them for 3.', {breakShield:true, hit:3}]]),
]);
/** Kept for older callers: the four original heroes are the first four characters. */
export const HEROES = CHARACTERS;

const characterFor = id => CHARACTERS.find(item => item.id === id);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
function iconText(card) {
  return [card.hit && `Hit a rival for ${card.hit}.`, card.shield && `Gain ${card.shield} shield.`, card.heal && `Heal ${card.heal}.`,
    card.draw && `Draw ${plural(card.draw, 'card')}.`, card.again && 'Go again.'].filter(Boolean).join(' ');
}
const CARDS = new Map();
for (const item of CHARACTERS) {
  for (const [key, copies] of Object.entries(item.mix)) for (let copy = 1; copy <= copies; copy++) {
    const id = `${item.id}-${key}-${copy}`;
    CARDS.set(id, Object.freeze({...SHARED[key], id, key, characterId:item.id, power:false, text:iconText(SHARED[key])}));
  }
  for (const {copies, ...own} of item.own) for (let copy = 1; copy <= copies; copy++) {
    const id = `${item.id}-${own.key}-${copy}`;
    CARDS.set(id, Object.freeze({...own, id, characterId:item.id, power:true}));
  }
}
const needsRival = card => Boolean(card.hit || card.stealShield || card.breakShield || card.discard);
const takesFriend = card => Boolean(card.friendHeal || card.friendShield);

/** Every character owns 24 cards: icon cards from the shared set plus three named cards of their own. */
export function createDeck(characterId) {
  if (!characterFor(characterId)) throw new TypeError('Choose one of Relic Riot’s characters.');
  return [...CARDS.values()].filter(card => card.characterId === characterId).map(card => card.id);
}
/** The public face of one card. */
export function cardView(id) {
  const card = CARDS.get(id);
  return {id:card.id, key:card.key, label:card.label, description:card.text, power:card.power,
    icons:{hit:card.hit ?? 0, sides:card.hitSides ?? 0, shield:(card.shield ?? 0) + (card.friendShield ?? 0) + (card.teamShield ?? 0),
      heal:(card.heal ?? 0) + (card.friendHeal ?? 0) + (card.teamHeal ?? 0), draw:card.draw ?? 0, again:card.again === true},
    attack:card.hit ?? card.hitSides ?? 0, shield:card.shield ?? 0, heal:card.heal ?? 0, draw:card.draw ?? 0,
    extraPlays:card.again ? 1 : 0, requiresTarget:needsRival(card), friendly:takesFriend(card)};
}
function publicCharacter(id) {
  const item = characterFor(id);
  return item ? {id:item.id, side:item.side, name:item.name, title:item.title, colour:item.colour, style:item.style, description:item.description,
    reason:item.reason, limit:item.limit, cards:item.own.map(card => ({label:card.label, description:card.text}))} : null;
}

function shuffle(items, randomInt) {
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive) function.');
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    if (!Number.isInteger(other) || other < 0 || other > index) throw new RangeError('randomInt returned an invalid index.');
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function drawCards(player, count, randomInt) {
  let drawn = 0;
  while (drawn < count && player.hand.length < HAND_LIMIT) {
    if (!player.deck.length) {
      if (!player.discard.length) break;
      player.deck = shuffle(player.discard, randomInt);
      player.discard = [];
    }
    player.hand.push(player.deck.shift());
    drawn++;
  }
  return drawn;
}

function addEvent(state, event) {
  const entry = {...event, id:`${state.gameId}:event:${++state.eventNumber}`, round:state.round, turnNumber:state.turnNumber};
  state.latestEvent = entry;
  state.log = [...state.log.slice(-(LOG_LIMIT - 1)), entry];
}

function beginTurn(state, randomInt) {
  const player = state.players[state.activeIndex];
  state.currentPlayerId = player.id;
  state.turnNumber++;
  state.turnId = `${state.gameId}:${state.turnNumber}`;
  state.cardsPlayed = 0;
  state.playsRemaining = 1;
  state.turnDamage = [];
  drawCards(player, 1, randomInt);
}

const teamsOf = state => state.mode === 'teams';
const living = state => state.players.filter(player => !player.eliminated);
const rivals = (state, player) => teamsOf(state) ? player.side !== null && state.players.filter(other => !other.eliminated && other.side !== player.side)
  : state.players.filter(other => !other.eliminated && other.id !== player.id);
const friends = (state, player) => teamsOf(state) ? state.players.filter(other => !other.eliminated && other.side === player.side) : [player];
/** The nearest living rival in each direction round the table (one rival if both directions meet). */
function sideRivals(state, player, reach = 1) {
  const start = state.players.indexOf(player), count = state.players.length, found = [];
  const foes = new Set(rivals(state, player));
  for (const step of [1, -1]) {
    let seen = 0;
    for (let distance = 1; distance < count && seen < reach; distance++) {
      const other = state.players[((start + step * distance) % count + count) % count];
      if (!foes.has(other)) continue;
      seen++;
      if (!found.includes(other)) found.push(other);
    }
  }
  return found;
}
/** Who the active player may attack: every living rival, or only the nearest ones at a big free-for-all. */
function targetsFor(state, player) {
  const reach = state.table.reach;
  return reach ? sideRivals(state, player, reach) : rivals(state, player);
}

/**
 * A game opens in its pick phase unless `pick:false` deals random characters at once.
 * `mode` is 'ffa' (last character standing) or 'teams' (Heroes v Monsters).
 */
export function createGame({gameId, players, mode = 'ffa', pick = true, trialTable} = {}, {randomInt} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh, non-secret game ID.');
  if (!MODES.includes(mode)) throw new TypeError('Choose free-for-all or Heroes v Monsters.');
  if (!Array.isArray(players) || players.length < PLAYER_LIMITS.min || players.length > PLAYER_LIMITS.max) throw new TypeError('Relic Riot supports 2–12 players.');
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive) function.');
  const seen = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || seen.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public IDs and names of 1–60 characters.');
    }
    seen.add(player.id);
    const lastCharacterId = characterFor(player.lastCharacterId) ? player.lastCharacterId : null;
    return {id:player.id, name:player.name.trim(), characterId:null, heroId:null, wantId:null, ready:false, lastCharacterId, side:null, health:HEALTH, maxHealth:HEALTH, shield:0, guard:false,
      hand:[], deck:[], discard:[], eliminated:false, eliminatedRound:null, rank:null, turnsTaken:0};
  });
  const state = {
    schemaVersion:2, rulesVersion:RULES_VERSION, gameId, mode, phase:'picking', revision:0,
    // `trialTable` lets the balance scripts try other table numbers. The room adapter never passes it.
    table:{...tableRules(mode, roster.length), ...trialTable},
    players:roster, activeIndex:0, currentPlayerId:null, turnNumber:0, turnId:`${gameId}:pick`, round:1,
    cardsPlayed:0, playsRemaining:0, turnDamage:[], lapTurns:0, lapLength:0, sideSeats:null,
    winnerIds:[], winningSide:null, finishReason:null,
    receipts:[], log:[], latestEvent:null, eventNumber:0,
  };
  if (!pick) deal(state, randomInt);
  return state;
}

const sideLimit = state => Math.ceil(state.players.length / 2);
const sideCount = (state, side) => state.players.filter(player => player.characterId && characterFor(player.characterId).side === side).length;

/**
 * Settles the pick phase. Nobody is rewarded for tapping first: the players are taken in a random order,
 * each gets the character they asked for if it is still free (and, in a team battle, their side has room),
 * and everyone else gets a free character at random. Returns the IDs of players who missed their wish.
 */
function settle(state, randomInt) {
  const order = shuffle(state.players, randomInt);
  const taken = id => state.players.some(player => player.characterId === id);
  const missed = [];
  for (const player of order) {
    const wanted = characterFor(player.wantId);
    if (!wanted) continue;
    if (!taken(wanted.id) && (!teamsOf(state) || sideCount(state, wanted.side) < sideLimit(state))) player.characterId = wanted.id;
    else missed.push(player.id);
  }
  for (const player of order) {
    if (player.characterId) continue;
    let free = CHARACTERS.filter(item => !taken(item.id));
    if (teamsOf(state)) {
      // A team battle fills the smaller side first, so the sides never differ by more than one.
      const [heroes, monsters] = SIDES.map(side => sideCount(state, side));
      const smaller = heroes === monsters ? SIDES[randomInt(2)] : heroes < monsters ? 'heroes' : 'monsters';
      free = free.filter(item => item.side === smaller);
    }
    player.characterId = free[randomInt(free.length)].id;
  }
  return missed;
}

function deal(state, randomInt) {
  const missed = settle(state, randomInt);
  for (const player of state.players) {
    player.heroId = player.characterId;
    player.side = characterFor(player.characterId).side;
    player.deck = shuffle(createDeck(player.characterId), randomInt);
  }
  let order = shuffle(state.players, randomInt);
  if (teamsOf(state)) {
    // Seats alternate between the sides. A coin toss decides who starts an even battle;
    // in an uneven one the smaller side starts, with extra health.
    const [heroes, monsters] = SIDES.map(side => order.filter(player => player.side === side));
    const first = heroes.length === monsters.length ? [heroes, monsters][randomInt(2)] : heroes.length < monsters.length ? heroes : monsters;
    const second = first === heroes ? monsters : heroes;
    order = second.flatMap((player, index) => first[index] ? [first[index], player] : [player]);
    if (first.length !== second.length) {
      const shields = secondShields(state.table.smallShield, first.length);
      first.forEach((player, index) => {
        player.maxHealth = player.health = HEALTH + state.table.smallHealth;
        player.shield = shields[index];
      });
    } else {
      const shields = secondShields(state.table.secondShield, second.length);
      second.forEach((player, index) => { player.shield = shields[index]; });
    }
  } else if (order.length === 2) order[1].shield = state.table.secondShield;
  state.players = order;
  if (teamsOf(state)) {
    // Start each side's rotation so that its first seat acts first.
    const firstOf = side => order.findIndex(player => player.side === side);
    state.sideSeats = {heroes:firstOf('heroes') - 1 + order.length, monsters:firstOf('monsters') - 1 + order.length};
  }
  // Lap one gives everybody a turn (in a team battle, each side as many turns as the larger side has characters).
  state.lapLength = lapSize(state);
  state.lapTurns = 0;
  for (const player of order) drawCards(player, 3, randomInt);
  if (order.length === 2) drawCards(order[1], state.table.secondCards, randomInt);
  state.phase = 'playing';
  state.activeIndex = 0;
  state.round = 1;
  beginTurn(state, randomInt);
  const unlucky = order.filter(player => missed.includes(player.id));
  const surprise = !unlucky.length ? '' : ` Not everyone could have their first choice, so the draw decided: a surprise for ${
    unlucky.length > 3 ? plural(unlucky.length, 'player') : unlucky.map(player => player.name).join(' and ')}.`;
  addEvent(state, {type:'started', playerId:state.currentPlayerId, missedIds:unlucky.map(player => player.id),
    message:`The cards are dealt.${surprise} ${order[0].name} begins.`});
}

function eliminate(state, candidates) {
  const knockedOut = candidates.filter(player => !player.eliminated && player.health <= 0);
  if (!knockedOut.length) return [];
  const rank = living(state).length - knockedOut.length + 1;
  for (const player of knockedOut) Object.assign(player, {health:0, shield:0, guard:false, eliminated:true, eliminatedRound:state.round, rank});
  return knockedOut.map(player => player.id);
}

function finish(state, winnerIds, reason, winningSide = null) {
  state.phase = 'finished';
  state.winnerIds = [...winnerIds];
  state.winningSide = winningSide;
  state.finishReason = reason;
  state.playsRemaining = 0;
  for (const player of state.players) {
    if (winnerIds.includes(player.id)) player.rank = 1;
    else if (teamsOf(state)) player.rank = 2;
  }
  const names = state.players.filter(player => winnerIds.includes(player.id)).map(player => player.name);
  addEvent(state, {type:'finished', winnerIds:[...winnerIds], winningSide, reason,
    message:winningSide ? `The ${winningSide === 'heroes' ? 'Heroes' : 'Monsters'} win Relic Riot!`
      : winnerIds.length === 1 ? `${names[0]} wins Relic Riot!`
        : teamsOf(state) ? 'Both sides fall to the storm together. It is a draw.' : `${names.join(' and ')} share the win after the final storm.`});
}

/** The turns in a lap: one for each character standing, or in a team battle two for each one on the larger side. */
function lapSize(state) {
  const alive = living(state);
  return teamsOf(state) ? 2 * Math.max(...SIDES.map(side => alive.filter(player => player.side === side).length)) : alive.length;
}

/** Ends the match when one character (or one side) is left. */
function finishIfDecided(state) {
  const alive = living(state);
  if (teamsOf(state)) {
    const sides = SIDES.filter(side => alive.some(player => player.side === side));
    if (sides.length !== 1) return false;
    finish(state, state.players.filter(player => player.side === sides[0]).map(player => player.id), 'last-side', sides[0]);
    return true;
  }
  if (alive.length !== 1) return false;
  finish(state, [alive[0].id], 'last-standing');
  return true;
}

/** The storm's damage at the end of a lap: nothing before stormStart, then stormStep, rising by stormStep every stormEvery laps. */
export const stormDamageAt = (table, round) => round < table.stormStart ? 0
  : (Math.floor((round - table.stormStart) / (table.stormEvery ?? 1)) + 1) * table.stormStep;
/** The next lap whose storm hits harder than this lap's (the first storm's lap, before the storm begins). */
export const stormRisesAt = (table, round) => round < table.stormStart ? table.stormStart
  : table.stormStart + (Math.floor((round - table.stormStart) / (table.stormEvery ?? 1)) + 1) * (table.stormEvery ?? 1);

function storm(state) {
  if (state.round < state.table.stormStart) return;
  const damage = stormDamageAt(state.table, state.round);
  const standing = living(state);
  const before = new Map(standing.map(player => [player.id, player.health]));
  const effects = standing.map(player => {
    const lost = Math.min(damage, player.health);
    player.health -= lost;
    return {playerId:player.id, damage:lost};
  });
  const eliminatedIds = eliminate(state, standing);
  addEvent(state, {type:'storm', damage, effects, eliminatedIds,
    message:`The lap ${state.round} storm hits every character still standing for ${damage}. Shield cannot stop it.`});
  if (living(state).length) return void finishIfDecided(state);
  // Everyone left fell together: whoever went into the storm with the most health wins. Equal health shares it.
  if (teamsOf(state)) {
    const [heroes, monsters] = SIDES.map(side => standing.filter(player => player.side === side).reduce((sum, player) => sum + before.get(player.id), 0));
    if (heroes === monsters) return finish(state, state.players.map(player => player.id), 'storm-draw');
    const side = heroes > monsters ? 'heroes' : 'monsters';
    return finish(state, state.players.filter(player => player.side === side).map(player => player.id), 'storm-last', side);
  }
  const most = Math.max(...before.values());
  const winners = standing.filter(player => before.get(player.id) === most);
  for (const player of standing) player.rank = winners.length + 1;
  finish(state, winners.map(player => player.id), winners.length > 1 ? 'storm-draw' : 'storm-last');
}

function endTurn(state, randomInt) {
  const count = state.players.length;
  const actor = state.players[state.activeIndex];
  actor.turnsTaken++;
  if (finishIfDecided(state)) return;
  if (teamsOf(state)) state.sideSeats = {...state.sideSeats, [actor.side]:state.activeIndex};
  // Laps are counted in turns. When a lap ends the storm may strike, then the next lap is measured afresh.
  if (++state.lapTurns >= state.lapLength) {
    state.lapTurns = 0;
    state.round++;
    storm(state);
    if (state.phase === 'finished') return;
    state.lapLength = lapSize(state) + state.table.creep;
  }
  if (teamsOf(state)) {
    // The sides take turns alternately. Each side works round its own characters still standing, so a side
    // with fewer characters left has each of them act more often.
    const other = actor.side === 'heroes' ? 'monsters' : 'heroes';
    for (let step = 1; step <= count; step++) {
      const index = (state.sideSeats[other] + step) % count;
      if (state.players[index].side !== other || state.players[index].eliminated) continue;
      state.activeIndex = index;
      return beginTurn(state, randomInt);
    }
    throw new Error('No active character remained.');
  }
  for (let steps = 0; steps < count; steps++) {
    state.activeIndex = (state.activeIndex + 1) % count;
    if (!state.players[state.activeIndex].eliminated) return beginTurn(state, randomInt);
  }
  throw new Error('No active character remained.');
}

/** One hit on one character: guard, then shield, then the first-lap limits, then health. */
function strike(state, target, amount, pierce) {
  if (target.guard) {
    target.guard = false;
    return {playerId:target.id, hit:amount, damage:0, blocked:0, guarded:true, openingPrevented:0};
  }
  const blocked = pierce ? 0 : Math.min(target.shield, amount);
  target.shield -= blocked;
  const record = state.turnDamage.find(item => item.playerId === target.id);
  const allowance = state.round === 1
    ? Math.max(0, Math.min(OPENING_TURN_LIMIT - (record?.damage ?? 0), target.health - state.table.openingFloor)) : HEALTH;
  const through = Math.min(amount - blocked, allowance);
  const damage = Math.min(target.health, through);
  target.health -= damage;
  if (record) record.damage += damage;
  else state.turnDamage.push({playerId:target.id, damage});
  return {playerId:target.id, hit:amount, damage, blocked, guarded:false, openingPrevented:amount - blocked - through};
}

function narrate(state, player, card, effects, eliminatedIds) {
  const name = id => state.players.find(item => item.id === id).name;
  const parts = [`${player.name} plays ${card.label}.`];
  for (const effect of effects) {
    const who = effect.playerId === player.id ? player.name : name(effect.playerId);
    if (effect.hit !== undefined) {
      parts.push(effect.guarded ? `${who}’s guard blocks it completely.`
        : effect.damage === 0 && effect.blocked > 0 ? `${who}’s shield blocks all ${effect.blocked}.`
          : effect.damage === 0 ? `${who} is protected in the first lap.`
            : `${who} loses ${effect.damage} health${effect.blocked ? ` (shield blocked ${effect.blocked})` : ''}${effect.openingPrevented ? ' (first-lap limit)' : ''}.`);
    }
    if (effect.shieldLost) parts.push(`${who} loses ${effect.shieldLost} shield.`);
    if (effect.discarded) parts.push(`${who} loses ${plural(effect.discarded, 'card')}.`);
    const gains = [effect.shieldGained && `gains ${effect.shieldGained} shield`, effect.healed && `heals ${effect.healed}`,
      effect.guardGained && 'will block the next hit', effect.returned && 'takes a card back', effect.drawn && `draws ${plural(effect.drawn, 'card')}`].filter(Boolean);
    if (gains.length) parts.push(`${who} ${gains.join(', ')}.`);
  }
  for (const id of eliminatedIds) parts.push(`${name(id)} is knocked out!`);
  return parts.join(' ');
}

function resolve(state, player, card, command, randomInt) {
  const effects = [];
  const mine = () => {
    let entry = effects.find(effect => effect.playerId === player.id && effect.hit === undefined);
    if (!entry) effects.push(entry = {playerId:player.id});
    return entry;
  };
  const gain = (who, field, amount, limit, label) => {
    const added = Math.max(0, Math.min(amount, limit - who[field]));
    who[field] += added;
    if (!added) return;
    let entry = who === player ? mine() : effects.find(effect => effect.playerId === who.id && effect.hit === undefined);
    if (!entry) effects.push(entry = {playerId:who.id});
    entry[label] = (entry[label] ?? 0) + added;
  };
  const struck = [];
  if (needsRival(card)) {
    const target = state.players.find(item => item.id === command.targetId);
    if (card.breakShield && target.shield) { effects.push({playerId:target.id, shieldLost:target.shield}); target.shield = 0; }
    if (card.stealShield && target.shield) {
      effects.push({playerId:target.id, shieldLost:target.shield});
      const taken = target.shield;
      target.shield = 0;
      gain(player, 'shield', taken, SHIELD_LIMIT, 'shieldGained');
    }
    if (card.hit) {
      const amount = card.hit + (card.combo ? state.cardsPlayed - 1 : 0) + (card.hitPerShield ? player.shield : 0);
      effects.push(strike(state, target, amount, card.pierce));
      struck.push(target);
    }
    if (card.discard && target.hand.length) {
      let lost = 0;
      for (; lost < card.discard && target.hand.length; lost++) target.discard.push(target.hand.splice(randomInt(target.hand.length), 1)[0]);
      effects.push({playerId:target.id, discarded:lost});
    }
  }
  if (card.hitSides) for (const target of sideRivals(state, player)) { effects.push(strike(state, target, card.hitSides, false)); struck.push(target); }
  const eliminatedIds = eliminate(state, struck);
  if (card.shield) gain(player, 'shield', card.shield, SHIELD_LIMIT, 'shieldGained');
  if (card.shieldIfNone && player.shield === 0) gain(player, 'shield', card.shieldIfNone, SHIELD_LIMIT, 'shieldGained');
  if (card.heal) gain(player, 'health', card.heal, player.maxHealth, 'healed');
  if (takesFriend(card)) {
    const friend = state.players.find(item => item.id === (command.targetId ?? player.id));
    if (card.friendHeal) gain(friend, 'health', card.friendHeal, friend.maxHealth, 'healed');
    if (card.friendShield) gain(friend, 'shield', card.friendShield, SHIELD_LIMIT, 'shieldGained');
  }
  for (const friend of card.teamHeal || card.teamShield ? friends(state, player) : []) {
    if (card.teamHeal) gain(friend, 'health', card.teamHeal, friend.maxHealth, 'healed');
    if (card.teamShield) gain(friend, 'shield', card.teamShield, SHIELD_LIMIT, 'shieldGained');
  }
  if (card.guard && !player.guard) { player.guard = true; mine().guardGained = true; }
  if (card.returnLast && player.discard.length && player.hand.length < HAND_LIMIT) { player.hand.push(player.discard.pop()); mine().returned = 1; }
  // The card being resolved is not in the discard pile yet, so it cannot draw itself.
  const drawn = drawCards(player, card.draw ?? 0, randomInt);
  if (drawn) mine().drawn = drawn;
  player.discard.push(card.id);
  return {effects, eliminatedIds};
}

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

const fingerprint = command => JSON.stringify([command.gameId, command.turnId, command.revision,
  command.type, command.cardId ?? null, command.targetId ?? null, command.characterId ?? null]);
const cloneState = state => ({...state, table:{...state.table}, players:state.players.map(player => ({...player, hand:[...player.hand], deck:[...player.deck], discard:[...player.discard]})),
  turnDamage:state.turnDamage.map(item => ({...item})), winnerIds:[...state.winnerIds], receipts:[...state.receipts]});

/** Mutations are immutable and authenticated by the adapter, never a body-supplied actor. */
export function act(state, trustedActor, command, {randomInt, allowDisconnectedPass = false} = {}) {
  const actorKey = trustedActor?.role === 'host' ? 'host'
    : trustedActor?.role === 'player' && state.players.some(player => player.id === trustedActor.playerId)
      ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this game before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) {
    return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  }
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const signature = fingerprint(command);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  if (previous) return previous.signature === signature
    ? {ok:true, state, duplicate:true, event:structuredClone(previous.event)}
    : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  const picking = ['pick', 'deal'].includes(command.type);
  // Two phones may choose at the same moment, so a pick is checked against the game and phase, not the revision.
  if (command.gameId !== state.gameId || command.turnId !== state.turnId || command.type !== 'pick' && command.revision !== state.revision) {
    return reject(state, 'STALE_ACTION', 'This game or turn has moved on. Refresh your controller.');
  }
  if (state.phase === 'finished') return reject(state, 'GAME_FINISHED', 'This Relic Riot game has finished.');
  if (!['play', 'end', 'pass', 'pick', 'deal'].includes(command.type) || picking !== (state.phase === 'picking')) {
    return reject(state, 'INVALID_ACTION', state.phase === 'picking' ? 'Choose your character first.' : 'Choose a card or finish your turn.');
  }
  const next = cloneState(state);
  const done = () => {
    next.revision++;
    next.receipts.push({key:receiptKey, signature, event:next.latestEvent});
    if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
    return {ok:true, state:next, duplicate:false, event:structuredClone(next.latestEvent)};
  };
  if (picking) {
    try {
      if (command.type === 'deal') {
        if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host or captain can deal the characters.');
        deal(next, randomInt);
        return done();
      }
      if (trustedActor.role !== 'player') return reject(state, 'FORBIDDEN', 'Choose a character on your own phone.');
      const chooser = next.players.find(player => player.id === trustedActor.playerId);
      // `characterId:null` is "Surprise me". Several players may ask for the same character; the deal settles it.
      const item = command.characterId == null ? null : characterFor(command.characterId);
      if (command.characterId != null && !item) return reject(state, 'INVALID_CHARACTER', 'Choose one of the characters on your phone.');
      chooser.wantId = item?.id ?? null;
      chooser.ready = true;
      addEvent(next, {type:'picked', playerId:chooser.id, characterId:chooser.wantId,
        message:item ? `${chooser.name} would like ${item.name}.` : `${chooser.name} asks for a surprise.`});
      // The cards are dealt as soon as everyone has chosen.
      if (next.players.every(player => player.ready)) deal(next, randomInt);
      return done();
    } catch {
      return reject(state, 'DECK_UNAVAILABLE', 'The cards could not be dealt. Try again when the host is ready.');
    }
  }
  if (command.type === 'pass') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can pass a disconnected turn.');
    if (!allowDisconnectedPass) return reject(state, 'PLAYER_CONNECTED', 'Wait for the active phone to reconnect before passing.');
  } else if (trustedActor.role !== 'player' || trustedActor.playerId !== state.currentPlayerId) {
    return reject(state, 'NOT_YOUR_TURN', 'Wait for your turn.');
  }
  const current = next.players[next.activeIndex];
  if (command.type === 'end' && state.cardsPlayed < 1) return reject(state, 'PLAY_REQUIRED', 'Play one card before finishing your turn.');
  let card;
  if (command.type === 'play') {
    card = current.hand.includes(command.cardId) ? CARDS.get(command.cardId) : undefined;
    if (!card) return reject(state, 'CARD_UNAVAILABLE', 'Choose a card from your own hand.');
    if (state.cardsPlayed >= PLAY_LIMIT || state.playsRemaining < 1) return reject(state, 'PLAY_LIMIT', 'Your three-card limit has been reached.');
    if (needsRival(card)) {
      if (!targetsFor(next, current).some(target => target.id === command.targetId)) return reject(state, 'INVALID_TARGET', 'Choose a rival you can reach who is still playing.');
    } else if (takesFriend(card)) {
      if (command.targetId != null && !friends(next, current).some(friend => friend.id === command.targetId)) return reject(state, 'INVALID_TARGET', 'Choose yourself or a teammate who is still playing.');
    } else if (command.targetId != null) return reject(state, 'INVALID_TARGET', 'This card does not need a target.');
  }
  try {
    if (command.type === 'pass' || command.type === 'end') {
      addEvent(next, {type:command.type === 'pass' ? 'passed' : 'ended', playerId:current.id,
        reason:command.type === 'pass' ? 'disconnected' : 'chain-ended',
        message:command.type === 'pass' ? `${current.name}’s disconnected turn was passed by the TV host.` : `${current.name} ends their turn.`});
      endTurn(next, randomInt);
    } else {
      current.hand.splice(current.hand.indexOf(card.id), 1);
      next.cardsPlayed++;
      next.playsRemaining = Math.min(PLAY_LIMIT - next.cardsPlayed, next.playsRemaining - 1 + (card.again ? 1 : 0));
      const {effects, eliminatedIds} = resolve(next, current, card, command, randomInt);
      addEvent(next, {type:'played', playerId:current.id, card:cardView(card.id), targetId:command.targetId ?? null,
        effects, eliminatedIds, message:narrate(next, current, card, effects, eliminatedIds)});
      if (!finishIfDecided(next) && (next.playsRemaining < 1 || next.cardsPlayed >= PLAY_LIMIT || !current.hand.length)) endTurn(next, randomInt);
    }
  } catch {
    return reject(state, 'DECK_UNAVAILABLE', 'The next draw could not be prepared. Try again when the host is ready.');
  }
  return done();
}

/** For simulations and tests: the active character's cards with who each may be aimed at. Never sent to a browser. */
export function movesFor(state) {
  if (state.phase !== 'playing') return {hand:[], targetIds:[], sideIds:[], friendIds:[]};
  const player = state.players[state.activeIndex];
  return {hand:player.hand.map(id => CARDS.get(id)), targetIds:targetsFor(state, player).map(item => item.id),
    sideIds:sideRivals(state, player).map(item => item.id), friendIds:friends(state, player).map(item => item.id)};
}

/** A detached whitelist projection; no opponent hand, draw order, or action receipt is exposed. */
export function publicView(state, viewerId = null) {
  const owner = state.players.find(player => player.id === viewerId);
  const picking = state.phase === 'picking';
  const active = state.phase === 'playing' && owner?.id === state.currentPlayerId && !owner.eliminated;
  const players = state.players.map(player => ({
    id:player.id, name:player.name, heroId:player.characterId, hero:publicCharacter(player.characterId),
    side:player.characterId ? characterFor(player.characterId).side : null,
    ...(picking ? {ready:player.ready, wantId:player.wantId} : {}),
    health:player.health, maxHealth:player.maxHealth, shield:player.shield, guard:player.guard, handCount:player.hand.length,
    deckCount:player.deck.length, discardCount:player.discard.length,
    eliminated:player.eliminated, eliminatedRound:player.eliminatedRound, rank:player.rank,
  }));
  const reachable = active ? targetsFor(state, owner).map(player => player.id) : [];
  const stormStart = state.table.stormStart;
  return {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion,
    gameId:state.gameId, turnId:state.turnId, revision:state.revision, turnNumber:state.turnNumber,
    battle:state.mode, phase:state.phase, currentPlayerId:state.currentPlayerId, round:state.round,
    players, hand:owner && !picking ? owner.hand.map(cardView) : [],
    legalCardIds:active ? [...owner.hand] : [],
    targetIds:reachable,
    friendIds:active ? friends(state, owner).map(player => player.id) : [],
    canEnd:Boolean(active && state.cardsPlayed > 0),
    firstTurn:Boolean(active && owner.turnsTaken === 0),
    cardsPlayed:state.cardsPlayed, playsRemaining:state.playsRemaining,
    maxPlays:PLAY_LIMIT, maxHealth:HEALTH, maxShield:SHIELD_LIMIT, handLimit:HAND_LIMIT,
    openingProtection:state.phase === 'playing' && state.round === 1,
    openingDamageLimit:OPENING_TURN_LIMIT, openingFloor:state.table.openingFloor, reach:state.table.reach,
    stormStartsRound:stormStart, stormStep:state.table.stormStep, stormEvery:state.table.stormEvery ?? 1,
    stormRisesRound:picking ? stormStart : stormRisesAt(state.table, state.round),
    lapTurnsLeft:state.phase === 'playing' ? state.lapLength - state.lapTurns : 0,
    stormDamage:picking ? 0 : stormDamageAt(state.table, state.round),
    nextStormDamage:picking ? 0 : stormDamageAt(state.table, state.round + 1),
    characters:picking ? CHARACTERS.map(item => ({...publicCharacter(item.id),
      wantedBy:state.players.filter(player => player.wantId === item.id).map(player => player.id)})) : [],
    pickedId:picking ? owner?.wantId ?? null : null,
    pickReady:picking ? Boolean(owner?.ready) : false,
    lastCharacterId:picking ? owner?.lastCharacterId ?? null : null,
    winnerIds:[...state.winnerIds], winningSide:state.winningSide, finishReason:state.finishReason,
    results:state.phase === 'finished' ? players.map(player => ({id:player.id, name:player.name,
      rank:player.rank, health:player.health, shield:player.shield, eliminated:player.eliminated,
      heroId:player.heroId, side:player.side, handCount:player.handCount})).sort((a, b) => a.rank - b.rank) : [],
    latestEvent:structuredClone(state.latestEvent), log:structuredClone(state.log),
  };
}
