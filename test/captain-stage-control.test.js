import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import test from 'node:test';
import {partyView} from '../public/party-views.js';
import { gameViews } from '../public/view-loader.js';
// Each game's view arrives on demand in the browser (public/view-loader.js); these checks draw them all.
await gameViews.loadAll();

const escape = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const phone = state => partyView(state, {host: false, canControl: state.isCaptain, escape, icons: () => '', reply: ''});

for (const mode of ['sketch', 'spotlight']) {
  test(`${mode}: the captain's visible stage buttons work without granting control to another phone`, async t => {
    const child = spawn(process.execPath, ['server.js'], {
      cwd: new URL('../', import.meta.url), env: {...process.env, PORT: '0', PUBLIC_URL: ''},
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    t.after(() => child.kill());
    const [line] = await once(child.stdout, 'data');
    const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
    async function request(path, key, data, expected = 200) {
      const response = await fetch(origin + '/api/rooms' + path, {
        method: data === undefined ? 'GET' : 'POST',
        headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
        body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(10000),
      });
      const result = response.status === 204 ? null : await response.json();
      assert.equal(response.status, expected, `${path}: ${JSON.stringify(result)}`);
      return result;
    }
    const made = await request('', undefined, {mode, category: 'mixed', format: 'choice', count: mode === 'sketch' ? 3 : 1, seconds: 0}, 201);
    const path = '/' + made.code;
    const keys = [];
    for (const name of ['Captain', 'Guest', 'Friend']) keys.push((await request(path + '/join', undefined, {name}, 201)).key);
    const state = (key = keys[0]) => request(path, key);
    const press = (key, at, expected = 204) => request(path + '/advance', key, {
      game: at.game, index: at.index, phase: at.phase, lobbyVersion: at.lobbyVersion,
    }, expected);
    await press(keys[0], await state());
    const used = new Set();
    for (let step = 0; step < 20; step++) {
      const at = await state();
      if (at.phase === 'finished') break;
      const html = phone(at);
      assert.doesNotMatch(phone(await state(keys[1])), /data-action="advance"/, 'ordinary phones do not show stage controls');
      await press(keys[1], at, 403);
      if (mode === 'spotlight' && (at.party.expertTurn && at.phase === 'spotlight-expert' || at.party.contestantTurn && at.phase === 'spotlight-answer')) {
        assert.doesNotMatch(html, /data-action="advance"/, 'the captain answers their own question');
        await request(path + '/party', keys[0], {game: at.game, index: at.index, action: at.phase === 'spotlight-expert' ? 'advice' : 'answer', option: 0}, 204);
        continue;
      }
      assert.match(html, /data-action="advance"/, `${at.phase}: visible captain control`);
      used.add(at.phase);
      await press(keys[0], at);
      const after = await state();
      assert.notDeepEqual([after.index, after.phase], [at.index, at.phase], 'the button advances its stage');
      await press(keys[0], at);
      const repeated = await state();
      assert.deepEqual([repeated.index, repeated.phase], [after.index, after.phase], 'a delayed repeat never advances the next stage');
    }
    assert.equal((await state()).phase, 'finished');
    for (const phase of mode === 'sketch' ? ['sketch-draw', 'sketch-reveal'] : ['spotlight-ready', 'spotlight-expert', 'spotlight-answer', 'spotlight-reveal']) {
      assert.ok(used.has(phase), `${phase} was operated from the captain's phone`);
    }
  });
}
