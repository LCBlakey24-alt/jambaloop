import assert from 'node:assert/strict';
import {test} from 'node:test';
import {startCardTable, submitCardTable, passCardTable, publicCardTable, cardTableRanks} from '../card-table-room.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

function fixture(mode) {
  const room = {mode, game:1, host:'private-tv-key', captain:'private-player-one',
    playStyle:'individual', players:new Map([
      ['private-player-one',{id:'p1',name:'Alex',score:0}],
      ['private-player-two',{id:'p2',name:'Sam',score:0}],
    ]), waiting:new Map([['private-waiting',{id:'p3',name:'Next round'}]]),
    lastSeen:new Map([['private-player-one',Date.now()], ['private-player-two',Date.now()]]),
    liveConnections:new Map(), publications:0};
  const publish = r => {r.publications++;};
  const options = {trustedRandomInt:() => 0, gameId:`match-${mode}`};
  startCardTable(room, publish, options);
  let sequence = 0;
  const command = (type, extra = {}) => ({game:room.game, gameId:room.cardTable.gameId,
    turnId:room.cardTable.turnId, revision:room.cardTable.revision, actionId:`adapter-${++sequence}`, type, ...extra});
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
        for (const hidden of player.hand) assert.ok(!JSON.stringify(view).includes(`"${hidden.id}"`));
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
  room.cardTable.activeIndex = room.cardTable.players.length - 1;
  room.cardTable.currentPlayerId = room.cardTable.players.at(-1).id;
  disconnect();
  assert.equal(passCardTable(room,room.host,command('pass',{confirm:true}),publish,options)[0],204);
  assert.equal(room.cardTable.round,9);
  assert.ok(room.cardTable.players.every(player => player.health===11));
  assert.ok(room.cardTable.log.some(event => event.type==='storm' && event.damage===1));
});
