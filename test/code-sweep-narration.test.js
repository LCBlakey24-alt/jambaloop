// Code sweep, 1 December 2026 (docs/CODE_SWEEP_2026-12-01.md): the hosts' single voice channel must never
// stay "talking" for good. Each case here used to leave it stuck: nothing said it had ended, so no later
// line could start, the caption stayed on screen and the music stayed turned down.
import test from 'node:test';
import assert from 'node:assert/strict';

const stop = {};
function browser(t, { speak }) {
  const captions = new Set();
  const element = () => {
    const node = { dataset: {}, isConnected: false, setAttribute() {}, append() {}, remove() { node.isConnected = false; captions.delete(node); } };
    return node;
  };
  globalThis.document = {
    hidden: false, addEventListener() {}, querySelector() { return null; },
    createElement: element, body: { append(node) { node.isConnected = true; captions.add(node); } },
  };
  globalThis.window = { addEventListener() {}, speechSynthesis: {} };
  globalThis.speechSynthesis = { getVoices: () => [], speak, cancel() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  t.after(() => {
    stop.narration?.();
    for (const name of ['Audio', 'SpeechSynthesisUtterance', 'speechSynthesis', 'document', 'window']) delete globalThis[name];
  });
  return captions;
}

test('a recorded take that stops arriving ends instead of holding the voice channel for good', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const spoken = [];
  const captions = browser(t, { speak: utterance => spoken.push(utterance.text) });
  const takes = [];
  // The take starts, plays its first moments, and then the connection stalls: no ended, no error.
  globalThis.Audio = class {
    constructor() { this.currentTime = 0; takes.push(this); }
    play() { return Promise.resolve(); }
    pause() {} removeAttribute() {} load() {}
  };
  const { playScript, narrationPlaying, stopNarration } = await import('../public/narrator.js');
  const { duoIntros } = await import('../public/duo-scripts.js');
  const { setSubtitles } = await import('../public/device.js');
  stop.narration = stopNarration;
  setSubtitles(true);
  t.after(() => setSubtitles(false));

  let ended = 0;
  playScript('classic', duoIntros.classic, { onDone: () => ended++ });
  assert.equal(takes.length, 1, 'the recorded take is used');
  takes[0].currentTime = 0.4;
  takes[0].ontimeupdate();
  assert.equal(narrationPlaying(), 'classic');
  assert.equal(captions.size, 1, 'the first line is captioned');
  // Ordinary playback keeps reporting progress and is never cut short.
  for (let second = 1; second <= 20; second++) {
    t.mock.timers.tick(1000);
    takes[0].currentTime = 0.4 + second;
    takes[0].ontimeupdate();
  }
  assert.equal(narrationPlaying(), 'classic', 'a take that is still playing carries on');
  assert.equal(ended, 0);
  // Now it stalls.
  t.mock.timers.tick(12_000);
  assert.ok(!narrationPlaying(), 'the stalled take lets go of the channel');
  assert.equal(ended, 1, 'whatever was waiting for the hosts to finish carries on, once');
  assert.equal(captions.size, 0, 'its caption is taken down');
  assert.equal(spoken.length, 0, 'a take that had started is not read again by the device voice');
  t.mock.timers.tick(60_000);
  assert.equal(ended, 1);

  // A take that never starts at all (nothing arrives) falls back exactly as a refused one does.
  let fallbackDone = 0;
  playScript('classic', duoIntros.classic, { onDone: () => fallbackDone++ });
  assert.equal(takes.length, 2);
  t.mock.timers.tick(12_000);
  assert.equal(spoken.length, 1, 'the device voice takes over from a take that never began');
});

test('a device voice that never reports the end of a line still moves on to the next', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
  const spoken = [];
  // Some TV browsers accept speech and then fire neither end nor error.
  browser(t, { speak: utterance => spoken.push(utterance) });
  const { playScript, narrationPlaying, stopNarration } = await import('../public/narrator.js');
  stop.narration = stopNarration;

  let ended = 0;
  const lines = [['max', 'First line.'], ['poppy', 'Second line.']];
  playScript('unrecorded-pair', lines, { onDone: () => ended++ });
  assert.equal(spoken.length, 1);
  t.mock.timers.tick(30_000);
  assert.equal(spoken.length, 2, 'the second line starts although the first never reported its end');
  // A voice that does report its end is not hurried and is not advanced twice.
  spoken[1].onend();
  t.mock.timers.tick(200);
  assert.equal(ended, 1);
  assert.ok(!narrationPlaying());
  t.mock.timers.tick(60_000);
  assert.equal(ended, 1, 'the late guard for a finished line does nothing');
  assert.equal(spoken.length, 2);
});
