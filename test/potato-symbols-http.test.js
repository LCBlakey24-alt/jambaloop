// Hot Potato's Find the symbol on a real server: which settings are accepted, what each screen is sent, playing it
// over the API, and the setting staying with rematches, playlists and a room given to a new server.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as pause } from 'node:timers/promises';
import { partySettings } from '../public/game-night.js';
import { queuedSettings } from '../public/night-settings.js';
import { makeRoom, roomOn, startServer } from './fair-absent-helpers.js';

const base = { ...partySettings('potato'), seconds: 0, potatoRounds: 1, potatoSeconds: 60 };
const symbols = { ...base, potatoStyle: 'symbols' };
const env = { ROOM_SEAL_KEY: 'hot-potato-find-the-symbol-test-key', ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '' };
const views = g => Promise.all(g.keys.map(key => g.state(key)));
const holding = async g => { const all = await views(g), at = all.findIndex(view => view.party.holding); return { key: g.keys[at], view: all[at], others: g.keys.filter((_, i) => i !== at) }; };
const square = view => view.party.symbols.tiles.indexOf(view.party.symbols.target);
const tap = (g, key, view, option, step = view.party.step) => g.party(key, { action: 'answer', step, option }, view);

// Untimed practice ends when the host says so.
const endPotato = async g => { assert.equal((await g.press()).status, 204); };

test('the setting is checked, questions are the default, and symbols has no level or festive questions to choose', async () => {
  const server = await startServer(env);
  try {
    const lobby = async settings => { const made = await server.call('', { body: { seenQuestions: [], ...settings } }); assert.equal(made.status, 201, JSON.stringify(made.body)); return (await server.call('/' + made.body.code, { key: made.body.host })).body; };
    assert.equal((await lobby(base)).potatoStyle, 'questions', 'a setup saved before the setting existed');
    assert.equal((await lobby({ ...base, potatoStyle: 'questions', questionDifficulty: 'hard' })).questionDifficulty, 'hard');
    const room = await lobby({ ...symbols, questionDifficulty: 'hard', includeChristmas: true });
    assert.deepEqual([room.potatoStyle, room.questionDifficulty, room.includeChristmas, room.potatoSeconds], ['symbols', 'mixed', false, 60]);
    assert.equal((await lobby({ ...partySettings('classic') })).potatoStyle, undefined, 'no other game has it');
    for (const potatoStyle of ['shapes', '', null, 1, true, ['symbols']]) {
      const { status } = await server.call('', { body: { ...base, potatoStyle, seenQuestions: [] } });
      assert.equal(status, potatoStyle === null ? 201 : 400, JSON.stringify(potatoStyle));
    }
  } finally { await server.stop(); }
});

test('played over the API: the holder alone sees the grid, the match passes it, a wrong tap waits, and a new server carries on', { timeout: 60_000 }, async () => {
  const first = await startServer(env);
  let second;
  try {
    const g = await makeRoom(first, symbols, ['Ada', 'Bo', 'Cy']);
    const streams = g.keys.map(key => g.live(key));
    await Promise.all(streams.map(stream => stream.ready));
    assert.equal((await g.press()).status, 204);
    let { key, view, others } = await holding(g);
    assert.equal(view.party.symbols.tiles.length, 6);
    assert.equal(view.party.question, undefined);
    assert.doesNotMatch(JSON.stringify(view), /"correct":/, 'the holder is never told which square');
    for (const other of [g.host, ...others]) assert.doesNotMatch(JSON.stringify((await g.state(other)).party), /symbols|tiles|shape:|num:|let:|frozenFor/);

    assert.equal((await tap(g, others[0], view, square(view))).status, 409, 'nobody else can pass it');
    assert.equal((await tap(g, g.host, view, square(view))).status, 403, 'nor can the TV');
    assert.equal((await tap(g, key, view, square(view))).status, 204);
    assert.equal((await tap(g, key, view, square(view))).status, 409, 'a second copy of the same tap does nothing');
    assert.equal((await g.state()).party.passes, 1);

    ({ key, view, others } = await holding(g));
    assert.equal((await tap(g, key, view, (square(view) + 1) % 6)).status, 204);
    let frozen = await g.state(key);
    assert.equal(frozen.party.holding, true);
    assert.equal(frozen.party.last.result, 'miss');
    assert.ok(frozen.party.frozenFor > 0 && frozen.party.frozenFor <= 1500);
    assert.equal((await tap(g, key, frozen, square(frozen))).status, 409, 'the freeze is the server\'s, not the phone\'s');
    assert.equal((await g.state()).party.passes, 1);
    await pause(1600);
    // The reloaded phone has the same grid, ready to play.
    frozen = await g.state(key);
    assert.equal(frozen.party.frozenFor, 0);

    const copy = (await first.call('/' + g.code + '/keep', { key: g.host })).body;
    streams.forEach(stream => stream.close());
    await first.crash();
    second = await startServer(env);
    assert.equal((await second.call('/restore', { key: g.host, body: { room: copy.room, faces: copy.faces } })).status, 201);
    const h = roomOn(second, g);
    const back = await h.state(key);
    assert.equal(back.potatoStyle, 'symbols');
    assert.deepEqual(back.party.symbols, frozen.party.symbols, 'the same grid on the same phone');
    assert.equal((await tap(h, key, back, square(back))).status, 204);
    assert.equal((await h.state()).party.passes, 2);
    assert.equal((await h.state(key)).party.symbols, undefined);
  } finally { await first.stop(); await second?.stop(); }
});

test('replay, a new setup and the playlist all keep Find the symbol', async () => {
  const server = await startServer(env);
  try {
    const g = await makeRoom(server, { ...symbols, potatoSeconds: 0 }, ['Ada', 'Bo', 'Cy']);
    const entries = [{ mode: 'potato', settings: { ...queuedSettings('potato'), potatoStyle: 'symbols', potatoRounds: 3, potatoSeconds: 0 } }, { mode: 'potato', settings: queuedSettings('potato') }];
    let state = await g.state();
    const saved = await g.post('/playlist', g.host, { game: state.game, version: state.night.version, entries });
    assert.ok([200, 204].includes(saved.status), JSON.stringify(saved.body));
    assert.deepEqual((await g.state()).night.entries.map(entry => entry.settings.potatoStyle), ['symbols', undefined]);
    const wrong = await g.post('/playlist', g.host, { game: state.game, version: (await g.state()).night.version, entries: [{ mode: 'potato', settings: { ...queuedSettings('potato'), potatoStyle: 'shapes' } }] });
    assert.equal(wrong.status, 400);

    assert.equal((await g.press()).status, 204);
    assert.equal((await g.press()).status, 204);
    state = await g.state();
    assert.equal(state.phase, 'finished');
    assert.equal(state.potatoStyle, 'symbols');
    const rounds = [];
    for (const [path, more] of [['/rematch', { sameGame: true }], ['/playlist/next', {}], ['/playlist/next', {}]]) {
      if ((state = await g.state()).phase === 'lobby') { await g.press(); while ((await g.state()).phase !== 'finished') await endPotato(g); }
      state = await g.state();
      assert.equal((await g.post(path, g.host, { game: state.game, version: state.night.version, ...more })).status, 204, path);
      state = await g.state();
      rounds.push([state.phase, state.potatoStyle, state.total]);
    }
    assert.deepEqual(rounds, [['lobby', 'symbols', 1], ['lobby', 'symbols', 3], ['lobby', 'questions', 1]]);
  } finally { await server.stop(); }
});
