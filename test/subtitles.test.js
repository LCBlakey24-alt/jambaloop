// Subtitles are off by default with an accessibility toggle (owner direction, 22 December 2026). Off never means
// silence: a line that no voice on this screen can say is still written out. The voices themselves are off since
// 23 December 2026 (voices.js), so no screen offers the toggle now; this keeps the narrator right for their return.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setSubtitles, subtitlesButton, subtitlesOn } from '../public/device.js';
import { siteGuideView } from '../public/site-guide.js';
import { playScript, stopNarration, toggleNarration } from '../public/narrator.js';
import { playableTake } from '../public/outdated-recordings.js';
import { duoIntros, spoken } from '../public/duo-intros.js';

function screen(t, { voices = [], storage } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const shown = new Set(), lines = [], takes = [];
  const element = () => {
    const node = { dataset: {}, isConnected: false, children: [], setAttribute() {}, append(...nodes) { node.children.push(...nodes); },
      remove() { node.isConnected = false; shown.delete(node); }, set innerHTML(_) { node.children = []; } };
    return node;
  };
  globalThis.document = { hidden: false, addEventListener() {}, querySelector: () => null, createElement: element,
    body: { append(node) { node.isConnected = true; shown.add(node); } } };
  globalThis.window = { addEventListener() {}, speechSynthesis: {}, SpeechSynthesisUtterance: {} };
  globalThis.speechSynthesis = { getVoices: () => voices, speak: line => lines.push(line), cancel() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.Audio = class {
    constructor() { this.currentTime = 0; takes.push(this); }
    play() { return Promise.resolve(); } pause() {} removeAttribute() {} load() {}
  };
  if (storage) Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  t.after(() => {
    stopNarration();
    setSubtitles(false);
    for (const name of ['Audio', 'SpeechSynthesisUtterance', 'speechSynthesis', 'document', 'window', ...(storage ? ['localStorage'] : [])]) delete globalThis[name];
  });
  return { lines, takes, words: () => [...shown].map(node => node.children.map(child => child.textContent).join(': ')) };
}
const british = [{ lang: 'en-GB', name: 'Daniel' }, { lang: 'en-GB', name: 'Serena' }];
const script = [['max', 'Welcome to the show.'], ['poppy', 'Grab your phones.']];

test('subtitles start off, are remembered on this screen, and survive storage that refuses', t => {
  const saved = new Map();
  screen(t, { storage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) } });
  assert.equal(subtitlesOn(), false);
  assert.match(subtitlesButton(), /aria-pressed="false"[^>]*><span data-subtitles-label>Subtitles off/);
  setSubtitles(true);
  assert.equal(saved.get('jambaloop-subtitles'), '1');
  assert.equal(subtitlesOn(), true);
  assert.match(subtitlesButton(), /aria-pressed="true"[^>]*><span data-subtitles-label>Subtitles on/);
});

test('a screen without storage keeps the choice for the visit', t => {
  const refuse = () => { throw new Error('storage is blocked'); };
  screen(t, { storage: { getItem: refuse, setItem: refuse } });
  assert.equal(subtitlesOn(), false);
  setSubtitles(true);
  assert.equal(subtitlesOn(), true);
});

test('a recorded line plays without words, which appear at once when subtitles are turned on', t => {
  const { takes, words } = screen(t);
  const timings = playableTake('bluff');
  toggleNarration('bluff');
  const [take] = takes;
  take.ontimeupdate();
  assert.deepEqual(words(), [], 'off by default');
  setSubtitles(true);
  assert.match(words()[0], new RegExp(spoken(duoIntros.bluff[0][1]).slice(0, 20)), 'the line being said, not the next one');
  take.currentTime = timings[1][0] + .1;
  take.ontimeupdate();
  assert.match(words()[0], new RegExp(spoken(duoIntros.bluff[1][1]).slice(0, 20)));
  setSubtitles(false);
  assert.deepEqual(words(), [], 'and go at once when turned off');
  setSubtitles(true);
  stopNarration();
  setSubtitles(false); setSubtitles(true);
  assert.deepEqual(words(), [], 'a finished line never comes back');
});

test('a device voice that is speaking needs no words', t => {
  const { lines, words } = screen(t, { voices: british });
  playScript('try', script);
  assert.deepEqual(words(), []);
  lines[0].onstart();
  t.mock.timers.tick(3000);
  assert.deepEqual(words(), [], 'still speaking after three seconds');
  lines[0].onend();
  t.mock.timers.tick(200);
  assert.equal(lines.length, 2);
  assert.deepEqual(words(), []);
});

test('with subtitles off, words still appear when no voice can say them', async t => {
  await t.test('no voices installed', t => {
    const { words } = screen(t);
    playScript('try', script);
    assert.deepEqual(words(), ['Welcome to the show.'], 'one presenter speaks, so no host is named');
  });
  await t.test('the voice never starts', t => {
    const { words } = screen(t, { voices: british });
    playScript('try', script);
    assert.deepEqual(words(), []);
    t.mock.timers.tick(1600);
    assert.deepEqual(words(), ['Welcome to the show.'], 'one presenter speaks, so no host is named');
  });
  await t.test('the voice fails', t => {
    const { lines, words } = screen(t, { voices: british });
    playScript('try', script);
    lines[0].onerror();
    assert.deepEqual(words(), ['Welcome to the show.'], 'it stays up for reading time');
    t.mock.timers.tick(1000);
    assert.equal(words().length, 1);
  });
});

test('there is no toggle while there are no voices to write out', () => {
  assert.doesNotMatch(siteGuideView(), /subtitles/i);
});
