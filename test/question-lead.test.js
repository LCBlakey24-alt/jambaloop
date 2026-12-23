// The question stands alone for five seconds; then its answers open and its timer starts, on the TV and phones together
// (owner, 23 December 2026). Node's test workers have no lead unless a test asks for one, as this file does.
import assert from 'node:assert/strict';
import test from 'node:test';
import { questionLead } from '../room-clock.js';
import { roomOn, startServer } from './fair-absent-helpers.js';
import { QUESTION_LEAD_MS, answerAreas, hasLead, leadLeft } from '../public/question-lead.js';
import { queuedSettings } from '../public/night-settings.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const server = await startServer({ JAMBALOOP_QUESTION_LEAD_MS: '1500' });
test.after(() => server.stop());
async function begin(mode, extra = {}) {
  const { body: made } = await server.call('', { body: { ...queuedSettings(mode, 'club'), seconds: 30, ...extra } });
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) keys.push((await server.call(`/${made.code}/join`, { body: { name } })).body.key);
  const room = roomOn(server, { code: made.code, host: made.host, keys });
  for (let i = 0; i < 8 && !hasLead((await room.state()).phase); i++) assert.ok((await room.press()).status < 300);
  return room;
}

test('the lead is five seconds on a real server, none in test workers, and a test server may choose', () => {
  assert.equal(QUESTION_LEAD_MS, 5000);
  assert.equal(questionLead({}), 5000);
  assert.equal(questionLead({ NODE_TEST_CONTEXT: 'child' }), 0);
  assert.equal(questionLead({ JAMBALOOP_QUESTION_LEAD_MS: '0' }), 0);
  assert.equal(questionLead({ JAMBALOOP_QUESTION_LEAD_MS: '250', NODE_TEST_CONTEXT: 'child' }), 250);
  assert.equal(questionLead({ JAMBALOOP_QUESTION_LEAD_MS: 'soon' }), 5000);
});

test('leadLeft counts down to the answers, holds while paused, and is nothing for a running clock', () => {
  assert.equal(leadLeft({ phase: 'question', opened: 5000 }, 2000), 3000);
  assert.equal(leadLeft({ phase: 'question', opened: 5000 }, 9000), 0);
  assert.equal(leadLeft({ phase: 'question', opened: 5000, pausedAt: 4000 }, 90000), 1000);
  for (const phase of ['reveal', 'party-potato', 'catch-leg', 'edge-drop', 'spotlight-answer', 'lobby']) assert.equal(leadLeft({ phase, opened: 5000 }, 0), 0, phase);
  assert.match(answerAreas, /\.answers.*\.moreless-options.*\.edge-options/);
});

for (const mode of ['classic', 'knockout', 'moreless', 'brain', 'rare', 'spotlight', 'edge', 'soclose', 'wayoff']) {
  test(`${mode}: no answers count before they open, and the timer is whole when they do`, async () => {
    const room = await begin(mode), s = await room.state();
    assert.ok(hasLead(s.phase), s.phase);
    assert.ok(s.opened > s.now, 'the answers open later than the question');
    assert.equal(s.ends - s.opened, 30000, 'the whole timer starts with the answers');
    const early = s.phase === 'question' ? await room.answer(room.keys[0], 1, s) : await room.party(room.keys[0], { action: 'answer', option: 1, choice: 1, reply: 'tea' }, s);
    assert.equal(early.status, 409);
    assert.equal(early.body.error, 'The answers open in a moment.');
    const after = await room.state();
    assert.equal(after.answered || after.party?.answered || after.party?.submissions || 0, 0);
  });
}

test('an answer is refused with a plain reason, then taken once the answers are open', async () => {
  const room = await begin('classic'), s = await room.state(room.keys[0]);
  const send = () => room.answer(room.keys[0], 1, s);
  const early = await send();
  assert.equal(early.status, 409);
  assert.equal(early.body.error, 'The answers open in a moment.');
  await wait(Math.max(0, s.opened - Date.now()) + 30);
  assert.ok((await send()).status < 300);
});

test('Next during the lead opens the answers at once and never skips the question', async () => {
  const room = await begin('classic'), s = await room.state();
  assert.ok(s.opened > s.now);
  assert.equal((await room.press()).status, 204);
  const opened = await room.state();
  assert.equal(opened.phase, 'question');
  assert.equal(opened.index, s.index);
  assert.ok(opened.opened <= opened.now);
  assert.equal(opened.ends - opened.opened, 30000);
  await room.press();
  assert.equal((await room.state()).phase, 'reveal');
});

test('a pause during the lead holds what is left of it', async () => {
  const room = await begin('classic');
  const clock = async paused => { const at = await room.state(); return room.post('/pause', room.host, { game: at.game, phase: at.phase, index: at.index, clockVersion: at.clockVersion, paused }); };
  assert.equal((await clock(true)).status, 204);
  const held = await room.state(), left = leadLeft(held, held.now);
  assert.ok(left > 0);
  await wait(1600);
  assert.equal(leadLeft(await room.state(), Date.now()), left);
  assert.equal((await clock(false)).status, 204);
  const again = await room.state();
  assert.ok(leadLeft(again, again.now) > 0);
  assert.equal(again.ends - again.opened, 30000);
});

test('an untimed question has the lead too', async () => {
  const room = await begin('classic', { seconds: 0 }), s = await room.state();
  assert.equal(s.ends, 0);
  assert.ok(s.opened > s.now);
});
