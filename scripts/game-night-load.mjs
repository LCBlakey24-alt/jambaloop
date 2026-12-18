// Local round trips against a disposable, real server. No live-site option,
// production credentials, stored player information or external services.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {startServer, openLive, until, assertNoSecrets} from '../test/stuck-rooms-helpers.js';

const cleanup = [];
const server = await startServer({after: fn => cleanup.push(fn)});

async function rehearse(size) {
  const close = [];
  const t = {after: fn => close.push(fn)};
  const quiz = {title:'Local rehearsal', questions:[
    {type:'boolean', prompt:'Three is greater than two.', correct:0},
    {type:'boolean', prompt:'Eight is less than nine.', correct:0},
  ]};
  const {code, host} = await server.ok('', undefined, {mode:'classic', category:'mixed', count:5, seconds:0,
    customQuiz:quiz, autoReveal:false, scoring:{base:250, bonus:0, doubles:'off'}}, 201);
  const path = '/' + code;
  const view = (key = host) => server.ok(path, key);
  const advance = ({game, phase, index}) => server.ok(path + '/advance', host, {game, phase, index});
  const listen = async key => {
    const stream = openLive(t, server, code, key);
    assert.equal(await stream.ready, 200);
    return stream;
  };
  try {
    const people = await Promise.all(Array.from({length:size}, (_, i) =>
      server.ok(path + '/join', undefined, {name:'Guest ' + (i + 1)}, 201)));
    const all = fn => Promise.all(people.map(({key}, i) => fn(key, i)));
    const hostScreen = await listen(host);
    const phones = await all(listen);
    const before = await all(key => view(key));
    const captain = before.findIndex(p => p.isCaptain);
    assert.ok(captain >= 0);
    const other = people[(captain + 1) % size].key;
    const lobby = await view();
    const queue = {game:lobby.game, version:lobby.night.version, queue:['wheel']};
    await server.ok(path + '/playlist', other, queue, 403);
    await server.ok(path + '/playlist', people[captain].key, queue);
    await server.ok(path + '/playlist', host, queue, 409);
    await advance(await view());
    let slowest = 0;
    for (let match = 0; match < 2; match++) {
      for (let index = 0; index < 2; index++) {
        const state = await view();
        assert.equal(state.phase, 'question');
        assert.equal(state.index, index);
        assertNoSecrets(state, 'host');
        const ask = {game:state.game, index, option:0};
        await server.ok(path + '/advance', other, {...ask, phase:'question'}, 403);
        await server.ok(path + '/answer', other, {...ask, option:9}, 400);
        if (match || index) await server.ok(path + '/answer', other,
          {...ask, game:state.game - Number(!index), index:index ? 0 : 1}, 409);
        // Drop the remote, lock everyone in together, then retry with the
        // opposite choice. A retried request must never change a score.
        phones[captain].close();
        const started = performance.now();
        await all((key, i) => server.ok(path + '/answer', key, {...ask, option:i % 2}));
        await until(() => hostScreen.last()?.answered === size, 'all locks on TV');
        slowest = Math.max(slowest, performance.now() - started);
        await all((key, i) => server.ok(path + '/answer', key, {...ask, option:1 - i % 2}));
        phones[captain] = await listen(people[captain].key);
        await until(() => phones[captain].last()?.selection === captain % 2, 'captain resumes after lock');
        const locked = await all(key => view(key));
        for (const [i, player] of locked.entries()) {
          assertNoSecrets(player, 'phone');
          assert.equal(player.selection, i % 2);
          assert.equal(player.player.id, before[i].player.id);
        }
        assert.equal(locked[captain].isCaptain, true);
        assert.equal(hostScreen.last().selection, undefined);
        assertNoSecrets(hostScreen.last(), 'live TV');
        await Promise.all([advance(state), advance(state)]);
        const reveal = await view();
        assert.equal(reveal.phase,'reveal');
        await advance(reveal);
      }
      const final = await view();
      assert.equal(final.phase, 'finished');
      assert.equal(final.night.results.length, match + 1);
      const results = await all(key => view(key));
      for (const [i, state] of results.entries()) assert.equal(state.player.score, i % 2 ? 0 : 500);
      if (!match) {
        await server.ok(path + '/rematch', host, {game:final.game, sameGame:true});
        await advance(await view());
      } else {
        const next = {game:final.game, version:final.night.version};
        await server.ok(path + '/playlist/next', host, next);
        await server.ok(path + '/playlist/next', host, next);
        const switched = await all(key => view(key));
        for (const [i, state] of switched.entries()) {
          assert.equal(state.mode, 'wheel');
          assert.equal(state.phase, 'lobby');
          assert.equal(state.player.id, before[i].player.id);
          assert.equal(state.night.results.length, 2);
        }
      }
    }
    console.log('PASS', size, 'phones, two games and a switch. Slowest answer burst to TV:', Math.round(slowest), 'ms');
  } finally {
    for (const fn of close.reverse()) fn();
  }
}

try {
  for (const size of [2, 4, 8, 12, 20, 30]) await rehearse(size);
  assert.equal(server.errors().length, 0, 'server emitted errors');
} finally {
  for (const fn of cleanup.reverse()) await fn();
}
