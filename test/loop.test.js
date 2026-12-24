import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loopFace, loopLines, loopMoods, loopSays } from '../public/loop.js';
import { lobbyView } from '../public/game-views.js';
import { gatherTv } from '../public/lobby-picker.js';
import { isOpenGame, modes } from '../public/game-config.js';

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Every other game is Coming Soon on the public site (the preview switch opens them under test).
const open = ['classic', 'wheel', 'board', 'dice', 'knockout', 'potato', 'showdown', 'spotlight', 'brain', 'rare', 'soclose', 'wayoff', 'catchup', 'moreless', 'gridgambit', 'edge', 'quizrace', 'strike'];
const css = readFileSync(new URL('../public/loop.css', import.meta.url), 'utf8');
const words = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');

test('Loop has two or three short lines for every open game', () => {
  assert.deepEqual(modes.map(([id]) => id).filter(isOpenGame).sort(), [...open].sort(), 'a game that opens needs lines for Loop');
  for (const mode of open) {
    const said = loopLines({ mode }, 'the usual line');
    assert.ok(said.length >= 2 && said.length <= 3, mode);
    assert.notEqual(said[0].text, 'the usual line', `${mode} has lines of its own`);
    for (const { text, mood } of said) {
      assert.ok(text.length <= 72, `${mode} fits two lines of the bubble: ${text}`);
      assert.ok(loopMoods.includes(mood), `${mode}: ${mood}`);
    }
  }
  assert.deepEqual(loopLines({ mode: 'bluff' }, 'Tell truth from lies.'), [{ text: 'Tell truth from lies.', mood: 'hello' }], 'any other game keeps its one line');
});

test('the lines follow the settings that change the rules', () => {
  const says = state => loopLines(state).map(line => line.text).join(' ');
  assert.match(says({ mode: 'wheel' }), /Double, Steal, Danger or Straight/);
  assert.doesNotMatch(says({ mode: 'wheel', classicRules: true }), /Danger/);
  assert.match(says({ mode: 'dice' }), /bank or ride/i);
  assert.doesNotMatch(says({ mode: 'dice', classicRules: true }), /bank|ride/i);
  assert.match(says({ mode: 'potato', potatoStyle: 'symbols' }), /matching symbol/);
  assert.match(says({ mode: 'potato' }), /timer runs out/);
  assert.doesNotMatch(says({ mode: 'potato', potatoSeconds: 0 }), /timer runs out/);
  assert.match(says({ mode: 'moreless', moreLessStyle: 'elimination' }), /you’re out/);
  assert.doesNotMatch(says({ mode: 'moreless', moreLessStyle: 'points' }), /you’re out/);
  assert.match(says({ mode: 'classic', scoring: { base: 100, bonus: 50 } }), /quick ones score more/);
  assert.doesNotMatch(says({ mode: 'classic', scoring: { base: 100, bonus: 0 } }), /quick/);
  assert.match(says({ mode: 'catchup', phaseTimers: { turn: 90 } }), /90 seconds/);
  assert.doesNotMatch(says({ mode: 'knockout' }), /point/, 'Knockout has no points');
  assert.match(says({ mode: 'quizrace', raceLeague: true }), /Three races/);
  assert.match(says({ mode: 'quizrace' }), /First over the line/);
  assert.match(says({ mode: 'strike' }), /Strikes and spares/);
  assert.match(says({ mode: 'strike', strikeMode: 'classic' }), /Strikes and spares/);
  assert.match(says({ mode: 'strike', strikeMode: 'storm' }), /hundred pins/);
  assert.match(says({ mode: 'strike', strikeMode: 'lastpin' }), /first ball to touch/);
  assert.match(says({ mode: 'strike', strikeMode: 'finalpin' }), /last pin wins/);
  for (const strikeMode of ['storm', 'lastpin', 'finalpin']) for (const { text } of loopLines({ mode: 'strike', strikeMode })) assert.ok(text.length <= 72, text);
});

test('one line is on show at a time, and the page drawing again does not start Loop over', () => {
  const said = [{ text: 'First line here.', mood: 'hello' }, { text: 'Second one.', mood: 'wow' }];
  const at = seconds => loopSays(said, { escape, at: seconds });
  const shown = html => words(html.match(/<span class="loop-line"[^>]*data-on[\s\S]*?<\/span>/)[0]).trim();
  assert.equal(shown(at(0)), 'First line here.');
  assert.equal(shown(at(3)), 'First line here.', 'still there when the page draws again part-way');
  assert.equal(shown(at(4)), 'Second one.');
  assert.equal(shown(at(7)), 'First line here.', 'and round again');
  assert.equal(at(4).match(/data-on/g).length, 1);
  assert.match(at(3.5), /class="loop" data-mood="wow" data-talking="true"/);
  assert.match(at(2), /data-talking="false"/, 'the mouth stops with the last word');
  assert.match(at(2), /--into:2\.00s/, 'words already said stay said');
  assert.doesNotMatch(loopSays([{ text: '<b>Hi</b>', mood: 'hello' }], { escape }), /<b>/);
});

test('Loop is on the TV’s ready page and waiting room, and by How to play on phones', () => {
  globalThis.location ??= { host: 'example.test' };
  const state = { mode: 'dice', format: 'choice', seconds: 30, total: 5, category: 'mixed', code: '123456', joinUrl: 'https://example.test/?join=123456', connected: 2, playerCount: 2, captainId: 'a',
    players: [{ id: 'a', name: 'Ada', connected: true }, { id: 'b', name: 'Bo', connected: true }], player: { id: 'b', name: 'Bo' }, phase: 'lobby' };
  const options = { escape, icons: () => '', modeName: () => 'Dice Rally' };
  const tv = lobbyView(state, { ...options, host: true });
  assert.equal(tv.match(/data-loop=/g).length, 1);
  assert.match(words(tv), /Before each roll, choose in secret: bank or ride\./);
  const phone = lobbyView(state, { ...options, host: false });
  assert.match(phone, /How to play<\/span><span class="loop"/);
  assert.doesNotMatch(phone, /data-loop=/, 'phones have the face only: the words are the numbered steps');
  assert.match(lobbyView(state, { ...options, host: false, page: 'how' }), /<h2><span class="loop"/);
  assert.match(gatherTv({ code: '123456', players: [], playerCount: 0 }, { escape }), /data-loop=[\s\S]*Loop!/);
  assert.doesNotMatch(gatherTv({ code: '123456', players: state.players, playerCount: 2 }, { escape }), /data-loop=/, 'the players take the space');
});

test('Loop is decoration to a screen reader, stays still when asked, and never catches a tap', () => {
  assert.match(loopFace(), /aria-hidden="true"/);
  assert.notEqual(loopFace().match(/clipPath id="([^"]+)"/)[1], loopFace().match(/clipPath id="([^"]+)"/)[1], 'two on one page do not share an outline');
  const still = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
  for (const moving of ['.loop,', '.loop-look', '.loop-open', '.loop-line[data-on] i']) assert.ok(still.includes(moving), moving);
  assert.match(css, /\.hand-tool > \.loop \{[^}]*pointer-events:none/);
});
