import test from 'node:test';
import assert from 'node:assert/strict';

test('a failed recorded take starts the device voice only once', async () => {
  const spoken = [];
  const element = () => ({
    dataset: {}, isConnected: false,
    setAttribute() {}, append() {}, remove() {},
  });
  globalThis.document = {
    hidden: false, addEventListener() {}, querySelector() { return null; },
    createElement: element, body: { append(node) { node.isConnected = true; } },
  };
  globalThis.window = { addEventListener() {}, speechSynthesis: {} };
  globalThis.speechSynthesis = {
    getVoices: () => [], speak: utterance => spoken.push(utterance.text), cancel() {},
  };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.Audio = class {
    play() {
      queueMicrotask(() => this.onerror?.());
      return Promise.reject(new Error('Media could not load'));
    }
    pause() {} removeAttribute() {} load() {}
  };

  const { playScript, stopNarration } = await import('../public/narrator.js');
  const { duoIntros } = await import('../public/duo-scripts.js');
  try {
    playScript('classic', duoIntros.classic);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(spoken.length, 1, 'one failure should produce one fallback voice');
    const {showdownCalls} = await import('../public/showdown-calls.js');
    let ended = 0;
    playScript('react-rivalry-empty-1', showdownCalls.empty[0], {recordedOnly:true, onDone:() => ended++});
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(ended, 1, 'failed on-air captain audio settles once');
    assert.equal(spoken.length, 1, 'the device never substitutes a captain voice');
  } finally {
    stopNarration();
    delete globalThis.Audio;
    delete globalThis.SpeechSynthesisUtterance;
    delete globalThis.speechSynthesis;
    delete globalThis.document;
    delete globalThis.window;
  }
});

test('the device reads every host as the same British male presenter', async () => {
  const utterances = [];
  const voices = [
    { name: 'Rishi', lang: 'en-IN' },
    { name: 'Google UK English Female', lang: 'en-GB' },
    { name: 'Google UK English Male', lang: 'en-GB' },
  ];
  globalThis.document = {
    querySelector() { return null; },
    createElement() { return { dataset: {}, setAttribute() {}, append() {}, remove() {} }; },
    body: { append() {} },
  };
  globalThis.window = { speechSynthesis: {} };
  globalThis.speechSynthesis = { getVoices: () => voices, speak: item => utterances.push(item), cancel() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };

  const { playScript, presenterVoice, stopNarration } = await import('../public/narrator.js');
  try {
    for (const host of ['max', 'poppy', 'vesper', 'vince']) playScript('unrecorded-' + host, [[host, 'Welcome to the show.']]);
    assert.equal(utterances.length, 4);
    for (const line of utterances) assert.deepEqual([line.voice.name, line.pitch, line.rate], ['Google UK English Male', 1, 1.04]);

    // Named voices, Android's own spelling of the language, and devices with no voice known to be male.
    const picks = names => { voices.splice(0, voices.length, ...names.map(([name, lang = 'en-GB']) => ({ name, lang }))); return presenterVoice()?.name; };
    assert.equal(picks([['Serena'], ['Daniel']]), 'Daniel');
    assert.equal(picks([['Microsoft Sonia Online (Natural)'], ['Microsoft Ryan Online (Natural)']]), 'Microsoft Ryan Online (Natural)');
    assert.equal(picks([['English United States', 'en_US'], ['English United Kingdom', 'en_GB']]), 'English United Kingdom');
    assert.equal(picks([['Kate'], ['English (UK)']]), 'English (UK)');
    assert.equal(picks([['Samantha', 'en-US']]), undefined, 'the device picks its own voice for British English');
    picks([['Kate']]);
    playScript('unrecorded-kate', [['poppy', 'Welcome to the show.']]);
    assert.deepEqual([utterances.at(-1).voice.name, utterances.at(-1).pitch], ['Kate', 0.85]);
  } finally {
    stopNarration();
    delete globalThis.SpeechSynthesisUtterance;
    delete globalThis.speechSynthesis;
    delete globalThis.document;
    delete globalThis.window;
  }
});

test('the TV reader waits for a host, cancels quietly, and falls back once for an unavailable fragment', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clips = [], utterances = [];
  const api = { getVoices: () => [], speak: u => utterances.push(u), cancel: () => cancellations++ };
  let cancellations = 0, started = 0;
  globalThis.document = {
    hidden: false, querySelector() { return null; },
    createElement() { return { dataset: {}, setAttribute() {}, append() {}, remove() {} }; },
    body: { append() {} },
  };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = api;
  globalThis.window = { speechSynthesis: api, SpeechSynthesisUtterance };
  globalThis.Audio = class {
    constructor(url) { this.url = url; clips.push(this); }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; } removeAttribute() {} load() {}
  };
  const { playScript, readAloud, stopReading, stopNarration } = await import('../public/narrator.js');
  const { duoIntros } = await import('../public/duo-scripts.js');
  try {
    playScript('classic', duoIntros.classic);
    const parts = [{ text: 'Where?', url: '/one.mp3' }, { text: 'Lake', url: '/two.mp3' }, { text: 'Hill', url: '/three.mp3' }];
    readAloud('Where? Lake. Hill.', parts);
    // Even a long intro keeps sole ownership of the audio channel.
    for (let i = 0; i < 45; i++) t.mock.timers.tick(250);
    assert.equal(clips.length, 1);
    assert.equal(utterances.length, 0);
    stopReading();
    assert.equal(cancellations, 0);
    readAloud('Where? Lake. Hill.', parts, { onStart: () => started++ });
    clips[0].onended();
    t.mock.timers.tick(700);
    assert.equal(clips[1].url, '/one.mp3');
    clips[1].onplaying(); clips[1].onended();
    const fail = clips[2].onerror;
    fail(); fail();
    assert.deepEqual(utterances.map(item => item.text), ['Lake']);
    utterances[0].onstart(); utterances[0].onend();
    assert.equal(clips[3].url, '/three.mp3');
    clips[3].onplaying();
    assert.equal(started, 1);
    const ended = clips[3].onended;
    stopReading();
    ended();
    assert.ok(clips[3].paused);
    assert.equal(clips.length, 4);
  } finally {
    stopNarration();
    for (const name of ['Audio','SpeechSynthesisUtterance','speechSynthesis','document','window']) delete globalThis[name];
  }
});

test('turning Sound off interrupts a live reaction and preserves a separately requested guide', async () => {
  const clips = [];
  globalThis.window = {};
  globalThis.document = { querySelector: () => null };
  globalThis.Audio = class {
    constructor() { clips.push(this); }
    play() {} pause() { this.paused = true; } removeAttribute() {} load() {}
  };
  const { playScript, stopGameCommentary, stopNarration, narrationPlaying } = await import('../public/narrator.js');
  try {
    playScript('react-count-roles-1', [['vesper','Look at your phone.']]);
    stopGameCommentary();
    assert.ok(clips[0].paused);
    assert.equal(narrationPlaying(), undefined);
    const { duoIntros } = await import('../public/duo-scripts.js');
    playScript('classic', duoIntros.classic);
    stopGameCommentary();
    assert.ok(!clips[1].paused);
    assert.equal(narrationPlaying(), 'classic');
  } finally {
    stopNarration();
    for (const name of ['Audio','window','document']) delete globalThis[name];
  }
});
