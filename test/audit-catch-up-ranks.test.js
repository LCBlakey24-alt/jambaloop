import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

// Audit 30 November 2026: Catch Up is won by a side. Its finished screen,
// each phone's place and Game Night stars must all name the same winners,
// even when someone on the losing side answered the most questions.
const secret = 'catch-up-rank-audit-test-key-2026';
const sealKey = sealingKey(secret);

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret,
    ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''}, stdio:['ignore', 'pipe', 'inherit']});
  const [line] = await once(child.stdout, 'data');
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
  const stop = async () => { if (child.exitCode === null) { const exited = once(child, 'exit'); child.kill('SIGTERM'); await exited; } };
  t.after(stop);
  const api = async (path, key, body) => {
    const response = await fetch(origin + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
      headers:{'content-type':'application/json', ...(key && {'x-game-key':key})}, ...(body === undefined ? {} : {body:JSON.stringify(body)})});
    return {status:response.status, body:response.status === 204 ? undefined : await response.json()};
  };
  return {api, stop};
}

test('Catch Up final places follow the winning side, not the top individual scorer', async t => {
  const source = await startServer(t);
  const {body:{code, host}} = await source.api('', undefined, {mode:'catchup', category:'mixed', format:'choice', count:1, seconds:0});
  const path = '/' + code;
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy', 'Di']) keys.push((await source.api(path + '/join', undefined, {name})).body.key);
  const lobby = (await source.api(path, host)).body;
  assert.equal((await source.api(path + '/advance', host, {game:lobby.game, phase:'lobby', index:0, lobbyVersion:lobby.lobbyVersion})).status, 204);
  const sealed = (await source.api(path + '/keep', host)).body;
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  const [winners, losers] = room.party.sides.map(side => side.keys);
  // Level on rounds; side 0 wins on right answers. One loser carried their side.
  Object.assign(room.party, {leg:3, wins:[1, 1], right:[9, 8], wrong:[0, 0], result:{round:1, target:4, chase:5, caught:true, winner:0}});
  room.phase = 'finished';
  const scores = new Map([[winners[0], 260], [winners[1], 240], [losers[0], 900], [losers[1], 100]]);
  for (const [key, score] of scores) room.players.get(key).score = score;
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t);
  assert.equal((await server.api('/restore', host, {room:prepared.room, faces:prepared.faces})).status, 201);

  const tv = (await server.api(path, host)).body;
  assert.equal(tv.party.champion, 0);
  const idOf = key => room.players.get(key).id;
  const rankOf = new Map(tv.players.map(row => [row.id, row.rank]));
  for (const key of winners) {
    assert.equal(rankOf.get(idOf(key)), 1, 'winning side shares first on the TV');
    assert.equal((await server.api(path, key)).body.rank, 1, 'and on the phone');
  }
  for (const key of losers) {
    assert.equal(rankOf.get(idOf(key)), 2, 'losing side shares second, whatever its points');
    assert.equal((await server.api(path, key)).body.rank, 2);
  }
  assert.deepEqual(tv.players.slice(0, 2).map(row => row.id).sort(), winners.map(idOf).sort(), 'the TV lists the champions first');
});
