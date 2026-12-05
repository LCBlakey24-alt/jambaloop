import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createDeck} from '../bank-game.js';
import {advanceBank, passBank, publicBank, startBank, submitBank} from '../bank-room.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

function ordered(prefix, jokerCount = 2) {
  const cards = createDeck({jokerCount});
  const selected = prefix.map(id => cards.find(card => card.id === id));
  return () => structuredClone([...selected, ...cards.filter(card => !prefix.includes(card.id))]);
}

function fixture(prefix = ['clubs-2', 'hearts-4', 'spades-6']) {
  const room = {mode:'bank', game:1, host:'private-tv-key', captain:'private-player-one',
    playStyle:'individual', bankTarget:20, bankJokerCount:2, players:new Map([
      ['private-player-one', {id:'p1', name:'Alex', score:0}],
      ['private-player-two', {id:'p2', name:'Sam', score:0}],
    ]), waiting:new Map([['private-waiting', {id:'p3', name:'Next game'}]]),
    lastSeen:new Map([['private-player-one', Date.now()], ['private-player-two', Date.now()]]),
    // The TV is connected: only it may pass (the captain covers only a TV that has gone, stuck-rooms-cover.test.js).
    liveConnections:new Map([['private-tv-key', {destroyed:false, writableEnded:false}]]), publications:0};
  const publish = r => { r.publications++; };
  const deckFactory = ordered(prefix);
  // Seats are shuffled in play; these scenarios pin Alex to the opening seat.
  startBank(room, publish, {deckFactory, gameId:'match-1', seatRandomInt:max => max - 1});
  let sequence = 0;
  const command = (type, extra = {}) => ({game:room.game, gameId:room.bank.gameId, turnId:room.bank.turnId,
    revision:room.bank.revision, actionId:'request-' + (++sequence), type, ...extra});
  const submit = (type, extra = {}, key = room.captain) => submitBank(room, key, command(type, extra), publish);
  const disconnect = () => room.lastSeen.set('private-player-one', Date.now() - reconnectWindow - 1);
  return {room, publish, deckFactory, command, submit, disconnect};
}

test('Bank projections expose the public card and action permissions, never deck, receipts or session keys', () => {
  const {room} = fixture();
  const host = publicBank(room, room.host);
  assert.deepEqual(host.availableActions, []);
  assert.equal(host.currentCard.label, '2 of clubs');
  assert.deepEqual(publicBank(room, room.captain).availableActions, ['replace', 'keep', 'higher', 'lower']);
  assert.deepEqual(publicBank(room, 'private-player-two').availableActions, []);
  assert.equal(publicBank(room, 'private-waiting'), undefined);
  assert.equal(publicBank(room, 'stranger'), undefined);
  for (const key of [room.host, room.captain, 'private-player-two']) {
    const projection = publicBank(room, key);
    const json = JSON.stringify(projection);
    for (const field of ['deck', 'cursor', 'receipts', 'activeIndex']) assert.equal(projection[field], undefined);
    assert.doesNotMatch(json, /private-|hearts-4|spades-6/);
  }
  host.players[0].bank = 999;
  assert.equal(room.bank.players[0].bank, 0);
});

test('Bank uses authenticated active players and ignores a client-supplied actor or deck', () => {
  const {room, publish, command, submit} = fixture();
  const before = structuredClone(room.bank);
  const body = command('predict', {direction:'higher', playerId:'p1', role:'host', deck:[]});
  for (const key of [undefined, room.host, 'stranger', 'private-waiting', 'private-player-two']) {
    assert.equal(submitBank(room, key, body, publish)[0], 403);
    assert.deepEqual(room.bank, before);
  }
  assert.equal(submitBank(room, room.captain, body, publish)[0], 204);
  assert.equal(room.bank.currentCard.id, 'hearts-4');
  assert.equal(room.bank.run, 1);
  assert.equal(submit('pass')[0], 400);
  assert.equal(submit('advance')[0], 400);
});

test('Bank result progression permits captain or TV only and builds a fresh full deck', () => {
  const {room, publish, submit, deckFactory} = fixture();
  assert.equal(advanceBank(room, room.host, publish)[0], 409);
  submit('predict', {direction:'higher'});
  submit('bank');
  assert.equal(room.phase, 'bank-result');
  assert.equal(publicBank(room, room.host).canAdvance, true);
  assert.equal(publicBank(room, room.captain).canAdvance, true);
  assert.equal(publicBank(room, 'private-player-two').canAdvance, false);
  assert.equal(advanceBank(room, 'private-player-two', publish)[0], 403);
  assert.equal(advanceBank(room, room.captain, publish, {deckFactory})[0], 204);
  assert.equal(room.phase, 'bank-turn');
  assert.equal(room.index, 1);
  assert.equal(room.bank.currentPlayerId, 'p2');
  assert.equal(room.bank.cursor, 1);
  assert.equal(room.bank.deck.length, 54);
  assert.equal(room.bank.players[0].bank, 1);
});

test('Bank rejects stale requests and reused IDs; successful retries never republish or draw', () => {
  const {room, publish, command} = fixture();
  const body = command('predict', {direction:'higher'});
  assert.equal(submitBank(room, room.captain, body, publish)[0], 204);
  const after = structuredClone(room.bank), published = room.publications;
  assert.equal(submitBank(room, room.captain, body, publish)[0], 204);
  assert.deepEqual(room.bank, after);
  assert.equal(room.publications, published);
  assert.equal(submitBank(room, room.captain, {...body, actionId:'late'}, publish)[0], 409);
  assert.equal(submitBank(room, room.captain, {...body, direction:'lower'}, publish)[0], 409);
  assert.equal(submitBank(room, room.captain, {...command('bank'), game:0}, publish)[0], 409);
});

test('a disconnected Bank turn stays intact through grace and only TV can confirm its pass afterward', () => {
  const {room, publish, command, submit, disconnect} = fixture();
  room.bank.players[0].bank = 9;
  submit('predict', {direction:'higher'});
  const body = command('pass', {confirm:true});
  assert.equal(publicBank(room, room.host).canPass, false);
  assert.equal(passBank(room, room.host, body, publish)[0], 409);
  disconnect();
  assert.equal(publicBank(room, room.host).canPass, true);
  assert.equal(publicBank(room, room.captain).canPass, false);
  assert.match(publicBank(room, room.host).passWarning, /lose 1 run points and keep 9 banked/);
  for (const key of [room.captain, 'private-player-two', 'stranger']) assert.equal(passBank(room, key, body, publish)[0], 403);
  assert.equal(passBank(room, room.host, {...body, confirm:false}, publish)[0], 400);
  const cursor = room.bank.cursor;
  assert.equal(passBank(room, room.host, body, publish)[0], 204);
  assert.equal(room.bank.cursor, cursor, 'recovery does not draw another card');
  assert.equal(room.bank.run, 0);
  assert.equal(room.bank.players[0].bank, 9);
  assert.deepEqual(room.bank.latestEvent, {type:'passed', playerId:'p1', card:{id:'hearts-4', rank:4, suit:'hearts', label:'4 of hearts'},
    runLost:1, bankLost:0, bank:9, reason:'disconnected'});
  const published = room.publications;
  room.lastSeen.set(room.captain, Date.now());
  assert.equal(passBank(room, room.host, body, publish)[0], 204, 'retry remains acknowledged after the phone reconnects');
  assert.equal(room.publications, published);
});

test('an open live connection prevents a Bank pass even when its last polling timestamp is old', () => {
  const {room, publish, command, disconnect} = fixture();
  disconnect();
  room.liveConnections.set(room.captain, {destroyed:false, writableEnded:false});
  assert.equal(publicBank(room, room.host).canPass, false);
  assert.equal(passBank(room, room.host, command('pass', {confirm:true}), publish)[0], 409);
});

test('passing an unresolved opening Joker applies its visible penalty without a free replacement', () => {
  const {room, publish, command, disconnect} = fixture(['joker-1', 'clubs-7']);
  room.bank.players[0].bank = 13;
  disconnect();
  assert.match(publicBank(room, room.host).passWarning, /opening Joker.*erases all 13 banked/);
  assert.equal(passBank(room, room.host, command('pass', {confirm:true}), publish)[0], 204);
  assert.equal(room.bank.players[0].bank, 0);
  assert.equal(room.bank.cursor, 1);
  assert.equal(room.bank.latestEvent.type, 'joker');
  assert.equal(room.bank.latestEvent.reason, 'disconnected');
  assert.equal(room.bank.latestEvent.bankLost, 13);
});

test('the rules engine cannot pass a connected turn by default, even for a trusted host', () => {
  const {room, command} = fixture();
  const result = act(room.bank, {role:'host'}, command('pass'));
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'PLAYER_CONNECTED');
  assert.equal(result.state, room.bank);
});

test('Bank finishes on combined score and publishes no quiz awards or fabricated answer statistics', () => {
  const {room, submit} = fixture(['clubs-1', 'clubs-2', 'clubs-3', 'clubs-4', 'clubs-5', 'clubs-6']);
  room.bank.players[0].bank = 15;
  for (let i = 0; i < 5; i++) assert.equal(submit('predict', {direction:'higher'})[0], 204);
  assert.equal(room.phase, 'finished');
  assert.equal(room.players.get(room.captain).score, 20);
  assert.equal(room.players.get('private-player-two').score, 0);
  assert.equal(room.bank.players[0].bank, 15);
  assert.equal(room.bank.run, 5);
  assert.equal(room.bank.winnerId, 'p1');
  assert.deepEqual(room.awards, []);
  assert.equal(room.players.get(room.captain).wins, undefined);
  assert.ok(room.ceremony.starts);
});

test('Bank handover encodes every private field and preserves retry guards and the next card', () => {
  const {room, publish, command} = fixture();
  const body = command('predict', {direction:'higher'});
  submitBank(room, room.captain, body, publish);
  const encoded = encodeRoom(room);
  assert.deepEqual(encoded.skipped, []);
  const restored = decodeRoom(JSON.parse(JSON.stringify(encoded.data)), encoded.images);
  restored.liveConnections = new Map();
  assert.deepEqual(restored.bank, room.bank);
  const published = restored.publications;
  assert.equal(submitBank(restored, restored.captain, body, publish)[0], 204);
  assert.equal(restored.publications, published);
  assert.equal(submitBank(restored, restored.captain, {...body, actionId:'after-restore', revision:restored.bank.revision}, publish)[0], 204);
  assert.equal(restored.bank.currentCard.id, 'spades-6');
  assert.equal(restored.bank.run, 2);
});
