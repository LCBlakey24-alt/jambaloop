// 13 December 2026: on the TV, Spot the Bluff's lobby introduction ("MAX: They are bluffing…") was still being
// said and captioned after the room had moved on to Grid Gambit and then So Close, where the caption sat over
// So Close's Reveal answer button. A host line belongs to the screen it was spoken for and ends with it; a
// caption never covers a control the host needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const lobby = (mode, extra = {}) => ({ code: '123456', game: 4, mode, phase: 'lobby', ...extra });

test('a lobby introduction ends when the room leaves the lobby it was spoken for', async () => {
  const { narrationOutlived } = await import('../public/narrator.js');
  const intro = { code: '123456', game: 4, mode: 'bluff' };
  const outlived = next => narrationOutlived('bluff', { intro, before: lobby('bluff'), next });
  assert.equal(outlived(lobby('bluff')), false, 'a lobby update (someone joins) keeps it going');
  assert.equal(outlived(lobby('bluff', { lobbyVersion: 3, playerCount: 5 })), false);
  assert.equal(outlived(lobby('bluff', { phase: 'party-write' })), true, 'the game starts');
  assert.equal(outlived(lobby('gridgambit')), true, 'the room picks another game');
  assert.equal(outlived(lobby('bluff', { picker: { mode: 'bluff', version: 1 } })), true, 'the carousel reopens');
  assert.equal(outlived(lobby('bluff', { briefing: 'playing' })), true, 'the how-to-play guide takes over');
  assert.equal(outlived(lobby('bluff', { game: 5 })), true, 'a new game number');
  assert.equal(outlived(lobby('bluff', { code: '654321' })), true, 'another room');
  // Only that introduction: anything else playing is left to its own rules.
  assert.equal(narrationOutlived('welcome', { intro, before: lobby('bluff'), next: lobby('soclose') }), false);
  assert.equal(narrationOutlived('guide-bluff', { intro, before: lobby('bluff'), next: lobby('bluff', { phase: 'party-write' }) }), false);
  assert.equal(narrationOutlived(undefined, { intro, next: lobby('soclose') }), false);
});

test('a host reaction ends when the room changes game, but not between moments of the same game', async () => {
  const { narrationOutlived } = await import('../public/narrator.js');
  const before = lobby('bluff', { phase: 'party-vote', index: 1 });
  const outlived = next => narrationOutlived('react-bluff-vote-2', { before, next });
  assert.equal(outlived({ ...before, phase: 'party-reveal' }), false, 'the next moment of the same game');
  assert.equal(outlived({ ...before, index: 2, phase: 'party-write' }), false, 'the next round');
  assert.equal(outlived({ ...before, phase: 'finished' }), false, 'the final results');
  assert.equal(outlived(lobby('bluff', { game: 5, picker: { mode: 'bluff' } })), true, 'ended early, back to the carousel');
  assert.equal(outlived({ ...before, game: 5, mode: 'gridgambit', phase: 'lobby' }), true, 'the next game of the night');
  assert.equal(outlived({ ...before, phase: 'lobby' }), true, 'back to the lobby');
  assert.equal(outlived({ ...before, mode: 'soclose' }), true);
});

function browser(t, { speak = () => {} } = {}) {
  const captions = new Set();
  const element = () => {
    const node = { dataset: {}, isConnected: false, children: [], setAttribute() {}, append(...nodes) { node.children.push(...nodes); },
      remove() { node.isConnected = false; }, set innerHTML(_) { node.children = []; } };
    return node;
  };
  globalThis.document = {
    hidden: false, addEventListener() {}, querySelector() { return null; },
    createElement: element, body: { append(node) { node.isConnected = true; captions.add(node); } },
  };
  globalThis.window = { addEventListener() {}, speechSynthesis: {} };
  globalThis.speechSynthesis = { getVoices: () => [], speak, cancel() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  t.after(async () => {
    (await import('../public/narrator.js')).stopNarration();
    for (const name of ['Audio', 'SpeechSynthesisUtterance', 'speechSynthesis', 'document', 'window']) delete globalThis[name];
  });
  return captions;
}
// The caption element is reused from test to test, so only what is attached now counts.
const live = captions => [...captions].filter(node => node.isConnected);
const shown = captions => live(captions).map(node => node.children.map(child => child.textContent).join(': '));

test('switching game mid-introduction takes the caption down and nothing from it comes back', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const captions = browser(t);
  const takes = [];
  globalThis.Audio = class {
    constructor() { this.currentTime = 0; takes.push(this); }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; } removeAttribute() {} load() {}
  };
  const { toggleNarration, endOutlivedNarration, narrationPlaying } = await import('../public/narrator.js');
  const { setSubtitles } = await import('../public/device.js');
  setSubtitles(true);
  t.after(() => setSubtitles(false));
  const { playableTake } = await import('../public/outdated-recordings.js');
  const timings = playableTake('bluff');
  assert.ok(timings?.length >= 3, 'Spot the Bluff has a recorded introduction');

  const intro = { code: '123456', game: 4, mode: 'bluff' };
  toggleNarration('bluff');
  const [take] = takes;
  take.currentTime = timings[2][0] + 0.1;
  take.ontimeupdate();
  assert.match(shown(captions)[0], /Max: .*bluffing/i, 'the line in the report is on screen');
  assert.equal(endOutlivedNarration({ intro, before: lobby('bluff'), next: lobby('bluff', { lobbyVersion: 2 }) }), false,
    'an ordinary lobby update does not cut it short');
  assert.equal(live(captions).length, 1);

  assert.equal(endOutlivedNarration({ intro, before: lobby('bluff'), next: lobby('gridgambit') }), true);
  assert.equal(live(captions).length, 0, 'the caption is taken down');
  assert.ok(take.paused, 'and its audio stops with it');
  assert.ok(!narrationPlaying(), 'the voice channel is free for the next game');
  // Late events from the old take, or its stall watch, never put a caption back.
  take.currentTime = timings[3][0] + 0.1;
  take.ontimeupdate?.();
  take.onplaying?.();
  t.mock.timers.tick(30_000);
  assert.equal(live(captions).length, 0);
});

test('a device-voice introduction cut short leaves no queued line to fire into the next game', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const spoken = [];
  // No recorded take: the device reads the lines, and this browser never reports a line's end.
  globalThis.Audio = class { play() { return Promise.reject(new Error('blocked')); } pause() {} removeAttribute() {} load() {} };
  const captions = browser(t, { speak: utterance => spoken.push(utterance) });
  const { playScript, endOutlivedNarration, narrationPlaying } = await import('../public/narrator.js');
  const lines = [['max', 'Welcome to a game.'], ['poppy', 'Here is how it works.'], ['max', 'They are bluffing.']];
  playScript('react-test-1', lines);
  assert.equal(live(captions).length, 1);
  spoken[0].onend();
  const before = lobby('bluff', { phase: 'party-vote' });
  endOutlivedNarration({ before, next: { ...before, game: 5, mode: 'soclose', phase: 'question' } });
  assert.equal(live(captions).length, 0);
  t.mock.timers.tick(120_000);
  assert.equal(live(captions).length, 0, 'the pending next line does not start');
  assert.equal(spoken.length, 1);
  assert.ok(!narrationPlaying());
});

test('a caption moves to the top while a control is underneath it, and back once the bottom is clear', async t => {
  const captions = browser(t);
  // A 1280 × 720 TV: the caption is 900 px wide and centred; So Close's Reveal answer sits bottom left.
  const place = { bottom: { top: 616, bottom: 691 }, top: { top: 29, bottom: 104 } };
  const reveal = { left: 59, right: 233, top: 611, bottom: 660, width: 174, height: 49 };
  const header = { left: 59, right: 650, top: 50, bottom: 120, width: 591, height: 70 };
  let controls = [reveal];
  const node = control => ({ getBoundingClientRect: () => control });
  globalThis.document.querySelectorAll = () => controls.map(node);
  globalThis.getComputedStyle = () => ({ visibility: 'visible' });
  t.after(() => { delete globalThis.getComputedStyle; });
  globalThis.Audio = class { play() { return Promise.reject(new Error('blocked')); } pause() {} removeAttribute() {} load() {} };
  const { playScript, placeCaption } = await import('../public/narrator.js');
  playScript('react-place-1', [['max', 'They are bluffing.']]);
  const [caption] = live(captions);
  caption.contains = () => false;
  caption.getBoundingClientRect = () => ({ left: 190, right: 1090, ...place[caption.dataset.place ?? 'bottom'] });
  placeCaption();
  assert.equal(caption.dataset.place, 'top', 'Reveal answer is not covered');
  controls = [];
  placeCaption();
  assert.equal(caption.dataset.place, 'bottom', 'with nothing underneath, the caption keeps its usual place');
  controls = [reveal, header, { ...header, left: 700, right: 1000 }];
  placeCaption();
  assert.equal(caption.dataset.place, 'bottom', 'when the top would cover more, it stays at the bottom');
  controls = [{ ...reveal, width: 0, height: 0 }];
  placeCaption();
  assert.equal(caption.dataset.place, 'bottom', 'a control that takes no space is not counted');
});

test('the TV wires both rules in: room updates end outlived lines, and captions are placed against the controls', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(current\.host\) endOutlivedNarration\(\{ intro: lobbyIntro, before: state, next \}\);/);
  assert.match(app, /lobbyIntro = \{ code: next\.code, game: next\.game, mode: next\.mode \};\s*toggleNarration\(next\.mode, next\.playerCount\);/);
  const css = await readFile(new URL('../public/game-carousel.css', import.meta.url), 'utf8');
  assert.match(css, /\.duo-caption\[data-place="top"\]\s*\{[^}]*top:[^}]*bottom:auto/);
  // Voices are off since 23 December 2026, so GitHub plays whole games and checks their sounds, with no voice, in its place.
  const workflow = await readFile(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
  assert.match(workflow, /suites: [^\n]*\bsound-check\b/);
  assert.match(workflow, /- 'scripts\/sound-check-browser\.mjs'/);
  // While the voices are off, the old suite proves that no introduction can follow the room into the next game.
  assert.match(workflow, /suites: [^\n]*\bstale-narration\b/);
});
