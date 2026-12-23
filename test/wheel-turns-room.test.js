// Spin the Wheel's turns on a real server (owner, 22 December 2026): everyone gets a spin, only the spinner can spin,
// somebody holding the controls can cover after a wait, and the result is held up before the question.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { makeRoom, roomOn, startServer, until } from './fair-absent-helpers.js';

const secret = 'wheel-turns-test-only-secret-000000000000000000';
const slow = { WHEEL_COVER_MS: '60000', WHEEL_SPIN_MS: '250', WHEEL_HOLD_MS: '350', WHEEL_CREW_MS: '900' };
const settings = { mode: 'wheel', category: 'mixed', count: 5, seconds: 0, autoReveal: false, format: 'choice' };
/** A started game, with every phone (and the TV) connected unless `away`. */
async function begin(server, names, { away = false, ...extra } = {}) {
  const g = await makeRoom(server, { ...settings, ...extra }, names);
  g.lives = away ? [] : [g.host, ...g.keys].map(key => g.live(key));
  await Promise.all(g.lives.map(live => live.ready));
  assert.equal((await g.press()).status, 204);
  g.leave = () => g.lives.forEach(live => live.close());
  return g;
}
const crowd = count => Array.from({ length: count }, (_, seat) => 'Player ' + (seat + 1));

const spin = (g, key, at, speed) => g.post('/roll', key, { game: at.game, index: at.index, speed });
const views = g => Promise.all(g.keys.map(key => g.state(key)));
/** Which keys are asked to spin now, from what each phone itself is told. */
const spinners = async g => (await views(g)).flatMap((state, seat) => state.wheelTurn?.mine === 'now' ? [g.keys[seat]] : []);
const phase = (g, wanted) => until(async () => { const at = await g.state(); return at.phase === wanted && at; }, wanted);
async function toNextReady(g) {
  for (let tries = 0; tries < 12; tries++) {
    const at = await g.state();
    if (['ready', 'finished'].includes(at.phase)) return at;
    await g.press(g.host, at);
    await pause(20);
  }
  assert.fail('never reached the next spin');
}

describe('Spin the Wheel turns on a real server', () => {
  let server;
  before(async () => { server = await startServer(slow); });
  after(() => server.stop());

  test('seven players and five questions: seven questions, and every player spins once', async () => {
    const g = await begin(server, crowd(7));
    const seen = [];
    for (let round = 0; round < 7; round++) {
      const at = await toNextReady(g);
      assert.deepEqual([at.phase, at.index, at.total], ['ready', round, 7]);
      const [key, ...others] = await spinners(g);
      assert.equal(others.length, 0, 'one at a time');
      seen.push(key);
      assert.equal((await spin(g, key, at, 1.5)).status, 204);
      await phase(g, 'question');
    }
    assert.equal(new Set(seen).size, 7);
    g.leave();
  });

  test('only the spinner may spin: others, the captain, the TV and nonsense are refused; the public turn names no key', async () => {
    const g = await begin(server, ['Ada', 'Bo', 'Cy']);
    const at = await g.state();
    const [key] = await spinners(g);
    for (const other of [g.host, ...g.keys.filter(entry => entry !== key)]) {
      const refused = await spin(g, other, at, 1.5);
      assert.equal(refused.status, 403);
      assert.match(refused.body.error, /turn to spin/);
    }
    assert.equal((await spin(g, key, at, 0.05)).status, 400, 'a nudge is not a spin');
    assert.equal((await spin(g, key, at, 'fast')).status, 400);
    assert.equal((await g.state()).phase, 'ready');
    const views = await Promise.all([g.host, ...g.keys].map(entry => g.state(entry)));
    for (const view of views) for (const entry of [g.host, ...g.keys]) assert.ok(!JSON.stringify(view.wheelTurn).includes(entry));
    assert.ok(views.every(view => !view.wheelTurn.cover), 'nobody may cover yet');
    // A claim of a thousand turns a second is only the hardest flick, and it cannot choose the topic.
    assert.equal((await spin(g, key, at, -1000)).status, 204);
    const { motion } = await g.state();
    assert.deepEqual([motion.force, motion.direction], [1, -1]);
    assert.equal(motion.lands - motion.starts, 250);
    assert.equal(motion.ends - motion.lands, 350, 'the result is held up before the question');
    const asked = await phase(g, 'question');
    assert.ok(asked.now >= motion.ends);
    g.leave();
  });

  test('with nobody’s phone connected the wheel still names someone, and the TV can spin for them without the long wait', async () => {
    const g = await begin(server, ['Ada', 'Bo', 'Cy'], { away: true });
    assert.equal((await g.state()).wheelTurn.size, 1);
    // A phone counts as away 18 seconds after its last request (room-presence.js); the usual cover here takes a minute.
    const at = await until(async () => { const now = await g.state(); return now.wheelTurn.cover && now; }, 'the cover', 25_000);
    assert.equal(at.wheelTurn.away, true);
    assert.equal((await spin(g, g.host, at)).status, 204);
    await phase(g, 'question');
  });

  test('forty players: crews spin together, everyone once in twelve questions, and a slow crew is not waited for', async () => {
    const g = await begin(server, crowd(40));
    const seen = new Map();
    for (let round = 0; round < 12; round++) {
      const at = await toNextReady(g);
      assert.deepEqual([at.index, at.total], [round, 12]);
      const crew = await spinners(g);
      assert.ok(crew.length === 3 || crew.length === 4, 'crew of ' + crew.length);
      for (const key of crew) seen.set(key, (seen.get(key) ?? 0) + 1);
      const flicking = round ? crew : crew.slice(0, 1);
      for (const [turn, key] of flicking.entries()) {
        assert.equal((await spin(g, key, at, 0.8)).status, 204);
        if (turn < crew.length - 1) assert.equal((await g.state()).phase, 'ready', 'waits for the crew');
      }
      if (!round) {
        const waiting = await g.state();
        assert.deepEqual([waiting.wheelTurn.flicked, waiting.wheelTurn.closesAt > waiting.now], [1, true]);
      }
      await phase(g, 'question');
    }
    assert.deepEqual([seen.size, Math.max(...seen.values())], [40, 1]);
    g.leave();
  });

  test('team play deals the spins to people too, and the Spin button works', async () => {
    const g = await begin(server, ['Ada', 'Bo', 'Cy', 'Di'], { playStyle: 'teams', teamCount: 2 });
    const at = await g.state();
    const [key] = await spinners(g);
    assert.equal((await spin(g, key, at)).status, 204, 'the Spin button sends no speed');
    await phase(g, 'question');
    g.leave();
  });
});

test('the cover opens by itself after the wait, and tells the captain and TV', async () => {
  const server = await startServer({ ...slow, WHEEL_COVER_MS: '700' });
  try {
    const g = await begin(server, ['Ada', 'Bo', 'Cy']);
    const lives = g.keys.map(key => g.live(key));
    const [tv] = g.lives;
    const at = await g.state();
    const told = await until(() => tv.last()?.wheelTurn?.cover && tv.last(), 'the TV to be told');
    assert.equal(told.wheelTurn.away, false);
    const [key] = await spinners(g);
    const stranger = g.keys.find((entry, seat) => seat && entry !== key);
    assert.equal((await spin(g, stranger, at)).status, 403);
    assert.equal((await spin(g, g.host, at)).status, 204);
    await phase(g, 'question');
    g.leave();
  } finally { await server.stop(); }
});

test('a deploy in the middle of a crew’s turn: the rota and the last call carry on', async () => {
  const env = { ...slow, ROOM_SEAL_KEY: secret, WHEEL_CREW_MS: '1200' };
  const first = await startServer(env);
  let second;
  try {
    const g = await begin(first, crowd(26));
    const at = await g.state();
    const crew = await spinners(g);
    assert.equal(crew.length, 3);
    assert.equal((await spin(g, crew[0], at, 1)).status, 204);
    const copy = (await first.call('/' + g.code + '/keep', { key: g.host })).body;
    assert.deepEqual(first.warnings.filter(line => /left out/.test(line)), [], 'the turns are plain data');
    g.leave();
    await first.stop();
    second = await startServer(env);
    assert.equal((await second.call('/restore', { key: g.host, body: copy })).status, 201);
    const back = roomOn(second, g);
    const asked = await phase(back, 'question');
    assert.deepEqual([asked.total, asked.index], [12, 0], 'the wheel went without the two who never flicked');
  } finally { await first.stop(); await second?.stop(); }
});

test('a computer player takes its own spin, with nobody pressing anything', async () => {
  const server = await startServer({ ...slow, COMPUTER_TIME_SCALE: '0.05' });
  try {
    const g = await makeRoom(server, settings, ['Ada']);
    for (let seat = 0; seat < 3; seat++) {
      const { game } = await g.state();
      assert.equal((await g.post('/computer', g.host, { game, action: 'add', level: 'medium' })).status, 204);
    }
    const live = g.live(g.keys[0]);
    await live.ready;
    assert.equal((await g.press()).status, 204);
    let bots = 0;
    for (let round = 0; round < 4; round++) {
      const at = await toNextReady(g);
      const [mine] = await spinners(g);
      if (mine) assert.equal((await spin(g, mine, at, 1)).status, 204); else bots++;
      await until(async () => { const now = await g.state(); return now.index === round && !['ready', 'rolling'].includes(now.phase); }, 'the question');
    }
    assert.equal(bots, 3, 'each computer player spun once');
    live.close();
  } finally { await server.stop(); }
});
