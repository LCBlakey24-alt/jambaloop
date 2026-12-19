import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';

test('a full two-phone Grid Gambit supports captain control, ties, a waiting player and a same-room rematch', async t => {
  const server = spawn(process.execPath, ['server.js'], {
    env:{...process.env, PORT:'0', PUBLIC_URL:''}, stdio:['ignore','pipe','pipe'],
  });
  const streams = new AbortController();
  t.after(() => { streams.abort(); server.kill(); });
  const [output] = await Promise.race([
    once(server.stdout,'data'),
    once(server,'exit').then(([status]) => { throw Error('Grid server exited with ' + status); }),
  ]);
  const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  async function api(path, key, data, status = 200) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method:data === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      ...(data === undefined ? {} : {body:JSON.stringify(data)}),
    });
    assert.equal(response.status,status,path + ' ' + (response.ok ? '' : await response.clone().text()));
    if (status !== 204) return response.json();
  }
  const setup = {mode:'gridgambit', format:'choice', category:'mixed', count:36, seconds:0};
  await api('',undefined,{...setup,format:'estimate'},400);
  await api('',undefined,{...setup,afterDark:true},400);
  const {code, host} = await api('',undefined,setup,201);
  const path = '/' + code;
  const seats = [];
  for (const name of ['Captain','Opponent']) {
    const {key} = await api(path+'/join',undefined,{name},201);
    seats.push(key);
    const res = await fetch(origin+'/api/rooms'+path+'/live',{headers:{'x-game-key':key},signal:streams.signal});
    assert.equal(res.status,200);
    res.body.pipeTo(new WritableStream(),{signal:streams.signal}).catch(() => {});
  }
  const state = (key = host) => api(path,key);
  const move = (key, s, status = 204) => api(path+'/advance',key,{game:s.game,phase:s.phase,index:s.index},status);
  const submit = (key, s, data, status = 204) => api(path+'/party',key,{game:s.game,index:s.index,turn:s.party.turn,...data},status);
  const lobby = await state();
  assert.equal(lobby.total,36);
  assert.equal(lobby.connected,2);
  await move(seats[0],lobby);
  const {key:waiting} = await api(path+'/join',undefined,{name:'Next game'},201);
  assert.equal((await state(waiting)).phase,'waiting');
  assert.equal((await state(waiting)).party,undefined);
  const playerIds = await Promise.all(seats.map(async key => (await state(key)).player.id));
  let firstTurn;
  for (let i=0;i<36;i++) {
    const before = await state();
    assert.equal(before.phase,'grid-pick');
    assert.equal(before.index,i);
    const active = seats[playerIds.indexOf(before.party.active.id)];
    assert.ok(active);
    const other = seats.find(key => key!==active);
    const cell = before.party.board.flatMap(column => column.tiles).find(tile => !tile.used);
    const pick = {action:'pick',tile:cell.id};
    if (i===0) {
      firstTurn = {game:before.game,index:before.index,turn:before.party.turn,...pick};
      await submit(waiting,before,pick,403);
      await submit(host,before,pick,403);
      await submit(other,before,pick,403);
      await move(seats[0],before,409);
    }
    await submit(active,before,pick);
    const question = await state();
    assert.equal(question.phase,'grid-question');
    assert.deepEqual((await state(active)).party.question,question.party.question);
    // The onlooker gets the question to play along, never the key.
    assert.deepEqual((await state(other)).party.question,question.party.question);
    assert.equal((await state(other)).party.canGuess,true);
    assert.equal(question.party.question.correct,undefined);
    assert.equal(question.party.result,undefined);
    // Host-acknowledged passes make a deterministic tied final regardless of which facts are drawn.
    await submit(host,question,{action:'skip',tile:cell.id,confirm:true});
    const revealed = await state();
    assert.equal(revealed.party.result.points,0);
    assert.equal(revealed.party.result.skipped,true);
    assert.ok(Number.isInteger(revealed.party.result.correct));
    await move(seats[0],revealed);
  }
  const result = await state();
  assert.equal(result.phase,'finished');
  assert.equal(result.players.length,2);
  assert.equal(result.party.remaining,0);
  for (const key of seats) assert.equal((await state(key)).rank,1);
  await api(path+'/rematch',seats[1],{sameGame:true,game:result.game},403);
  await api(path+'/rematch',seats[0],{sameGame:true,game:result.game},204);
  const rematch = await state();
  assert.equal(rematch.game,lobby.game+1);
  assert.equal(rematch.phase,'lobby');
  assert.equal(rematch.playerCount,3);
  assert.equal((await state(waiting)).player.name,'Next game');
  await move(host,rematch);
  assert.equal((await state()).party.remaining,36);
  await api(path+'/party',seats[0],firstTurn,409);
});
