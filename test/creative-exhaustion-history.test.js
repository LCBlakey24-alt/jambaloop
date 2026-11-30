import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import {samePagePrompts, startSamePageRound} from '../same-page.js';
import {afterHoursSamePage} from '../after-hours.js';
import {topAnswersPrompts, startTopAnswersRound, chooseTopAnswersPrompt} from '../top-answers.js';
import {questionHistoryId} from '../public/question-history.js';

const cases = [
  {name: 'Same Page Family', bank: samePagePrompts, prefix: 'samepage:', afterDark: false,
    start: startSamePageRound, prompt: room => room.party.prompt},
  {name: 'Same Page After Hours', bank: afterHoursSamePage, prefix: 'samepage:', afterDark: true,
    start: startSamePageRound, prompt: room => room.party.prompt},
  {name: 'Top Answers', bank: topAnswersPrompts.map(item => item.prompt), prefix: 'topanswers:',
    start: startTopAnswersRound, prompt: room => room.party.prompt.prompt},
];

function firstRandom(t) {
  const rng = t.mock.method(crypto, 'randomInt', () => 0);
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}

for (const spec of cases) {
  test(spec.name + ' rotates an exhausted bank, including carried rematch and playlist history', t => {
    firstRandom(t);
    const unrelated = 'another-game-history';
    const seen = new Set([unrelated, ...spec.bank.map(questionHistoryId)]);
    let room = {seen, afterDark: spec.afterDark, game: 1, index: 0};
    const firstCycle = new Set();
    for (let turn = 0; turn < spec.bank.length + 2; turn++) {
      // Rematch and Game Night reset round state while retaining the room history.
      if (turn === 2 || turn === spec.bank.length) room = {seen, afterDark: spec.afterDark, game: room.game + 1, index: 0};
      spec.start(room, () => {});
      const prompt = spec.prompt(room);
      assert.equal(prompt, spec.bank[turn % spec.bank.length], 'least recently played eligible prompt at turn ' + turn);
      if (turn < spec.bank.length) firstCycle.add(prompt);
      assert.equal(room.seen, seen, 'room history is retained, not replaced');
      assert.equal(seen.size, spec.bank.length + 1, 'replaying does not grow duplicate history aliases');
      assert.ok(seen.has(unrelated));
      room.index++;
    }
    assert.equal(firstCycle.size, spec.bank.length);
  });

  test(spec.name + ' honours old prefixed/raw history and the newest of mixed aliases', t => {
    firstRandom(t);
    for (const historyKey of [prompt => spec.prefix + prompt, prompt => prompt]) {
      const seen = new Set(spec.bank.map(historyKey));
      const room = {seen, afterDark: spec.afterDark};
      for (let turn = 0; turn < 3; turn++) {
        spec.start(room, () => {});
        assert.equal(spec.prompt(room), spec.bank[turn]);
        assert.ok(seen.has(questionHistoryId(spec.bank[turn])));
      }
      assert.equal(seen.size, spec.bank.length, 'legacy entries are replaced by the stable opaque identifier');
    }
    const seen = new Set(spec.bank.map(questionHistoryId));
    seen.add(spec.prefix + spec.bank[0]); // It was replayed recently in an older running room.
    const room = {seen, afterDark: spec.afterDark};
    spec.start(room, () => {});
    assert.equal(spec.prompt(room), spec.bank[1], 'a newer legacy alias must outweigh an old opaque ID');
  });

  test(spec.name + ' selects unseen content first and safely starts without prior history', t => {
    firstRandom(t);
    const last = spec.bank.at(-1);
    const room = {seen: new Set(spec.bank.slice(0, -1).map(questionHistoryId)), afterDark: spec.afterDark};
    spec.start(room, () => {});
    assert.equal(spec.prompt(room), last);
    spec.start(room, () => {});
    assert.equal(spec.prompt(room), spec.bank[0], 'after the fresh item, recycle the oldest one');
    const newcomer = {afterDark: spec.afterDark};
    spec.start(newcomer, () => {});
    assert.ok(newcomer.seen instanceof Set);
    assert.ok(spec.bank.includes(spec.prompt(newcomer)));
  });
}

test('Same Page history from the other edition never changes which bank is eligible', t => {
  firstRandom(t);
  const seen = new Set([...samePagePrompts, ...afterHoursSamePage].map(questionHistoryId));
  const family = {seen, afterDark: false};
  startSamePageRound(family, () => {});
  assert.equal(family.party.prompt, samePagePrompts[0]);
  const adult = {seen, afterDark: true};
  startSamePageRound(adult, () => {});
  assert.equal(adult.party.prompt, afterHoursSamePage[0]);
  startSamePageRound(family, () => {});
  assert.equal(family.party.prompt, samePagePrompts[1]);
  startSamePageRound(adult, () => {});
  assert.equal(adult.party.prompt, afterHoursSamePage[1]);
});

test('the public Top Answers selector remains read-only and keeps existing history identifiers', () => {
  const seen = new Set(topAnswersPrompts.map(item => item.historyId));
  const before = [...seen];
  const chosen = chooseTopAnswersPrompt(seen);
  assert.equal(chosen.historyId, questionHistoryId(chosen.prompt));
  assert.deepEqual([...seen], before);
  assert.ok(topAnswersPrompts.includes(chooseTopAnswersPrompt()));
});
