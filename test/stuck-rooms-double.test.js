// Stuck rooms, item 6 (owner, 5 December 2026): a double press on "Play again", "Choose another game" or
// "Next game" (or the TV and captain pressing together) starts one new game and the second press is ignored
// quietly, like a double Next, instead of putting an error on the phone. The record is docs/STUCK_ROOMS_2026-12-05.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startServer } from './stuck-rooms-helpers.js';

const oneQuestion = { title: 'Warm-up', questions: [{ type: 'boolean', prompt: 'Warm-up question', correct: 0 }] };

async function finish(server, path, host) {
  for (let step = 0; step < 20; step++) {
    const { game, index, phase } = await server.ok(path, host);
    if (phase === 'finished') return server.ok(path, host);
    await server.ok(path + '/advance', host, { game, index, phase });
  }
  assert.fail('the warm-up game did not finish');
}

test('double Play again, Choose another game and Next game start one game; the second press is ignored', { timeout: 60_000 }, async t => {
  const server = await startServer(t);
  const { code, host } = await server.ok('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, customQuiz: oneQuestion }, 201);
  const path = '/' + code;
  const captain = (await server.ok(path + '/join', undefined, { name: 'Alex' }, 201)).key;
  await server.ok(path + '/join', undefined, { name: 'Sam' }, 201);

  // Not finished yet: the current game is named, so this is a real refusal, not a stale press.
  const lobby = await server.ok(path, host);
  assert.equal((await server.call(path + '/rematch', host, { game: lobby.game, sameGame: true })).status, 409);

  // Play again, pressed by the TV and the captain together.
  let finished = await finish(server, path, host);
  const again = { game: finished.game, sameGame: true };
  const both = await Promise.all([server.call(path + '/rematch', captain, again), server.call(path + '/rematch', host, again)]);
  assert.deepEqual(both.map(press => press.status), [204, 204]);
  let state = await server.ok(path, host);
  assert.equal(state.game, finished.game + 1, 'one new game');
  assert.equal(state.phase, 'lobby');
  // A late third press, after the room has changed further, is still only ignored.
  assert.equal((await server.call(path + '/rematch', captain, again)).status, 204);
  assert.equal((await server.ok(path, host)).game, finished.game + 1);

  // Next game in a Game Night, pressed by the TV and the captain together.
  await server.ok(path + '/playlist', host, { game: state.game, version: state.night.version, queue: ['classic', 'classic'] });
  finished = await finish(server, path, host);
  const next = { game: finished.game, version: finished.night.version };
  const presses = await Promise.all([server.call(path + '/playlist/next', host, next), server.call(path + '/playlist/next', captain, next)]);
  assert.deepEqual(presses.map(press => press.status), [204, 204]);
  state = await server.ok(path, host);
  assert.equal(state.game, finished.game + 1, 'one game loaded');
  assert.equal(state.night.queue.length, 1, 'one game taken from the playlist, not two');
  // An out-of-date playlist version for the current finished game is still refused, as before.
  finished = await finish(server, path, host);
  assert.equal((await server.call(path + '/playlist/next', host, { game: finished.game, version: finished.night.version - 1 })).status, 409);

  // Choose another game, pressed twice.
  const choose = { game: finished.game, sameGame: true, picker: true };
  assert.equal((await server.call(path + '/rematch', captain, choose)).status, 204);
  assert.equal((await server.call(path + '/rematch', captain, choose)).status, 204);
  state = await server.ok(path, host);
  assert.equal(state.game, finished.game + 1, 'one new game');
  assert.equal(state.picker?.mode, 'classic', 'on the carousel');
});
