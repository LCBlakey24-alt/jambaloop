// Relic Riot engine: the cast and decks, the pick phase, private views and the request protocol.
// The rule-by-rule tests are in relic-riot-rules.test.js.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, cardView, createDeck, createGame, publicView, tableRules, CHARACTERS, HEROES, MODES, PLAYER_LIMITS, RULES_VERSION, SIDES} from '../relic-riot-game.js';
import {ALL_IDS, HERO_IDS, HOST, MONSTER_IDS, asPlayer, attempt, cast, command, dealt, invariants, move, pass, picking, play, random, refused, roster, seat, stage} from './relic-riot-helpers.js';

const pick = (state, playerId, characterId, randomInt = random(5)) => {
  const result = act(state, asPlayer(playerId), command(state, 'pick', {characterId}), {randomInt});
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
};

test('the cast is twelve original characters, six Heroes and six Monsters, each with a 24-card deck of their own', () => {
  assert.equal(RULES_VERSION, 'original-2026-12-05');
  assert.deepEqual([...MODES], ['ffa', 'teams']);
  assert.deepEqual([...SIDES], ['heroes', 'monsters']);
  assert.deepEqual({...PLAYER_LIMITS}, {min:2, max:12});
  assert.equal(HEROES, CHARACTERS);
  assert.equal(CHARACTERS.length, 12);
  assert.equal(HERO_IDS.length, 6);
  assert.equal(MONSTER_IDS.length, 6);
  for (const field of ['id', 'name', 'title', 'colour', 'description']) {
    assert.equal(new Set(CHARACTERS.map(item => item[field])).size, 12, `every character has their own ${field}`);
  }
  const labels = new Map();
  for (const item of CHARACTERS) {
    assert.match(item.colour, /^#[0-9a-f]{6}$/);
    for (const line of [item.style, item.description, item.reason, item.limit]) assert.ok(line && line.length <= 90, `${item.id}: a short plain line`);
    const deck = createDeck(item.id);
    assert.equal(deck.length, 24, `${item.name} has 24 cards`);
    assert.equal(new Set(deck).size, 24);
    assert.ok(deck.every(id => id.startsWith(item.id + '-')));
    const cards = deck.map(cardView);
    assert.equal(cards.filter(card => card.power).length, 6, 'six named cards');
    assert.equal(cards.filter(card => !card.power).length, 18, 'eighteen icon cards');
    assert.deepEqual(item.own.map(card => card.copies).sort(), [1, 2, 3], 'three named cards: three, two and one copies');
    assert.equal(Object.values(item.mix).reduce((sum, copies) => sum + copies, 0), 18);
    for (const card of item.own) {
      assert.equal(labels.has(card.label), false, `${card.label} belongs to one character only`);
      labels.set(card.label, item.id);
      assert.ok(card.text.length <= 80, `${card.label} is one short sentence or two`);
    }
  }
  assert.equal(labels.size, 36);
  assert.throws(() => createDeck('nobody'));
});

test('every card says what it does: the numbers in its sentence are the numbers the engine uses', () => {
  for (const item of CHARACTERS) for (const id of createDeck(item.id)) {
    const card = cardView(id);
    const source = item.own.find(own => own.key === card.key);
    for (const field of ['hit', 'hitSides', 'shield', 'heal', 'draw', 'discard', 'friendHeal', 'friendShield', 'teamHeal', 'teamShield', 'shieldIfNone']) {
      if (source?.[field]) assert.ok(card.description.includes(String(source[field])), `${card.label} states its ${field} of ${source[field]}`);
    }
    assert.equal(/go again/i.test(card.description), card.icons.again, `${card.label} says Go again exactly when it chains`);
    if (card.requiresTarget) assert.match(card.description, /rival/);
  }
});

test('the four original heroes keep their first trick and their plain play-style label', () => {
  const first = id => CHARACTERS.find(item => item.id === id).own[0];
  const subset = (card, wanted) => assert.deepEqual(Object.fromEntries(Object.keys(wanted).map(key => [key, card[key]])), wanted);
  assert.deepEqual(CHARACTERS.slice(0, 4).map(item => [item.id, item.name, item.title, item.style]), [
    ['lantern', 'Luma Reed', 'Lantern Scout', 'Direct attacks'], ['brass', 'Bramble-8', 'Brass Gardener', 'Attack and protect'],
    ['cloud', 'Nimbus Nell', 'Cloud Shepherd', 'Attack and recover'], ['spore', 'Mox Cap', 'Mushroom Courier', 'Cards and combinations']]);
  subset(first('lantern'), {label:'Lantern Lunge', copies:3, hit:4});
  subset(first('brass'), {label:'Hedge Hammer', copies:3, hit:3, shieldIfNone:1});
  subset(first('cloud'), {label:'Cloud Cushion', copies:3, hit:3, heal:1});
  subset(first('spore'), {label:'Parcel Pounce', copies:3, hit:1, draw:2, again:true});
});

test('a game needs 2–12 uniquely named players, a known mode and a trusted random source', () => {
  for (const players of [roster(1), roster(13), [{id:'p', name:'A'}, {id:'p', name:'B'}],
    [{id:'p', name:'A'}, {id:'q', name:' '}], [{id:'p', name:'A'}, {id:'q', name:'X'.repeat(61)}], [{id:'p q', name:'A'}, {id:'r', name:'B'}]]) {
    assert.throws(() => createGame({gameId:'match', players}, {randomInt:random(1)}));
  }
  assert.throws(() => createGame({gameId:'', players:roster(2)}, {randomInt:random(1)}));
  assert.throws(() => createGame({gameId:'match', players:roster(2), mode:'royale'}, {randomInt:random(1)}));
  assert.throws(() => createGame({gameId:'match', players:roster(2)}, {}));
  for (const mode of MODES) for (const count of [2, 12]) assert.equal(createGame({gameId:'match', players:roster(count), mode}, {randomInt:random(1)}).players.length, count);
  assert.throws(() => createGame({gameId:'match', players:roster(2), pick:false}, {randomInt:() => 99}), RangeError);
});

test('a new game opens in the pick phase: nothing is dealt, and the phone sees the cast but no cards', () => {
  const state = picking(5);
  assert.equal(state.phase, 'picking');
  assert.equal(state.turnId, 'relic-test:pick');
  assert.equal(state.currentPlayerId, null);
  for (const player of state.players) assert.deepEqual([player.hand, player.deck, player.discard, player.characterId, player.ready], [[], [], [], null, false]);
  const phone = publicView(state, 'p2');
  assert.equal(phone.phase, 'picking');
  assert.deepEqual(phone.hand, []);
  assert.deepEqual(phone.legalCardIds, []);
  assert.equal(phone.characters.length, 12);
  for (const item of phone.characters) {
    assert.deepEqual(Object.keys(item).sort(), ['cards', 'colour', 'description', 'id', 'limit', 'name', 'reason', 'side', 'style', 'title', 'wantedBy']);
    assert.equal(item.cards.length, 3);
  }
  assert.equal(phone.pickedId, null);
  assert.equal(phone.pickReady, false);
  assert.deepEqual(publicView(state).characters.map(item => item.id), ALL_IDS, 'the TV sees the same cast');
});

test('a pick is a wish, not a grab: players may change it, share it or ask for a surprise, and only on their own phone', () => {
  let state = picking(4);
  state = pick(state, 'p1', 'lantern');
  state = pick(state, 'p2', 'lantern');
  assert.equal(state.phase, 'picking', 'two players may want the same character');
  assert.deepEqual(publicView(state).characters.find(item => item.id === 'lantern').wantedBy, ['p1', 'p2']);
  assert.deepEqual(publicView(state, 'p1').pickedId, 'lantern');
  assert.equal(publicView(state, 'p3').pickedId, null);
  state = pick(state, 'p2', 'troll');
  assert.deepEqual(publicView(state).characters.find(item => item.id === 'lantern').wantedBy, ['p1'], 'a second pick replaces the first');
  state = pick(state, 'p3', null);
  assert.deepEqual(publicView(state).players.map(player => [player.ready, player.wantId]), [[true, 'lantern'], [true, 'troll'], [true, null], [false, null]]);
  assert.equal(state.latestEvent.message, 'Player 3 asks for a surprise.');
  assert.equal(refused(state, 'pick', {characterId:'dragon'}, {actor:asPlayer('p4')}), 'INVALID_CHARACTER');
  assert.equal(refused(state, 'pick', {characterId:'slime'}, {actor:HOST}), 'FORBIDDEN');
  assert.equal(refused(state, 'pick', {characterId:'slime'}, {actor:asPlayer('stranger')}), 'FORBIDDEN');
  assert.equal(refused(state, 'deal', {}, {actor:asPlayer('p4')}), 'FORBIDDEN');
  assert.equal(refused(state, 'play', {cardId:'lantern-rattle-1'}, {actor:asPlayer('p1')}), 'INVALID_ACTION');
  assert.equal(refused(state, 'pass', {}, {actor:HOST, allowDisconnectedPass:true}), 'INVALID_ACTION');
  assert.equal(refused(state, 'pick', {characterId:'slime', turnId:'relic-test:1'}, {actor:asPlayer('p4')}), 'STALE_ACTION');
  assert.equal(refused(state, 'pick', {characterId:'slime', gameId:'another'}, {actor:asPlayer('p4')}), 'STALE_ACTION');
  // Two phones choosing at the same moment both succeed: a pick does not depend on the revision.
  const late = act(state, asPlayer('p4'), {...command(state, 'pick', {characterId:'slime'}), revision:0}, {randomInt:random(3)});
  assert.equal(late.ok, true);
  assert.equal(late.state.phase, 'playing', 'the cards are dealt as soon as everyone has chosen');
  assert.deepEqual(['p1', 'p2', 'p4'].map(id => late.state.players.find(player => player.id === id).characterId), ['lantern', 'troll', 'slime']);
  invariants(late.state);
});

test('a retried pick is answered once, and its action ID cannot be reused for a different wish', () => {
  const state = picking(3);
  const request = command(state, 'pick', {characterId:'cloud'});
  const first = act(state, asPlayer('p1'), request, {randomInt:random(1)});
  const again = act(first.state, asPlayer('p1'), request, {randomInt:random(1)});
  assert.deepEqual([again.ok, again.duplicate, again.state === first.state], [true, true, true]);
  assert.deepEqual(again.event, first.event);
  assert.equal(act(first.state, asPlayer('p1'), {...request, characterId:'moth'}, {randomInt:random(1)}).error.code, 'ACTION_ID_REUSED');
  assert.equal(act(first.state, asPlayer('p2'), request, {randomInt:random(1)}).ok, true, 'another player may happen to use the same ID');
});

test('no pick rewards the fastest phone: a clash is settled by a draw, whoever asked first', () => {
  const wins = {first:0, second:0};
  for (let seed = 1; seed <= 400; seed++) {
    const rng = random(seed);
    let state = createGame({gameId:'clash', players:roster(3)}, {randomInt:rng});
    state = pick(state, 'p1', 'ghost', rng);      // asked first
    state = pick(state, 'p2', 'ghost', rng);      // asked second
    state = pick(state, 'p3', 'kite', rng);
    assert.equal(state.phase, 'playing');
    const [one, two, three] = ['p1', 'p2', 'p3'].map(id => state.players.find(player => player.id === id));
    assert.equal(three.characterId, 'kite', 'an uncontested wish is always granted');
    assert.equal([one, two].filter(player => player.characterId === 'ghost').length, 1, 'exactly one of them gets the character');
    const loser = one.characterId === 'ghost' ? two : one;
    assert.ok(!['ghost', 'kite'].includes(loser.characterId), 'the other gets a free character as a surprise');
    assert.deepEqual(state.latestEvent.missedIds, [loser.id]);
    assert.match(state.latestEvent.message, new RegExp(`a surprise for ${loser.name}\\.`));
    wins[one.characterId === 'ghost' ? 'first' : 'second']++;
    invariants(state);
  }
  assert.ok(wins.first > 160 && wins.second > 160, `the draw is even: ${JSON.stringify(wins)}`);
});

test('the host or captain can deal at any moment: wishes already made count, everyone else gets a surprise', () => {
  let state = picking(6);
  state = pick(state, 'p2', 'golem');
  assert.equal(refused(state, 'deal', {revision:state.revision - 1}, {actor:HOST}), 'STALE_ACTION');
  const result = attempt(state, 'deal', {}, {actor:HOST, randomInt:random(8)});
  assert.equal(result.ok, true);
  assert.equal(result.state.phase, 'playing');
  assert.equal(result.state.players.find(player => player.id === 'p2').characterId, 'golem');
  assert.equal(new Set(result.state.players.map(player => player.characterId)).size, 6);
  assert.equal(result.event.type, 'started');
  assert.deepEqual(result.event.missedIds, []);
  assert.equal(refused(result.state, 'deal', {}, {actor:HOST}), 'INVALID_ACTION', 'the characters cannot be dealt twice');
  assert.equal(refused(result.state, 'pick', {characterId:'moth', turnId:result.state.turnId}, {actor:asPlayer('p1')}), 'INVALID_ACTION', 'nobody can re-pick once the cards are dealt');
  const quick = createGame({gameId:'quick', players:roster(4), pick:false}, {randomInt:random(2)});
  assert.equal(quick.phase, 'playing', 'pick:false is the instant random deal');
  invariants(quick);
});

test('every table from 2 to 12 gets different characters; a team battle splits evenly or within one; twelve players use the whole cast', () => {
  for (const mode of MODES) for (let count = 2; count <= 12; count++) for (let seed = 1; seed <= 25; seed++) {
    const rng = random(seed * 31 + count);
    let state = createGame({gameId:'cast', players:roster(count), mode}, {randomInt:rng});
    // Everyone wishes at random, clashes included; some ask for a surprise; the host deals the rest.
    for (let index = 0; index < count - 1; index++) {
      const wish = rng(4) === 0 ? null : ALL_IDS[rng(12)];
      state = pick(state, `p${index + 1}`, wish, rng);
    }
    if (state.phase === 'picking') state = move(state, 'deal', {}, {actor:HOST, randomInt:rng});
    assert.equal(new Set(state.players.map(player => player.characterId)).size, count, 'nobody shares a character');
    const heroes = state.players.filter(player => player.side === 'heroes').length;
    if (mode === 'teams') assert.ok(Math.abs(heroes - (count - heroes)) <= 1, `sides ${heroes} v ${count - heroes}`);
    if (count === 12) assert.deepEqual(state.players.map(player => player.characterId).sort(), [...ALL_IDS].sort());
    for (const player of state.players) assert.equal(player.side, CHARACTERS.find(item => item.id === player.characterId).side);
    invariants(state);
  }
});

test('in a team battle a wish for a full side is settled by the same draw', () => {
  let granted = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const rng = random(seed);
    let state = createGame({gameId:'sides', players:roster(4), mode:'teams'}, {randomInt:rng});
    for (const [index, wish] of ['lantern', 'brass', 'cloud', 'troll'].entries()) state = pick(state, `p${index + 1}`, wish, rng);
    const heroes = state.players.filter(player => player.side === 'heroes');
    assert.equal(heroes.length, 2, 'three wanted to be Heroes; two can be');
    assert.equal(state.players.find(player => player.id === 'p4').characterId, 'troll');
    assert.equal(state.latestEvent.missedIds.length, 1);
    granted += Number(state.players.find(player => player.id === 'p1').characterId === 'lantern');
  }
  assert.ok(granted > 25 && granted < 55, `asking first does not secure the side: ${granted}/60`);
});

test('the deal: three cards each, the first player draws a fourth, seats are shuffled, and whoever goes second in a duel starts with shield', () => {
  const firsts = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const state = createGame({gameId:'deal', players:roster(4), pick:false}, {randomInt:random(seed)});
    firsts.add(state.players[0].id);
    assert.deepEqual(state.players.map(player => player.hand.length), [4, 3, 3, 3]);
    assert.deepEqual(state.players.map(player => [player.health, player.maxHealth, player.shield]), Array(4).fill([12, 12, 0]));
    assert.deepEqual([state.round, state.turnNumber, state.turnId, state.currentPlayerId], [1, 1, 'deal:1', state.players[0].id]);
    assert.equal(state.latestEvent.message, `The cards are dealt. ${state.players[0].name} begins.`);
    invariants(state);
  }
  assert.equal(firsts.size, 4, 'join order does not decide who starts');
  const duel = createGame({gameId:'duel', players:roster(2), pick:false}, {randomInt:random(4)});
  assert.deepEqual(duel.players.map(player => player.shield), [0, tableRules('ffa', 2).secondShield]);
  assert.ok(tableRules('ffa', 2).secondShield > 0);
  // Going second in a duel also means one extra card: the first player has drawn for their turn, so both hold four.
  assert.equal(tableRules('ffa', 2).secondCards, 1);
  assert.deepEqual(duel.players.map(player => player.hand.length), [4, 4]);
  for (const count of [4, 8, 12]) assert.equal(tableRules('ffa', count).secondCards, 0, 'only a duel deals an extra card');
});

test('a rematch remembers who you were last time only as a highlight on your own phone', () => {
  const state = createGame({gameId:'again', players:[{id:'p1', name:'Ada', lastCharacterId:'moth'}, {id:'p2', name:'Bo', lastCharacterId:'nonsense'}]}, {randomInt:random(1)});
  assert.equal(publicView(state, 'p1').lastCharacterId, 'moth');
  assert.equal(publicView(state, 'p2').lastCharacterId, null);
  assert.equal(publicView(state).lastCharacterId, null);
  assert.equal(publicView(state, 'p1').pickedId, null, 'nothing is reserved');
});

test('private cards stay private: each phone sees only its own hand, the TV sees none, and no pile order or receipt leaves the engine', () => {
  let state = dealt(cast(5));
  for (let turn = 0; turn < 7; turn++) {
    const active = state.players[state.activeIndex];
    const card = active.hand.map(cardView).find(item => !item.requiresTarget) ?? cardView(active.hand[0]);
    const view = publicView(state, active.id);
    state = move(state, 'play', {cardId:card.id, ...(card.requiresTarget ? {targetId:view.targetIds[0]} : {})});
  }
  const played = new Set(state.log.filter(entry => entry.card).map(entry => entry.card.id));
  for (const viewer of [null, ...state.players.map(player => player.id)]) {
    const view = publicView(state, viewer);
    const text = JSON.stringify(view);
    for (const key of ['deck', 'discard', 'receipts', 'wantId', 'turnDamage', 'sideSeats', 'table']) assert.equal(text.includes(`"${key}":`), false, `${key} is not sent`);
    for (const player of state.players) {
      const hidden = [...player.hand, ...player.deck, ...player.discard].filter(id => !played.has(id));
      const leaked = hidden.filter(id => text.includes(`"${id}"`));
      assert.deepEqual(leaked, player.id === viewer ? player.hand.filter(id => !played.has(id)) : [], `${viewer ?? 'TV'} sees only what it may of ${player.id}`);
    }
    assert.equal(view.hand.length, viewer ? state.players.find(player => player.id === viewer).hand.length : 0);
    assert.equal(view.legalCardIds.length, viewer === state.currentPlayerId ? view.hand.length : 0);
    assert.deepEqual(view.players.map(player => player.handCount), state.players.map(player => player.hand.length));
  }
  const tv = publicView(state);
  tv.players[0].health = 0;
  tv.log.length = 0;
  assert.notEqual(state.players[0].health, 0, 'a view is a detached copy');
  assert.notEqual(state.log.length, 0);
});

test('only the player whose turn it is can act, with their own cards, on rivals they may attack', () => {
  const state = stage(dealt(['spore', 'troll', 'slime']), 'spore', ['rattle', 'delivery', 'jab']);
  const [me, other] = [seat(state, 'spore'), seat(state, 'troll')];
  const mine = me.hand[0];
  assert.equal(refused(state, 'play', {cardId:mine, targetId:other.id}, {actor:asPlayer(other.id)}), 'NOT_YOUR_TURN');
  assert.equal(refused(state, 'play', {cardId:mine, targetId:other.id}, {actor:HOST}), 'NOT_YOUR_TURN');
  assert.equal(refused(state, 'play', {cardId:mine, targetId:other.id}, {actor:asPlayer('nobody')}), 'FORBIDDEN');
  assert.equal(refused(state, 'play', {cardId:mine, targetId:other.id}, {actor:{role:'spectator'}}), 'FORBIDDEN');
  assert.equal(refused(state, 'play', {cardId:other.hand[0], targetId:other.id}), 'CARD_UNAVAILABLE');
  assert.equal(refused(state, 'play', {cardId:me.deck[0], targetId:other.id}), 'CARD_UNAVAILABLE');
  assert.equal(refused(state, 'play', {cardId:'spore-rattle-99', targetId:other.id}), 'CARD_UNAVAILABLE');
  assert.equal(refused(state, 'play', {cardId:mine}), 'INVALID_TARGET');
  assert.equal(refused(state, 'play', {cardId:mine, targetId:me.id}), 'INVALID_TARGET');
  assert.equal(refused(state, 'play', {cardId:mine, targetId:'nobody'}), 'INVALID_TARGET');
  assert.equal(refused(state, 'play', {cardId:me.hand[1], targetId:other.id}), 'INVALID_TARGET', 'a card that needs no target refuses one');
  assert.equal(refused(state, 'end'), 'PLAY_REQUIRED');
  assert.equal(refused(state, 'draw'), 'INVALID_ACTION');
  assert.equal(refused(state, 'deal', {}, {actor:HOST}), 'INVALID_ACTION');
  const out = structuredClone(state);
  Object.assign(seat(out, 'slime'), {health:0, eliminated:true, rank:3});
  assert.equal(refused(out, 'play', {cardId:mine, targetId:seat(out, 'slime').id}), 'INVALID_TARGET', 'a knocked-out character cannot be attacked');
});

test('stale, malformed and repeated requests are refused cleanly, and a retry is answered once', () => {
  const state = stage(dealt(['spore', 'troll', 'slime']), 'spore', ['jab', 'rattle', 'delivery']);
  const target = seat(state, 'troll').id;
  const cardId = seat(state, 'spore').hand[0];
  for (const change of [{gameId:'other'}, {turnId:'relic-test:99'}, {revision:state.revision + 1}, {revision:state.revision - 1}, {revision:undefined}, {turnId:undefined}]) {
    assert.equal(refused(state, 'play', {cardId, targetId:target, ...change}), 'STALE_ACTION');
  }
  for (const actionId of [undefined, '', 'has space', 'x'.repeat(97), 7]) assert.equal(refused(state, 'play', {cardId, targetId:target, actionId}), 'INVALID_ACTION');
  const request = command(state, 'play', {cardId, targetId:target});
  const first = act(state, asPlayer(state.currentPlayerId), request, {randomInt:random(1)});
  assert.equal(first.ok, true);
  const retry = act(first.state, asPlayer(state.currentPlayerId), request, {randomInt:random(1)});
  assert.deepEqual([retry.ok, retry.duplicate, retry.state === first.state], [true, true, true], 'the same request twice changes nothing more');
  assert.deepEqual(retry.event, first.event);
  assert.equal(act(first.state, asPlayer(state.currentPlayerId), {...request, targetId:seat(state, 'slime').id}, {randomInt:random(1)}).error.code, 'ACTION_ID_REUSED');
  assert.equal(seat(first.state, 'troll').health, 9, 'the jab landed once');
  // An old copy of the same play with a fresh ID is stale once the table has moved on.
  assert.equal(act(first.state, asPlayer(state.currentPlayerId), {...request, actionId:'fresh-id'}, {randomInt:random(1)}).error.code, 'STALE_ACTION');
});

test('an accepted action never changes the state it was given, and a failed draw leaves no half-finished move', () => {
  const state = stage(dealt(['spore', 'troll', 'slime']), 'spore', ['delivery', 'rattle']);
  const before = JSON.stringify(state);
  const next = play(state, 'delivery');
  assert.equal(JSON.stringify(state), before);
  assert.notEqual(next, state);
  assert.equal(next.revision, state.revision + 1);
  const empty = structuredClone(state);
  seat(empty, 'spore').discard = seat(empty, 'spore').deck.splice(0);
  const broken = attempt(empty, 'play', {cardId:seat(empty, 'spore').hand[0]}, {randomInt:() => -1});
  assert.deepEqual([broken.ok, broken.error.code, broken.state === empty], [false, 'DECK_UNAVAILABLE', true]);
  assert.equal(seat(empty, 'spore').hand.length, 2, 'the card is still in hand');
});

test('only the TV host may pass a turn, and only for a phone confirmed as disconnected', () => {
  const state = stage(dealt(['lantern', 'troll', 'slime']), 'lantern', ['rattle']);
  assert.equal(refused(state, 'pass', {}, {actor:asPlayer(state.currentPlayerId), allowDisconnectedPass:true}), 'FORBIDDEN');
  assert.equal(refused(state, 'pass', {}, {actor:HOST}), 'PLAYER_CONNECTED');
  const next = pass(state);
  assert.notEqual(next.currentPlayerId, state.currentPlayerId);
  assert.deepEqual([next.latestEvent.type, next.latestEvent.reason], ['passed', 'disconnected']);
  assert.equal(seat(next, 'lantern').hand.length, 1, 'the absent player keeps their cards');
  invariants(next);
});

test('a game saved as JSON and loaded again carries on exactly, receipts included', () => {
  for (const [mode, phase] of [['ffa', 'picking'], ['teams', 'picking'], ['ffa', 'playing'], ['teams', 'playing']]) {
    let state = phase === 'picking' ? pick(picking(6, {mode}), 'p3', 'moth') : dealt(cast(6), {mode});
    if (phase === 'playing') state = pass(pass(state));
    const copy = JSON.parse(JSON.stringify(state));
    assert.deepEqual(copy, state, 'the state is plain data');
    for (const viewer of [null, 'p1', 'p3']) assert.deepEqual(publicView(copy, viewer), publicView(state, viewer));
    const request = phase === 'picking' ? command(state, 'pick', {characterId:'ghost'}) : command(state, 'pass');
    const options = {randomInt:random(21), allowDisconnectedPass:true};
    const actor = phase === 'picking' ? asPlayer('p1') : HOST;
    assert.deepEqual(act(copy, actor, request, {...options, randomInt:random(21)}).state, act(state, actor, request, options).state);
    const old = state.receipts.at(-1);
    assert.ok(old, 'a receipt was kept');
    assert.equal(copy.receipts.at(-1).key, old.key);
  }
});

test('only the last 128 receipts are kept, so a room cannot grow without limit', () => {
  let state = picking(2);
  for (let count = 0; count < 140; count++) state = pick(state, 'p1', ALL_IDS[count % 12]);
  assert.equal(state.receipts.length, 128);
  assert.ok(JSON.stringify(state).length < 60000);
});
