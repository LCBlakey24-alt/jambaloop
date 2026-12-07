import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { debateScenarios } from '../debate-scenarios.js';
import { publicPrompt } from '../public/public-prompt.js';
import { createPromptReader } from '../public/prompt-reader.js';

const pitch = (scenario, phase = 'debate-first') => ({
  code: 'ROOM', game: 2, mode: 'debate', index: 1, phase,
  party: { scenario, votes: ['SECRET BALLOT'], speakers: ['PRIVATE NAME'] },
});

test('each recorded Floor Time draw reads only the two published choices in display order', () => {
  let draws = 0;
  for (const id of ['long-weekend', 'rainy-reunion', 'lucky-tickets', 'dinner-help', 'scenic-route', 'everyday-magic']) {
    const { premise, choices } = debateScenarios.find(scenario => scenario.id === id);
    for (const first of choices) for (const second of choices) {
      if (first === second) continue;
      const state = pitch({ id, premise, choices: [first, second] });
      const [,text,clips] = publicPrompt(state);
      assert.equal(text, `${premise} ${first}. ${second}.`);
      assert.deepEqual(clips.map(item => item.text), [premise, first, second]);
      for (const item of clips) assert.ok(existsSync(new URL('../public' + item.url, import.meta.url)));
      draws++;
    }
  }
  assert.equal(draws, 120);
});

test('changed wording and legacy Floor Time snapshots use the exact displayed text', () => {
  const revised = pitch({ id: 'long-weekend', premise: 'Which hotel?', choices: ['An igloo', 'A sandcastle'] });
  assert.equal(publicPrompt(revised)[2], undefined);
  delete revised.party.scenario;
  revised.party.topic = ['Which hotel?', 'An igloo', 'A sandcastle'];
  assert.equal(publicPrompt(revised)[1], 'Which hotel? An igloo. A sandcastle.');
  revised.party.topic.push('Unexpected extra');
  assert.equal(publicPrompt(revised), undefined);
});

test('only explicitly public modes, phases and fields can produce spoken text', () => {
  const party = { prompt: 'Which has more?', options: ['A lake', 'A river'], advice: 'Secret', groups: ['Secret'], values: [100, 2], counts: [1, 0] };
  const state = { game: 1, index: 2, mode: 'moreless', phase: 'moreless-vote', party };
  assert.equal(publicPrompt(state)[1], 'Which has more? A lake. A river.');
  for (const mode of ['bluff', 'potato', 'tracks', 'bloodmoon', 'sketch', 'dontlook', 'quizrace', 'unknown']) {
    for (const phase of ['question', 'party-write', 'rare-write', 'brain-question', 'debate-first']) {
      assert.equal(publicPrompt({ ...state, mode, phase, question: { prompt: 'Secret' } }), undefined);
    }
  }
  for (const phase of ['debate-second', 'debate-vote', 'debate-reveal', 'finished']) assert.equal(publicPrompt({ ...pitch({}), phase }), undefined);
  assert.equal(publicPrompt({ ...state, phase: 'moreless-reveal' }), undefined);
  assert.equal(publicPrompt({ ...state, privateQuestions: true }), undefined);
});

test('SSE, reconnect and reload only read each heard round once, while a muted or stale round cannot begin', () => {
  let now = 1000, last, stopped = 0;
  const jobs = [];
  const options = { now: () => now, remembered: () => last, remember: key => { last = key; }, speak: (...args) => jobs.push(args), stop: () => stopped++ };
  const reader = createPromptReader(options);
  const a = ['ROOM/1/0', 'Prompt A'], b = ['ROOM/1/1', 'Prompt B'];
  const open = { enabled: true, expires: 2000 };
  reader.update(a, { enabled: false });
  assert.equal(jobs.length, 0);
  reader.update(a, open); reader.update(a, open);
  assert.equal(jobs.length, 1);
  reader.update(a, { enabled: false });
  assert.equal(stopped, 1);
  assert.equal(jobs[0][2].allowed(), false);
  reader.update(a, open);
  jobs[1][2].onStart();
  reader.cancel();
  reader.update(a, open);
  createPromptReader(options).update(a, open);
  assert.equal(jobs.length, 2);
  now = 2050;
  reader.update(b, open);
  assert.equal(jobs.length, 2);
  reader.update(b, { enabled: true, expires: 2100 });
  now = 2100;
  assert.equal(jobs[2][2].allowed(), false);
  reader.update(b, { enabled: true, expires: 2200 });
  assert.equal(jobs[2][2].allowed(), true, 'a host timer extension updates the pending cue');
  assert.equal(jobs.length, 3);
  reader.update(undefined, { enabled: true });
  assert.equal(jobs[2][2].allowed(), false);
});

test('a new phase cancels the previous recording before the next one starts', () => {
  const events = [];
  const reader = createPromptReader({ speak: text => events.push(text), stop: () => events.push('stop') });
  reader.update(['A', 'first'], { enabled: true });
  reader.update(['B', 'second'], { enabled: true });
  reader.update(undefined, { enabled: true });
  assert.deepEqual(events, ['first', 'stop', 'second', 'stop']);
});
