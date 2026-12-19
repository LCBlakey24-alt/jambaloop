import assert from 'node:assert/strict';
import {test} from 'node:test';
import {startCardTable, submitCardTable, passCardTable, publicCardTable, cardTableRanks} from '../card-table-room.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

function fixture(mode, {picking = false} = {}) {
  const room = {mode, game:1, host:'private-tv-key', captain:'private-player-one',
    playStyle:'individual', players:new Map([
      ['private-player-one',{id:'p1',name:'Alex',score:0}],
      ['private-player-two',{id:'p2',name:'Sam',score:0}],
    ]), waiting:new Map([['private-waiting',{id:'p3',name:'Next round'}]]),
    lastSeen:new Map([['private-player-one',Date.now()], ['private-player-two',Date.now()]]),
    // The TV is connected: only it may pass (the captain covers only a TV that has gone, stuck-rooms-cover.test.js).
    liveConnections:new Map([['private-tv-key', {destroyed:false, writableEnded:false}]]), publications:0};
  const publish = r => {r.publications++;};
  const options = {trustedRandomInt:() => 0, gameId:`match-${mode}`};
  startCardTable(room, publish, options);
  let sequence = 0;
  const command = (type, extra = {}) => ({game:room.game, gameId:room.cardTable.gameId,
    turnId:room.cardTable.turnId, revision:room.cardTable.revision, actionId:`adapter-${++sequence}`, type, ...extra});
  // Relic Riot opens with its pick phase; these shared tests begin once the TV has dealt the characters.
  if (mode === 'relicriot' && !picking) assert.equal(submitCardTable(room, room.host, command('deal'), publish, options)[0], 204);
  const activeKey = () => [...room.players].find(([,player]) => player.id === room.cardTable.currentPlayerId)[0];
  const disconnect = () => room.lastSeen.set(activeKey(), Date.now() - reconnectWindow - 1);
  return {room,publish,options,command,activeKey,disconnect};
}

for (const mode of ['colourcircuit','relicriot']) {
  test(`${mode} adapter projects only the authenticated owner’s hand and legal card IDs`, () => {
    const {room,activeKey} = fixture(mode);
    const host = publicCardTable(room, room.host);
    assert.equal(host.hand?.length ?? 0, 0);
    assert.deepEqual(host.legalCardIds, []);
    assert.equal(host.mode, mode);
    assert.equal(publicCardTable(room, 'private-waiting'), undefined);
    assert.equal(publicCardTable(room, 'stranger'), undefined);
    for (const [key,owner] of room.players) {
      const view = publicCardTable(room,key);
      const held = new Set(view.hand.map(card => card.id));
      assert.ok(view.legalCardIds.every(id => held.has(id)));
      if (key !== activeKey()) assert.deepEqual(view.legalCardIds, []);
      for (const player of room.cardTable.players) if (player.id !== owner.id) {
        for (const hidden of player.hand) assert.ok(!JSON.stringify(view).includes(`"${hidden.id ?? hidden}"`));
      }
      assert.equal(view.players.some(player => player.hand || player.deck || player.discard), false);
      assert.doesNotMatch(JSON.stringify(view), /private-player|private-tv|private-waiting/);
      view.hand[0].label = 'changed';
      view.players[0].name = 'changed';
      assert.notEqual(publicCardTable(room,key).hand[0].label, 'changed');
      assert.notEqual(room.cardTable.players[0].name, 'changed');
    }
    assert.equal(cardTableRanks(room).size, 0);
  });

  test(`${mode} adapter requires TV confirmation and expired disconnect grace; a pass retry never republishes`, () => {
    const {room,publish,options,command,activeKey,disconnect} = fixture(mode);
    const body = command('pass', {confirm:true});
    const before = structuredClone(room.cardTable);
    assert.equal(passCardTable(room,room.host,body,publish,options)[0],409);
    assert.equal(publicCardTable(room,room.host).canPass,false);
    assert.deepEqual(room.cardTable,before);
    disconnect();
    assert.equal(publicCardTable(room,room.host).canPass,true);
    assert.ok(publicCardTable(room,room.host).passWarning);
    for (const key of [room.captain,'private-player-two','stranger','private-waiting']) {
      assert.equal(passCardTable(room,key,body,publish,options)[0],403);
    }
    assert.equal(passCardTable(room,room.host,{...body,confirm:false},publish,options)[0],400);
    assert.equal(passCardTable(room,room.host,{...body,game:0},publish,options)[0],409);
    assert.equal(submitCardTable(room,activeKey(),body,publish,options)[0],400);
    assert.equal(passCardTable(room,room.host,body,publish,options)[0],204);
    assert.equal(room.cardTable.revision,before.revision+1);
    assert.equal(room.cardTable.turnNumber,before.turnNumber+1);
    const after = structuredClone(room.cardTable), published = room.publications;
    for (const key of room.players.keys()) room.lastSeen.set(key,Date.now());
    assert.equal(passCardTable(room,room.host,body,publish,options)[0],204);
    assert.deepEqual(room.cardTable,after);
    assert.equal(room.publications,published);
  });

  test(`${mode} adapter treats an open live connection as connected despite an old polling timestamp`, () => {
    const {room,publish,options,command,activeKey,disconnect} = fixture(mode);
    disconnect();
    room.liveConnections.set(activeKey(),{destroyed:false,writableEnded:false});
    assert.equal(publicCardTable(room,room.host).activeConnected,true);
    assert.equal(publicCardTable(room,room.host).canPass,false);
    assert.equal(passCardTable(room,room.host,command('pass',{confirm:true}),publish,options)[0],409);
  });

  test(`${mode} adapter rejects stale game/turn data and preserves exact state when encoded`, () => {
    const {room,publish,options,command,activeKey,disconnect} = fixture(mode);
    disconnect();
    const body = command('pass',{confirm:true});
    assert.equal(passCardTable(room,room.host,body,publish,options)[0],204);
    assert.equal(passCardTable(room,room.host,{...body,actionId:'stale'},publish,options)[0],409);
    const encoded = encodeRoom(room);
    assert.deepEqual(encoded.skipped,[]);
    const restored = decodeRoom(JSON.parse(JSON.stringify(encoded.data)),encoded.images);
    restored.liveConnections = new Map();
    assert.deepEqual(restored.cardTable,room.cardTable);
    const published = restored.publications;
    assert.equal(passCardTable(restored,restored.host,body,publish,options)[0],204);
    assert.equal(restored.publications,published);
    assert.equal(submitCardTable(room,activeKey(),command('advance'),publish,options)[0],400);
  });
}

test('Colour Circuit adapter passes an already-drawn turn without drawing twice or playing its card', () => {
  const {room,publish,options,command,activeKey,disconnect} = fixture('colourcircuit');
  const table = room.cardTable;
  const matchingIndex = table.deck.findIndex(card => card.colour === table.activeColour);
  assert.ok(matchingIndex >= 0);
  const drawnCard = table.deck.splice(matchingIndex,1)[0];
  table.deck.push(drawnCard);
  const player = table.players[table.activeIndex];
  const countBefore = player.hand.length, key = activeKey();
  assert.equal(submitCardTable(room,key,command('draw'),publish,options)[0],204);
  assert.equal(room.cardTable.drawnCardId,drawnCard.id);
  const pileSize = room.cardTable.deck.length;
  disconnect();
  assert.equal(passCardTable(room,room.host,command('pass',{confirm:true}),publish,options)[0],204);
  assert.equal(room.cardTable.players.find(player => player.id === table.currentPlayerId).hand.length,countBefore+1);
  assert.equal(room.cardTable.deck.length,pileSize);
  assert.notEqual(room.cardTable.discard.at(-1).id,drawnCard.id);
  assert.equal(room.cardTable.latestEvent.keptDrawnCard,true);
});

test('Relic Riot disconnected passes still complete a lap and apply the announced storm', () => {
  const {room,publish,options,command,disconnect} = fixture('relicriot');
  room.cardTable.round = 8;
  room.cardTable.lapTurns = room.cardTable.lapLength - 1;
  disconnect();
  assert.equal(passCardTable(room,room.host,command('pass',{confirm:true}),publish,options)[0],204);
  assert.equal(room.cardTable.round,9);
  assert.ok(room.cardTable.players.every(player => player.health===11));
  assert.ok(room.cardTable.log.some(event => event.type==='storm' && event.damage===1));
});

test('Relic Riot adapter: the pick phase shows the cast and wishes but no cards, and only the TV or the captain may deal', () => {
  const {room,publish,options,command} = fixture('relicriot', {picking:true});
  assert.equal(room.phase, 'card-table');
  assert.equal(room.cardTable.phase, 'picking');
  for (const key of [room.host, ...room.players.keys()]) {
    const view = publicCardTable(room, key);
    assert.equal(view.phase, 'picking');
    assert.deepEqual([view.hand, view.legalCardIds, view.activeConnected, view.canPass], [[], [], true, false]);
    assert.equal(view.characters.length, 12);
    assert.equal(view.canDeal, key === room.host || key === room.captain);
    assert.doesNotMatch(JSON.stringify(view), /private-player|private-tv|private-waiting|-rattle-|"deck"|"receipts"/);
  }
  assert.equal(publicCardTable(room, 'private-waiting'), undefined);
  assert.deepEqual(submitCardTable(room, 'private-player-two', command('pick', {characterId:'moth'}), publish, options), [204]);
  assert.equal(submitCardTable(room, 'private-player-two', command('pick', {characterId:'dragon'}), publish, options)[0], 400);
  assert.equal(submitCardTable(room, room.host, command('pick', {characterId:'moth'}), publish, options)[0], 403, 'the TV has no character of its own');
  assert.equal(submitCardTable(room, 'stranger', command('pick', {characterId:'moth'}), publish, options)[0], 403);
  assert.equal(submitCardTable(room, 'private-waiting', command('deal'), publish, options)[0], 403);
  assert.equal(submitCardTable(room, 'private-player-two', command('deal'), publish, options)[0], 403, 'a player who is not the captain cannot deal');
  assert.equal(passCardTable(room, room.host, command('pass', {confirm:true}), publish, options)[0], 400, 'nothing to pass while choosing');
  assert.deepEqual(publicCardTable(room, room.host).players.map(player => [player.id, player.ready, player.wantId]), [['p1', false, null], ['p2', true, 'moth']]);
  assert.equal(publicCardTable(room, 'private-player-two').pickedId, 'moth');
  // The captain's phone goes quiet: the TV can see who the pick is waiting for.
  room.lastSeen.set('private-player-one', Date.now() - reconnectWindow - 1);
  assert.deepEqual(publicCardTable(room, room.host).awayIds, ['p1']);
  // A sealed copy taken mid-pick restores the wishes, and the game carries on.
  const encoded = encodeRoom(room);
  assert.deepEqual(encoded.skipped, []);
  const restored = decodeRoom(JSON.parse(JSON.stringify(encoded.data)), encoded.images);
  restored.liveConnections = new Map();
  assert.deepEqual(restored.cardTable, room.cardTable);
  const body = command('deal');
  assert.deepEqual(submitCardTable(restored, restored.captain, body, publish, options), [204], 'the captain deals from a phone');
  assert.equal(restored.cardTable.phase, 'playing');
  assert.equal(restored.cardTable.players.find(player => player.id === 'p2').characterId, 'moth');
  assert.equal(submitCardTable(restored, restored.host, {...body, actionId:'second-deal'}, publish, options)[0], 409, 'the characters cannot be dealt twice');
  const published = restored.publications;
  assert.deepEqual(submitCardTable(restored, restored.captain, body, publish, options), [204], 'a retried deal is answered quietly');
  assert.equal(restored.publications, published);
});

test('Relic Riot adapter: the cards are dealt when the last phone has chosen, and the room setting picks the battle', () => {
  const {room,publish,options,command} = fixture('relicriot', {picking:true});
  assert.equal(room.cardTable.mode, 'ffa');
  assert.equal(submitCardTable(room, 'private-player-one', command('pick', {characterId:'ghost'}), publish, options)[0], 204);
  assert.equal(submitCardTable(room, 'private-player-two', command('pick', {characterId:null}), publish, options)[0], 204);
  assert.equal(room.cardTable.phase, 'playing');
  const view = publicCardTable(room, 'private-player-one');
  assert.equal(view.players.find(player => player.id === 'p1').hero.name, 'Whoops');
  assert.ok(view.hand.length >= 3 && view.hand.every(card => card.id.startsWith('ghost-')));
  const teams = fixture('colourcircuit').room;
  Object.assign(teams, {mode:'relicriot', relicBattle:'teams', cardTable:undefined});
  startCardTable(teams, publish, options);
  assert.equal(teams.cardTable.mode, 'teams');
  assert.equal(publicCardTable(teams, teams.host).battle, 'teams');
  teams.relicBattle = 'anything-else';
  startCardTable(teams, publish, options);
  assert.equal(teams.cardTable.mode, 'ffa', 'an unknown setting falls back to the free-for-all');
});

test('Relic Riot adapter: 2–12 seats, and a rematch remembers each player’s last character only as a highlight', () => {
  const room = {mode:'relicriot', game:1, host:'tv', captain:'k1', playStyle:'individual', waiting:new Map(), lastSeen:new Map(), liveConnections:new Map(),
    players:new Map(Array.from({length:12}, (_, index) => [`k${index + 1}`, {id:`p${index + 1}`, name:`Player ${index + 1}`, score:0}]))};
  const publish = () => {};
  startCardTable(room, publish, {gameId:'big'});
  assert.equal(room.cardTable.players.length, 12);
  const deal = {game:1, gameId:'big', turnId:room.cardTable.turnId, revision:room.cardTable.revision, actionId:'deal-1', type:'deal'};
  assert.deepEqual(submitCardTable(room, 'tv', deal, publish), [204]);
  assert.equal(new Set(room.cardTable.players.map(player => player.characterId)).size, 12, 'all twelve characters are in the game');
  const was = new Map(room.cardTable.players.map(player => [player.id, player.characterId]));
  room.game = 2;
  startCardTable(room, publish, {gameId:'again'});
  assert.equal(room.cardTable.phase, 'picking', 'a rematch lets everyone choose again');
  for (const [key, player] of room.players) {
    const view = publicCardTable(room, key);
    assert.equal(view.lastCharacterId, was.get(player.id));
    assert.equal(view.pickedId, null);
  }
  assert.equal(publicCardTable(room, 'tv').lastCharacterId, null);
  // A thirteenth player no longer overflows the table: the group plays twelve crews (test/table-crews.test.js).
  room.players.set('k13', {id:'p13', name:'Thirteenth', score:0});
  startCardTable(room, publish, {gameId:'thirteen'});
  assert.equal(room.cardTable.players.length, 12);
  assert.equal(room.tableCrews.list.reduce((sum, crew) => sum + crew.members.length, 0), 13);
  for (let index = 14; index <= 31; index++) room.players.set(`k${index}`, {id:`p${index}`, name:`Player ${index}`, score:0});
  assert.throws(() => startCardTable(room, publish, {gameId:'thirty-one'}), TypeError, 'thirty is the limit');
  room.players = new Map([['k1', room.players.get('k1')]]);
  assert.throws(() => startCardTable(room, publish, {gameId:'one'}), TypeError);
});
