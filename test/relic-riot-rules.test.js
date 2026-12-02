// Relic Riot rule-by-rule audit (2 December 2026). Each test names the rule in
// docs/RELIC_RIOT_RULES_2026-11-30.md that it holds the engine to. The older
// test/relic-riot-game.test.js stays as it is; this file covers the rules it
// did not reach and checks every move of many seeded games against a small,
// separately written reading of the rules.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createDeck, createGame, publicView, HEROES, CARD_TYPES} from '../relic-riot-game.js';

const ordered = max => max - 1;
let sequence = 0;
const roster = count => Array.from({length:count}, (_, index) => ({id:`p${index + 1}`, name:`Player ${index + 1}`}));
const fixture = (count = 2) => createGame({gameId:'relic-rules', players:roster(count)}, {randomInt:ordered});
const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId,
  revision:state.revision, actionId:`rule-${++sequence}`, type, ...extra});
function attempt(state, type, extra = {}, options = {}) {
  return act(state, options.actor ?? {role:'player', playerId:state.currentPlayerId},
    command(state, type, extra), {randomInt:options.randomInt ?? ordered,
      allowDisconnectedPass:options.allowDisconnectedPass ?? false});
}
function move(state, type, extra = {}, options = {}) {
  const result = attempt(state, type, extra, options);
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function hand(player, types) {
  const deck = createDeck(player.heroId);
  player.hand = types.map(type => {
    const index = deck.findIndex(card => card.type === type);
    assert.notEqual(index, -1, `Fixture has enough ${type} cards`);
    return deck.splice(index, 1)[0];
  });
  player.deck = deck;
  player.discard = [];
}
function play(state, type, targetId) {
  const player = state.players[state.activeIndex];
  const card = player.hand.find(item => item.type === type);
  assert.ok(card, `Fixture has a ${type} card`);
  return move(state, 'play', {cardId:card.id, ...(targetId ? {targetId} : {})});
}
function seat(state, index, round = 2) {
  state.activeIndex = index;
  state.currentPlayerId = state.players[index].id;
  state.round = round;
  return state;
}
function random(seed) {
  let value = seed >>> 0 || 1;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
}
const byHero = (state, heroId) => state.players.findIndex(player => player.heroId === heroId);

test('rule: every hero owns the 24-card deck in the rules table, 7/3/3/3/4/4', () => {
  const expected = {rattle:7, ward:3, mend:3, idea:3, jab:4, signature:4};
  for (const hero of HEROES) {
    const deck = createDeck(hero.id);
    const counts = Object.fromEntries(Object.keys(expected).map(type => [type, deck.filter(card => card.type === type).length]));
    assert.deepEqual(counts, expected);
    assert.equal(deck.length, 24);
    assert.ok(deck.every(card => card.heroId === hero.id));
  }
  assert.deepEqual(Object.fromEntries(Object.entries(CARD_TYPES).map(([type, card]) => [type, card.count])), expected);
});

test('rule: each card and hero trick has exactly the effect the rules table gives it', () => {
  const state = fixture(4);
  const effects = heroIndex => {
    hand(state.players[heroIndex], ['rattle', 'ward', 'mend', 'idea', 'jab', 'signature']);
    const view = publicView(state, state.players[heroIndex].id);
    return Object.fromEntries(view.hand.map(card => [card.type,
      {label:card.label, attack:card.attack, shield:card.shield, heal:card.heal, draw:card.draw,
        chain:card.extraPlays, target:card.requiresTarget, ifEmpty:card.shieldIfEmpty}]));
  };
  const common = {
    rattle:{label:'Relic Rattle', attack:3, shield:0, heal:0, draw:0, chain:0, target:true, ifEmpty:false},
    ward:{label:'Pocket Ward', attack:0, shield:2, heal:0, draw:0, chain:0, target:false, ifEmpty:false},
    mend:{label:'Campfire Snack', attack:0, shield:0, heal:2, draw:0, chain:0, target:false, ifEmpty:false},
    idea:{label:'Bright Idea', attack:0, shield:0, heal:0, draw:1, chain:1, target:false, ifEmpty:false},
    jab:{label:'Quick Jab', attack:1, shield:0, heal:0, draw:0, chain:1, target:true, ifEmpty:false},
  };
  const tricks = {
    lantern:{label:'Lantern Lunge', attack:4, shield:0, heal:0, draw:0, chain:0, target:true, ifEmpty:false},
    brass:{label:'Hedge Hammer', attack:3, shield:1, heal:0, draw:0, chain:0, target:true, ifEmpty:true},
    cloud:{label:'Cloud Cushion', attack:3, shield:0, heal:1, draw:0, chain:0, target:true, ifEmpty:false},
    spore:{label:'Parcel Pounce', attack:1, shield:0, heal:0, draw:2, chain:1, target:true, ifEmpty:false},
  };
  for (const hero of HEROES) {
    assert.deepEqual(effects(byHero(state, hero.id)), {...common, signature:tricks[hero.id]}, hero.name);
  }
  assert.deepEqual(HEROES.map(hero => [hero.name, hero.title]), [['Luma Reed', 'Lantern Scout'],
    ['Bramble-8', 'Brass Gardener'], ['Nimbus Nell', 'Cloud Shepherd'], ['Mox Cap', 'Mushroom Courier']]);
});

test('rule: everyone starts on 12 health with three cards; only the starting player has drawn a fourth', () => {
  for (const count of [2, 3, 4]) for (let seed = 1; seed <= 12; seed++) {
    const state = createGame({gameId:'opening', players:roster(count)}, {randomInt:random(seed * 13 + count)});
    assert.deepEqual(state.players.map(player => player.hand.length), [4, ...Array(count - 1).fill(3)]);
    assert.deepEqual(state.players.map(player => player.deck.length), [20, ...Array(count - 1).fill(21)]);
    assert.ok(state.players.every(player => player.health === 12 && player.discard.length === 0));
    assert.equal(state.currentPlayerId, state.players[0].id);
    assert.equal(new Set(state.players.map(player => player.heroId)).size, count);
    assert.deepEqual(state.players.map(player => player.shield), count === 2 ? [0, 1] : Array(count).fill(0));
    assert.deepEqual([state.round, state.turnNumber, state.cardsPlayed, state.playsRemaining], [1, 1, 0, 1]);
  }
});

test('rule: seats, heroes and each deck are shuffled separately, so join order decides nothing', () => {
  const firstSeat = new Map(), heroOfP1 = new Map(), decks = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const state = createGame({gameId:'shuffle', players:roster(4)}, {randomInt:random(seed * 7919)});
    firstSeat.set(state.players[0].id, (firstSeat.get(state.players[0].id) ?? 0) + 1);
    const hero = state.players.find(player => player.id === 'p1').heroId;
    heroOfP1.set(hero, (heroOfP1.get(hero) ?? 0) + 1);
    decks.add(state.players[0].deck.map(card => card.id).join());
  }
  for (const counts of [firstSeat, heroOfP1]) {
    assert.equal(counts.size, 4);
    for (const value of counts.values()) assert.ok(value > 60 && value < 140, `roughly even, saw ${value} of 400`);
  }
  assert.ok(decks.size > 390, 'deck order is not fixed');
});

test('rule: the turn draw is skipped when the hand already holds seven cards', () => {
  let state = fixture(3);
  hand(state.players[1], ['rattle', 'rattle', 'rattle', 'ward', 'mend', 'idea', 'jab']);
  const deckBefore = state.players[1].deck.map(card => card.id);
  state = play(state, 'rattle', 'p3');
  assert.equal(state.currentPlayerId, 'p2');
  assert.equal(state.players[1].hand.length, 7);
  assert.deepEqual(state.players[1].deck.map(card => card.id), deckBefore);
  assert.equal(publicView(state, 'p2').legalCardIds.length, 7);
});

test('rule: an empty draw pile is refilled from that hero’s own discards at the turn draw; the hand stays put', () => {
  let state = fixture(2);
  const next = state.players[1], deck = createDeck(next.heroId);
  next.hand = deck.slice(0, 3);
  next.deck = [];
  next.discard = deck.slice(3);
  const held = next.hand.map(card => card.id);
  state = play(state, 'rattle', 'p2');
  const after = state.players[1];
  assert.deepEqual(after.hand.slice(0, 3).map(card => card.id), held);
  assert.equal(after.hand.length, 4);
  assert.equal(after.discard.length, 0);
  assert.equal(after.deck.length, 20);
  assert.deepEqual([...after.hand, ...after.deck].map(card => card.id).sort(), deck.map(card => card.id).sort());
  assert.equal(state.players[0].deck.length + state.players[0].hand.length + state.players[0].discard.length, 24);
});

test('rule: shield stays until an attack uses it; it does not expire with turns or laps', () => {
  let state = fixture(3);
  state.round = 2;
  state.players[0].shield = 3;
  for (let turn = 0; turn < 9; turn++) {
    hand(state.players[state.activeIndex], ['mend']);
    state = play(state, 'mend');
  }
  assert.equal(state.round, 5);
  assert.equal(state.players[0].shield, 3);
  seat(state, 1, 5);
  hand(state.players[1], ['jab', 'rattle']);
  state = play(state, 'jab', 'p1');
  assert.deepEqual([state.players[0].shield, state.players[0].health], [2, 12]);
  state = play(state, 'rattle', 'p1');
  assert.deepEqual([state.players[0].shield, state.players[0].health], [0, 11]);
});

test('rule: the opening-lap limit is counted separately for each target of one Chain', () => {
  let state = fixture(3);
  hand(state.players[0], ['jab', 'jab', 'signature']);
  state = play(state, 'jab', 'p2');
  state = play(state, 'jab', 'p3');
  assert.deepEqual(state.players.map(player => player.health), [12, 11, 11]);
  state = play(state, 'signature', 'p2'); // Lantern Lunge 4: only one more health is allowed this turn.
  assert.deepEqual(state.players.map(player => player.health), [12, 10, 11]);
  assert.equal(state.log.at(-1).effects[0].openingPrevented, 3);
  assert.equal(state.currentPlayerId, 'p2');
  // A new attacker gets a fresh allowance against the same target.
  hand(state.players[1], ['rattle']);
  state = play(state, 'rattle', 'p3');
  assert.equal(state.players[2].health, 9);
  // The last seat of the lap is still protected from the seat before it.
  hand(state.players[2], ['signature']);
  state = play(state, 'signature', 'p1');
  assert.deepEqual([state.players[0].health, state.round], [10, 2]);
});

test('rule: in the opening lap shield still blocks first, then at most two health is lost', () => {
  let state = fixture(2);
  assert.equal(state.players[1].shield, 1);
  hand(state.players[0], ['signature']);
  state = play(state, 'signature', 'p2'); // 4 damage: 1 blocked, 3 left, capped at 2.
  assert.deepEqual([state.players[1].shield, state.players[1].health], [0, 10]);
  assert.deepEqual(state.log.at(-1).effects[0], {playerId:'p2', damage:2, blocked:1, openingPrevented:1});
  let big = fixture(3);
  big.players[1].shield = 5;
  hand(big.players[0], ['rattle']);
  big = play(big, 'rattle', 'p2');
  assert.deepEqual([big.players[1].shield, big.players[1].health], [2, 12]);
});

test('rule: no attack can knock anyone out before their first turn, however the first lap is played', () => {
  for (const count of [2, 3, 4]) {
    let state = fixture(count);
    for (let index = 0; index < count - 1; index++) {
      hand(state.players[index], ['jab', 'jab', 'signature', 'rattle']);
      const last = `p${count}`;
      state = play(state, 'jab', last);
      state = play(state, 'jab', last);
      state = play(state, 'signature', last);
    }
    const victim = state.players[count - 1];
    assert.equal(state.currentPlayerId, victim.id);
    assert.equal(victim.eliminated, false);
    // The duel's starting shield blocks the first jab; the limit still allows two health after it.
    assert.equal(victim.health, 12 - 2 * (count - 1));
    assert.equal(victim.shield, 0);
    assert.equal(state.round, 1);
  }
});

test('rule: a Chain card lets you play again, an ordinary card ends the turn, and three is the most', () => {
  let state = fixture(2);
  state.round = 2;
  hand(state.players[0], ['jab', 'ward', 'rattle']);
  state = play(state, 'jab', 'p2');
  assert.deepEqual([state.currentPlayerId, state.cardsPlayed, state.playsRemaining], ['p1', 1, 1]);
  state = play(state, 'ward');
  assert.equal(state.currentPlayerId, 'p2', 'an ordinary card finishes the turn even inside a Chain');
  assert.equal(state.players[0].hand.length, 1);
  hand(state.players[1], ['jab', 'idea', 'jab', 'rattle', 'rattle']);
  const turnId = state.turnId, revisionAtThird = state.revision + 2;
  state = play(state, 'jab', 'p1');
  state = play(state, 'idea');
  assert.deepEqual([state.cardsPlayed, state.playsRemaining], [2, 1]);
  const third = state;
  state = play(state, 'jab', 'p1'); // The third card has Chain, but the turn is over.
  assert.equal(state.currentPlayerId, 'p1');
  const fourth = state.players[1].hand.find(card => card.type === 'rattle');
  const before = structuredClone(state);
  assert.equal(attempt(state, 'play', {cardId:fourth.id, targetId:'p1'}, {actor:{role:'player', playerId:'p2'}}).error.code, 'NOT_YOUR_TURN');
  const stale = act(state, {role:'player', playerId:'p2'}, {gameId:state.gameId, turnId, revision:revisionAtThird + 1,
    actionId:'fourth-card', type:'play', cardId:fourth.id, targetId:'p1'}, {randomInt:ordered});
  assert.equal(stale.error.code, 'STALE_ACTION');
  assert.deepEqual(state, before);
  assert.equal(third.revision, revisionAtThird);
});

test('rule: a Chain that empties the hand simply ends the turn instead of waiting for a card that is not there', () => {
  let state = fixture(2);
  state.round = 2;
  hand(state.players[0], ['jab']);
  state = play(state, 'jab', 'p2');
  assert.equal(state.currentPlayerId, 'p2');
  assert.equal(state.players[0].hand.length, 0);
  assert.equal(state.players[0].turnsTaken, 1);
});

test('rule: a knock-out does not cancel the attacker’s own shield, healing or draw', () => {
  // Nimbus Nell still recovers 1.
  let state = seat(fixture(3), byHero(fixture(3), 'cloud'));
  let me = state.players[state.activeIndex];
  me.health = 9;
  hand(me, ['signature']);
  state.players[0].health = 2;
  state = play(state, 'signature', 'p1');
  assert.equal(state.players[0].eliminated, true);
  assert.equal(state.players.find(player => player.heroId === 'cloud').health, 10);
  // Bramble-8 still gains its 1 shield, even when that blow wins the match.
  state = seat(fixture(2), 1);
  state.players[1].shield = 0;
  hand(state.players[1], ['signature']);
  state.players[0].health = 3;
  state = play(state, 'signature', 'p1');
  assert.equal(state.phase, 'finished');
  assert.equal(state.players[1].shield, 1);
  // Mox Cap still draws 2 and, while the match continues, keeps the Chain.
  state = seat(fixture(4), 3);
  hand(state.players[3], ['signature', 'rattle']);
  state.players[0].health = 1;
  state = play(state, 'signature', 'p1');
  assert.equal(state.players[0].eliminated, true);
  assert.equal(state.phase, 'playing');
  assert.deepEqual([state.currentPlayerId, state.players[3].hand.length, state.playsRemaining], ['p4', 3, 1]);
  assert.deepEqual(state.log.at(-1).eliminatedIds, ['p1']);
});

test('rule: a hero knocked out mid-Chain is out at once and cannot be chosen by the next card', () => {
  let state = seat(fixture(3), 0);
  hand(state.players[0], ['jab', 'jab', 'rattle']);
  state.players[1].health = 1;
  state.players[1].shield = 0;
  state = play(state, 'jab', 'p2');
  assert.deepEqual([state.players[1].eliminated, state.players[1].health, state.players[1].rank], [true, 0, 3]);
  assert.equal(state.currentPlayerId, 'p1');
  assert.deepEqual(publicView(state, 'p1').targetIds, ['p3']);
  const card = state.players[0].hand[0];
  assert.equal(attempt(state, 'play', {cardId:card.id, targetId:'p2'}).error.code, 'INVALID_TARGET');
  state = play(state, 'jab', 'p3');
  state = play(state, 'rattle', 'p3');
  assert.equal(state.currentPlayerId, 'p3', 'the knocked-out seat is skipped');
  assert.equal(state.players[1].turnsTaken, 0);
});

test('rule: a knocked-out hero keeps a private hand, sees it on their own phone and can no longer act', () => {
  let state = seat(fixture(3), 0);
  state.players[1].health = 1;
  state = play(state, 'rattle', 'p2');
  const held = state.players[1].hand.map(card => card.id);
  assert.equal(held.length, 3);
  for (const viewer of [null, 'p1', 'p3']) {
    const json = JSON.stringify(publicView(state, viewer));
    for (const id of held) assert.ok(!json.includes(`"${id}"`));
  }
  const own = publicView(state, 'p2');
  assert.deepEqual(own.hand.map(card => card.id), held);
  assert.deepEqual([own.legalCardIds, own.targetIds, own.canEnd], [[], [], false]);
  assert.equal(own.players[1].handCount, 3);
  const before = structuredClone(state);
  assert.equal(attempt(state, 'play', {cardId:held[0], targetId:'p1'}, {actor:{role:'player', playerId:'p2'}}).error.code, 'NOT_YOUR_TURN');
  assert.deepEqual(state, before);
});

test('rule: the storm deals 1 at lap 9 and one more every lap, to every remaining hero, through any shield', () => {
  for (let lap = 2; lap <= 20; lap++) {
    let state = seat(fixture(3), 2, lap - 1);
    for (const player of state.players) { player.health = 12; player.shield = 5; }
    hand(state.players[2], ['mend']);
    const willDraw = state.players[0].deck[0].id;
    state = play(state, 'mend');
    const expected = Math.max(0, lap - 8);
    assert.equal(state.round, lap);
    assert.deepEqual(state.players.map(player => player.health), Array(3).fill(12 - expected), `lap ${lap}`);
    assert.deepEqual(state.players.map(player => player.shield), expected === 12 ? [0, 0, 0] : [5, 5, 5]);
    const view = publicView(state);
    assert.deepEqual([view.stormStartsRound, view.stormDamage], [9, expected]);
    if (lap < 20) {
      assert.equal(view.nextStormDamage, Math.max(0, lap - 7));
      assert.equal(state.phase, 'playing');
      assert.ok(state.players[0].hand.some(card => card.id === willDraw), 'the storm lands, then the next player draws');
      assert.equal(state.log.some(event => event.type === 'storm'), expected > 0);
    } else {
      assert.equal(state.phase, 'finished', 'a full-health table cannot survive lap 20');
      assert.deepEqual(state.winnerIds, ['p1', 'p2', 'p3']);
    }
  }
});

test('rule: passing a knocked-out starting seat still begins the next lap and its storm', () => {
  let state = seat(fixture(3), 2, 8);
  state.players[0].health = 0;
  state.players[0].eliminated = true;
  state.players[0].rank = 3;
  hand(state.players[2], ['mend']);
  state = play(state, 'mend');
  assert.equal(state.round, 9);
  assert.equal(state.currentPlayerId, 'p2');
  assert.deepEqual(state.players.map(player => player.health), [0, 11, 11]);
  const storm = state.log.find(event => event.type === 'storm');
  assert.deepEqual(storm.effects.map(effect => effect.playerId), ['p2', 'p3']);
});

test('rule: places use competition ranking, with the same place for heroes who fall to one storm', () => {
  // 1, 2, 3, 3: two heroes fall together in a storm, then a card decides the last two.
  let state = seat(fixture(4), 3, 8);
  state.players.forEach((player, index) => { player.health = index < 2 ? 1 : 6; });
  hand(state.players[3], ['mend']);
  state = play(state, 'mend');
  assert.deepEqual(state.players.map(player => player.rank), [3, 3, null, null]);
  state.players[3].health = 1;
  hand(state.players[2], ['rattle']);
  state = play(state, 'rattle', 'p4');
  assert.equal(state.finishReason, 'last-standing');
  assert.deepEqual(publicView(state).results.map(row => [row.id, row.rank]), [['p3', 1], ['p4', 2], ['p1', 3], ['p2', 3]]);
  // 1, 1, 3, 4: two card knock-outs, then the final pair fall to the same storm.
  state = seat(fixture(4), 0, 8);
  state.players[1].health = 1;
  hand(state.players[0], ['rattle']);
  state = play(state, 'rattle', 'p2');
  state.players[3].health = 1;
  hand(state.players[2], ['rattle']);
  state = play(state, 'rattle', 'p4');
  assert.equal(state.currentPlayerId, 'p1');
  seat(state, 2, 8);
  state.players[0].health = 1;
  state.players[2].health = 1;
  hand(state.players[2], ['ward']);
  state = play(state, 'ward');
  assert.equal(state.finishReason, 'storm-draw');
  assert.deepEqual(state.winnerIds, ['p1', 'p3']);
  assert.deepEqual(publicView(state).results.map(row => [row.id, row.rank]), [['p1', 1], ['p3', 1], ['p4', 3], ['p2', 4]]);
  // 1, 2, 2: the storm leaves exactly one hero, who wins outright.
  state = seat(fixture(3), 2, 8);
  state.players.forEach((player, index) => { player.health = index === 0 ? 5 : 1; });
  hand(state.players[2], ['ward']);
  state = play(state, 'ward');
  assert.deepEqual([state.phase, state.finishReason], ['finished', 'last-standing']);
  assert.deepEqual(state.winnerIds, ['p1']);
  assert.deepEqual(publicView(state).results.map(row => row.rank), [1, 2, 2]);
});

test('rule: the winning card ends the match at once; nothing more can be played, ended or passed', () => {
  let state = seat(fixture(2), 0);
  hand(state.players[0], ['jab', 'rattle']);
  state.players[1].health = 1;
  state.players[1].shield = 0;
  state = play(state, 'jab', 'p2');
  assert.deepEqual([state.phase, state.finishReason, state.winnerIds], ['finished', 'last-standing', ['p1']]);
  assert.equal(state.playsRemaining, 0);
  const before = structuredClone(state);
  const left = state.players[0].hand[0];
  assert.equal(attempt(state, 'play', {cardId:left.id, targetId:'p2'}, {actor:{role:'player', playerId:'p1'}}).error.code, 'GAME_FINISHED');
  assert.equal(attempt(state, 'end', {}, {actor:{role:'player', playerId:'p1'}}).error.code, 'GAME_FINISHED');
  assert.equal(attempt(state, 'pass', {}, {actor:{role:'host'}, allowDisconnectedPass:true}).error.code, 'GAME_FINISHED');
  assert.deepEqual(state, before);
});

test('rule: a TV pass in the middle of a Chain gives up the rest, keeps hand and resources and moves the lap on', () => {
  let state = seat(fixture(2), 1, 8);
  state.players[1].shield = 2;
  state.players[1].health = 7;
  hand(state.players[1], ['jab', 'rattle', 'ward']);
  state = play(state, 'jab', 'p1');
  const held = state.players[1].hand.map(card => card.id);
  state = move(state, 'pass', {}, {actor:{role:'host'}, allowDisconnectedPass:true});
  assert.deepEqual(state.players[1].hand.map(card => card.id), held);
  assert.deepEqual([state.round, state.currentPlayerId], [9, 'p1']);
  assert.deepEqual([state.players[1].health, state.players[1].shield], [6, 2], 'only the lap 9 storm touched the passed hero');
  assert.ok(state.log.some(event => event.type === 'passed' && event.reason === 'disconnected'));
});

test('rule: illegal requests of every kind are refused without changing anything', () => {
  let state = seat(fixture(3), 0);
  hand(state.players[0], ['rattle', 'ward', 'jab']);
  const [rattle, ward] = state.players[0].hand;
  const before = structuredClone(state);
  const me = {role:'player', playerId:'p1'};
  const cases = [
    ['NOT_YOUR_TURN', {role:'player', playerId:'p2'}, {type:'play', cardId:state.players[1].hand[0].id, targetId:'p1'}],
    ['NOT_YOUR_TURN', {role:'host'}, {type:'play', cardId:rattle.id, targetId:'p2'}],
    ['FORBIDDEN', {role:'player', playerId:'p9'}, {type:'play', cardId:rattle.id, targetId:'p2'}],
    ['CARD_UNAVAILABLE', me, {type:'play', cardId:state.players[1].hand[0].id, targetId:'p2'}],
    ['CARD_UNAVAILABLE', me, {type:'play', cardId:state.players[0].deck[0].id, targetId:'p2'}],
    ['CARD_UNAVAILABLE', me, {type:'play'}],
    ['INVALID_TARGET', me, {type:'play', cardId:rattle.id, targetId:'p1'}],
    ['INVALID_TARGET', me, {type:'play', cardId:rattle.id}],
    ['INVALID_TARGET', me, {type:'play', cardId:rattle.id, targetId:{id:'p2'}}],
    ['INVALID_TARGET', me, {type:'play', cardId:ward.id, targetId:'p2'}],
    ['PLAY_REQUIRED', me, {type:'end'}],
    ['FORBIDDEN', me, {type:'pass'}],
    ['PLAYER_CONNECTED', {role:'host'}, {type:'pass'}],
    ['INVALID_ACTION', me, {type:'draw'}],
  ];
  for (const [code, actor, extra] of cases) {
    const result = act(state, actor, command(state, extra.type, extra), {randomInt:ordered});
    assert.equal(result.ok, false);
    assert.equal(result.error.code, code, JSON.stringify(extra));
    assert.equal(result.state, state);
    assert.deepEqual(state, before);
  }
});

// A second, deliberately plain reading of the rules. It predicts what each
// accepted move must do from the state before it, and every move of many
// seeded games is compared with it.
function predict(before, body) {
  const expected = structuredClone(before.players.map(({id, health, shield, hand, eliminated}) =>
    ({id, health, shield, cards:hand.length, eliminated})));
  const me = expected[before.activeIndex];
  let played = before.cardsPlayed, plays = before.playsRemaining, turnOver = body.type !== 'play';
  if (body.type === 'play') {
    const card = before.players[before.activeIndex].hand.find(item => item.id === body.cardId);
    const hero = HEROES.find(item => item.id === card.heroId);
    const rule = {
      rattle:{attack:3}, ward:{shield:2}, mend:{heal:2}, idea:{draw:1, chain:true}, jab:{attack:1, chain:true},
      signature:{lantern:{attack:4}, brass:{attack:3, emptyShield:1}, cloud:{attack:3, heal:1},
        spore:{attack:1, draw:2, chain:true}}[hero.id],
    }[card.type];
    me.cards--;
    played++;
    if (rule.attack) {
      const target = expected.find(player => player.id === body.targetId);
      let damage = rule.attack;
      const blocked = Math.min(target.shield, damage);
      target.shield -= blocked;
      damage -= blocked;
      if (before.round === 1) {
        const already = before.turnDamage.find(item => item.playerId === target.id)?.damage ?? 0;
        damage = Math.min(damage, Math.max(0, 2 - already));
      }
      target.health = Math.max(0, target.health - damage);
      if (target.health === 0) { target.eliminated = true; target.shield = 0; }
    }
    if (rule.shield) me.shield = Math.min(5, me.shield + rule.shield);
    if (rule.emptyShield && me.shield === 0) me.shield = 1;
    if (rule.heal) me.health = Math.min(12, me.health + rule.heal);
    if (rule.draw) me.cards = Math.min(7, me.cards + rule.draw);
    plays = rule.chain ? plays : plays - 1;
    turnOver = played >= 3 || plays < 1 || me.cards === 0;
  }
  const alive = () => expected.filter(player => !player.eliminated);
  let round = before.round, activeIndex = before.activeIndex, phase = 'playing', winners = [];
  if (alive().length === 1) { phase = 'finished'; winners = [alive()[0].id]; }
  else if (turnOver) {
    for (;;) {
      activeIndex = (activeIndex + 1) % expected.length;
      if (activeIndex === 0) {
        round++;
        const storm = Math.max(0, round - 8);
        if (storm) {
          const standing = alive();
          for (const player of standing) {
            player.health = Math.max(0, player.health - storm);
            if (player.health === 0) { player.eliminated = true; player.shield = 0; }
          }
          if (!alive().length) { phase = 'finished'; winners = standing.map(player => player.id); break; }
          if (alive().length === 1) { phase = 'finished'; winners = [alive()[0].id]; break; }
        }
      }
      if (!expected[activeIndex].eliminated) {
        expected[activeIndex].cards = Math.min(7, expected[activeIndex].cards + 1);
        break;
      }
    }
  }
  return {players:expected, round, phase, winners,
    currentPlayerId:phase === 'finished' ? null : expected[activeIndex].id,
    cardsPlayed:phase === 'playing' && !turnOver ? played : 0};
}

test('every move of 600 seeded games matches an independent reading of the rules, at 2, 3 and 4 players', () => {
  const lengths = {2:[], 3:[], 4:[]};
  for (const count of [2, 3, 4]) for (let seed = 1; seed <= 200; seed++) {
    const rng = random(seed * 2654435761 + count);
    let state = createGame({gameId:`audit-${count}-${seed}`, players:roster(count)}, {randomInt:rng});
    let actions = 0;
    while (state.phase === 'playing') {
      assert.ok(++actions <= 400, 'a game always ends');
      const view = publicView(state, state.currentPlayerId);
      // Mostly play; sometimes decline a Chain; sometimes the TV passes the turn.
      const roll = rng(20);
      let type = 'play', extra = {}, options = {randomInt:rng};
      if (roll === 0) { type = 'pass'; options = {randomInt:rng, actor:{role:'host'}, allowDisconnectedPass:true}; }
      else if (roll <= 3 && view.canEnd) type = 'end';
      else {
        const card = view.hand[rng(view.hand.length)];
        extra = {cardId:card.id, ...(card.requiresTarget ? {targetId:view.targetIds[rng(view.targetIds.length)]} : {})};
      }
      const expected = predict(state, {type, ...extra});
      const next = move(state, type, extra, options);
      assert.deepEqual(next.players.map(({id, health, shield, hand, eliminated}) => ({id, health, shield, cards:hand.length, eliminated})),
        expected.players, `${count} seats, seed ${seed}, action ${actions} (${type})`);
      assert.equal(next.round, expected.round);
      assert.equal(next.phase, expected.phase);
      if (expected.phase === 'finished') assert.deepEqual([...next.winnerIds].sort(), [...expected.winners].sort());
      else {
        assert.equal(next.currentPlayerId, expected.currentPlayerId);
        assert.equal(next.cardsPlayed, expected.cardsPlayed);
        const active = publicView(next, next.currentPlayerId);
        assert.equal(active.legalCardIds.length, active.hand.length, 'the active hero always has a card to play');
        assert.ok(active.hand.length >= 1 && active.targetIds.length >= 1);
      }
      for (const player of next.players) {
        assert.deepEqual([...player.hand, ...player.deck, ...player.discard].map(card => card.id).sort(),
          createDeck(player.heroId).map(card => card.id).sort(), 'no card is ever lost or copied');
      }
      state = next;
    }
    assert.ok(state.round <= 20);
    const ranks = publicView(state).results.map(row => row.rank);
    // Competition ranking: each place is one more than the number of heroes placed above it.
    ranks.forEach((rank, index) => assert.equal(rank, ranks.filter(other => other < rank).length + 1, `ranks ${ranks} at ${index}`));
    assert.equal(ranks.filter(rank => rank === 1).length, state.winnerIds.length);
    lengths[count].push(state.turnNumber);
  }
  for (const count of [2, 3, 4]) assert.equal(lengths[count].length, 200);
});
