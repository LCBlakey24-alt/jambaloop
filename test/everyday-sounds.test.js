import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { answersIn, clockTick, everydaySfx, everydaySounds, pressSound, resultWent } from '../public/everyday-sounds.js';

const names = owed => owed.map(([name]) => name);
/** Just enough of an element for closest(): the selectors it, or something around it, matches. */
const press = (...matches) => ({ closest: list => list.split(',').map(part => part.trim()).some(part => matches.includes(part)) || null });

test('every everyday effect is a recording we ship, fetched when Sound comes on', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const preload = app.match(/function startSound\(\) \{[\s\S]*?preloadSfx\(sound, \[([^\]]*)\]/)[1];
  for (const name of everydaySfx) assert.ok(preload.includes(`'${name}'`), name + ' is ready before it is needed');
  for (const name of everydaySfx) assert.ok(existsSync(new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url)), name);
});

test('buttons click, switches switch, and Sound\'s own buttons and blank space stay out of it', () => {
  assert.equal(pressSound(press('button'))[0], 'ui-click');
  assert.equal(pressSound(press('a[href]'))[0], 'ui-click');
  assert.equal(pressSound(press('select'))[0], 'ui-switch');
  assert.equal(pressSound(press('button', '[aria-pressed]'))[0], 'ui-switch');
  assert.equal(pressSound(press('button', '[data-action="sound"]')), undefined);
  assert.equal(pressSound(press('button', '[data-action="home-sound"]')), undefined);
  assert.equal(pressSound(press('button', ':disabled')), undefined);
  assert.equal(pressSound(press()), undefined);
  assert.equal(pressSound(undefined), undefined);
});

test('the lobby is heard: somebody joins, somebody is ready, a game is chosen', () => {
  const lobby = { code: '1', game: 1, mode: 'classic', phase: 'lobby', playerCount: 2, readyCount: 0 };
  assert.deepEqual(names(everydaySounds(lobby, { ...lobby, playerCount: 3 })), ['sketch-ding']);
  assert.deepEqual(names(everydaySounds(lobby, { ...lobby, readyCount: 1 })), ['lockin']);
  assert.deepEqual(names(everydaySounds(lobby, { ...lobby, mode: 'wheel' })), ['ui-switch']);
  assert.deepEqual(names(everydaySounds({ ...lobby, picker: { mode: 'classic' } }, lobby)), ['ui-switch']);
  assert.deepEqual(everydaySounds(lobby, { ...lobby }), [], 'nothing changed, nothing heard');
  assert.deepEqual(everydaySounds(lobby, { ...lobby, playerCount: 1 }), [], 'somebody leaving is not announced');
  assert.deepEqual(everydaySounds(undefined, lobby), [], 'a refreshed page does not replay the last moment');
  assert.deepEqual(everydaySounds(lobby, { ...lobby, code: '2', playerCount: 9 }), [], 'another room is not a change in this one');
});

test('an answer going in is heard once in a party game, and says nothing about the answer', () => {
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, party: { submissions: 1 } };
  assert.equal(answersIn(asking), 1);
  assert.deepEqual(everydaySounds(asking, { ...asking, party: { submissions: 2 } }), [['lockin', 0.45, 0]]);
  assert.deepEqual(everydaySounds(asking, { ...asking }), []);
  assert.equal(answersIn({ party: { type: 'moreless', count: 3 } }), 3);
  assert.equal(answersIn({ party: { type: 'other', count: 3 } }), 0);
});

test('a result sounds right or wrong only once the TV shows it', () => {
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, party: {} };
  const shown = outcomes => ({ ...asking, phase: 'brain-reveal', party: { outcomes } });
  assert.deepEqual(names(everydaySounds(asking, shown([{ correct: false }, { correct: true }]))), ['reveal', 'correct']);
  assert.deepEqual(names(everydaySounds(asking, shown([{ correct: false }]))), ['reveal', 'wrong']);
  assert.deepEqual(names(everydaySounds(asking, shown([]))), ['reveal'], 'nobody answered: no verdict');
  assert.equal(resultWent(asking), undefined, 'never while the question is open');
  const rare = { code: '1', game: 1, mode: 'rare', phase: 'rare-write', index: 0, party: {} };
  assert.deepEqual(names(everydaySounds(rare, { ...rare, phase: 'rare-reveal' })), ['reveal']);
});

test('scores, drops and new turns each have a sound of their own', () => {
  const quiz = { code: '1', game: 1, mode: 'classic', phase: 'reveal', index: 2 };
  assert.deepEqual(names(everydaySounds(quiz, { ...quiz, phase: 'score-break' })), ['drumroll', 'reveal']);
  const tray = { code: '1', game: 1, mode: 'edge', phase: 'edge-drop', index: 0, party: {} };
  assert.deepEqual(names(everydaySounds(tray, { ...tray, phase: 'edge-watch', party: { replay: { points: 0 } } })), ['card-place-1']);
  assert.deepEqual(names(everydaySounds(tray, { ...tray, phase: 'edge-watch', party: { replay: { points: 4 } } })), ['card-place-1', 'bank-coins']);
  const turn = { code: '1', game: 1, mode: 'moreless', phase: 'moreless-reveal', index: 0, party: {} };
  assert.deepEqual(names(everydaySounds(turn, { ...turn, phase: 'moreless-question', index: 1 })), ['whoosh']);
});

test('the last ten seconds tick on every clock, and an untimed or paused one never does', () => {
  const clock = { phase: 'question', opened: 1000, ends: 31000 };
  assert.equal(clockTick(clock, 12000), undefined);
  assert.equal(clockTick(clock, 9000), 'soft');
  assert.equal(clockTick(clock, 4000), 'urgent');
  assert.equal(clockTick(clock, 0), undefined);
  assert.equal(clockTick({ ...clock, ends: undefined }, 4000), undefined, 'untimed');
  assert.equal(clockTick({ ...clock, pausedAt: 5 }, 4000), undefined, 'paused');
  assert.equal(clockTick({ ...clock, phase: 'party-potato' }, 4000), undefined, 'Hot Potato never gives its end away');
  assert.equal(clockTick({ phase: 'catch-leg', opened: 1000, ends: 11000 }, 9000), undefined, 'a short clock only ticks at the end');
});

test('sound is on for the TV unless it was turned off, and a phone never makes any', async () => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  try {
    const { rememberSound, soundWanted } = await import('../public/device.js');
    assert.equal(soundWanted(), true, 'a first visit');
    rememberSound(false);
    assert.equal(soundWanted(), false, 'turned off lasts');
    rememberSound(true);
    assert.equal(soundWanted(), true);
  } finally { delete globalThis.sessionStorage; }
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const soundScreen = \(\) => session \? Boolean\(session\.host\) : !smallScreen\(\);/);
  assert.match(app, /if \(current\.host\) restoreSound\(\); else quietController\(\);/);
});
