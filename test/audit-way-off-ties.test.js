import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';

// Audit 30 November 2026 (real-screen review): with everyone equally far from
// the answer, the reveal said "3 players share the win! +100 pts each" and also
// "WAY OFF! Cy is out" (the slowest). A guess that is the closest of the round
// is never "the most wrong": it must not be eliminated, nor credited as a
// winner while being knocked out.
async function wayOff(t, names) {
  const server = spawn(process.execPath, ['server.js'], {env:{...process.env, PORT:'0', PUBLIC_URL:''}, stdio:['ignore', 'pipe', 'inherit']});
  t.after(() => server.kill());
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, key, data) => {
    const response = await fetch(origin + '/api/rooms' + path, {method:data === undefined ? 'GET' : 'POST',
      headers:{...(key && {'x-game-key':key}), 'content-type':'application/json'}, body:data === undefined ? undefined : JSON.stringify(data)});
    return {status:response.status, body:response.status === 204 ? undefined : await response.json()};
  };
  const {body:{code, host}} = await call('', undefined, {mode:'wayoff', format:'estimate', category:'mixed', count:5, seconds:0});
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await call(path + '/join', undefined, {name})).body.key);
  const state = async key => (await call(path, key ?? host)).body;
  const advance = async () => { const s = await state(); return call(path + '/advance', host, {game:s.game, phase:s.phase, index:s.index, lobbyVersion:s.lobbyVersion}); };
  const guess = async (i, option) => { const s = await state(); assert.equal((await call(path + '/answer', keys[i], {game:s.game, index:s.index, option})).status, 204); };
  const results = async () => { await advance(); const s = await state(); await call(path + '/estimate-reveal-skip', host, {game:s.game, index:s.index}); return state(); };
  await advance();
  return {state, guess, results, keys};
}

const pause = ms => new Promise(done => setTimeout(done, ms));

test('Way Off: when every guess is equally far, nobody is out and every winner stays in', async t => {
  const room = await wayOff(t, ['Ada', 'Bo', 'Cy']);
  for (let i = 0; i < 3; i++) { await room.guess(i, 50); await pause(20); }
  const s = await room.results();
  assert.equal(s.estimateGuesses.length, 3);
  assert.ok(s.estimateGuesses.every(row => row.won && row.points > 0), 'all three share the round');
  assert.deepEqual(s.wayOut, [], 'a shared closest guess is never the furthest guess');
  assert.equal(s.stillIn, 3);
  assert.equal(s.wayLevel, true, 'the TV can say why nobody went');
  for (const key of room.keys) assert.equal((await room.state(key)).out, false);
});

test('Way Off: the furthest guess still goes, but a large room never cuts a closest guess to fill its quota', async t => {
  // Eight players cut up to two a round. Seven identical guesses are all
  // closest; only the one far-off guess may go, whatever the answer times.
  const room = await wayOff(t, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
  for (let i = 0; i < 7; i++) { await room.guess(i, 50); await pause(10); }
  await room.guess(7, 999_000_000);
  const s = await room.results();
  assert.deepEqual(s.wayOut.map(row => row.name), ['H']);
  assert.equal(s.stillIn, 7);
  const out = new Set(s.wayOut.map(row => row.id));
  assert.ok(s.estimateGuesses.filter(row => row.won).every(row => !out.has(row.id)), 'no eliminated player is credited as a winner');
  assert.equal(s.wayLevel, undefined);
});
