import assert from 'node:assert/strict';
import {test} from 'node:test';
import {closestStep, createDraft, estimateFloor, ESTIMATE_LIMIT} from '../public/answer-controls.js';
import {drawWheelTwist} from '../public/quiz-twists.js';
import {canSetScore} from '../public/scoring.js';
import {makeRoom, startServer, until} from './fair-absent-helpers.js';

test('ordinary number quizzes keep a zero floor, custom ones share a signed floor without giving hints', () => {
  const question = {type:'estimate', category:'custom'};
  assert.equal(createDraft(question), 0);
  assert.equal(estimateFloor({...question, min:-30}), -ESTIMATE_LIMIT);
  assert.equal(estimateFloor({...question, min:20}), estimateFloor(question));
  assert.equal(closestStep(question, 0, -10), -10);
  assert.equal(closestStep(question, -ESTIMATE_LIMIT, -1), -ESTIMATE_LIMIT);
  assert.equal(closestStep({...question, category:'science'}, 0, -1), 0);
});

test('fixed-rule estimate shows omit adjustable quiz scoring', () => {
  for (const mode of ['soclose', 'wayoff']) assert.equal(canSetScore(mode), false);
  for (const mode of ['classic', 'wheel', 'dice']) assert.equal(canSetScore(mode), true);
});

test('estimate-only spins recycle three usable twists, including after restoring a stranded Danger', () => {
  for (const bag of [[], ['danger']]) {
    const spins = Array.from({length:15}, (_, index) => drawWheelTwist(bag, {
      index, questionType:'estimate', estimateOnly:true, pick: n => n - 1,
    }));
    assert.notEqual(spins[0], 'steal');
    for (let i = 0; i < spins.length; i += 3) {
      assert.deepEqual(spins.slice(i, i + 3).sort(), ['double', 'steal', 'straight']);
    }
    assert.deepEqual(bag, []);
  }
  const mixed = ['danger'];
  assert.equal(drawWheelTwist(mixed, {index:2, questionType:'estimate', pick:()=>0}), 'straight');
  assert.equal(drawWheelTwist(mixed, {index:3, questionType:'choice', pick:()=>0}), 'danger');
});

test('the real wheel draws from a fresh estimate bag after spin three', async t => {
  const server = await startServer({TEST_WHEEL_TWISTS:''});
  t.after(() => server.stop());
  const g = await makeRoom(server, {mode:'wheel', category:'mixed', count:5, seconds:0, format:'estimate'}, ['Ava','Ben']);
  const phase = name => until(async () => {
    const state = await g.state();
    return state.phase === name && state;
  }, name);
  assert.equal((await g.press()).status, 204);
  const twists = [];
  for (let i = 0; i < 5; i++) {
    const at = await phase('ready');
    assert.equal((await g.post('/roll', g.host, {game:at.game, index:at.index})).status, 204);
    const question = await phase('question');
    assert.equal(question.question.type, 'estimate');
    twists.push(question.twist.twist);
    for (const [n, key] of g.keys.entries()) assert.equal((await g.answer(key, 20 + n, question)).status, 204);
    if ((await g.state()).phase === 'question') assert.equal((await g.press(g.host, question)).status, 204);
    const reveal = await phase('reveal');
    if (i < 4) assert.equal((await g.press(g.host, reveal)).status, 204);
  }
  assert.deepEqual(twists.slice(0, 3).sort(), ['double', 'steal', 'straight']);
  assert.ok(!twists.includes('danger'));
  assert.notEqual(twists[3], twists[4]);
});
