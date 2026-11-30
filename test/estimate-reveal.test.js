import assert from 'node:assert/strict';
import test from 'node:test';
import {clearEstimateTimers, estimateStage, scheduleEstimateStages} from '../estimate-reveal.js';
import {revealPlan} from '../public/so-close-reveal.js';

const makeRoom = (mode = 'soclose', version = 2) => ({
  mode, phase:'reveal', game:3, index:1,
  estimateReveal:{starts:10_000, count:2, version, skipped:false},
});
const deadlines = room => {
  const plan = revealPlan(room.estimateReveal);
  return [room.estimateReveal.starts + plan.duration - plan.actual, room.estimateReveal.starts + plan.duration];
};

// Timer delivery and the wall clock are separate: a real timeout can run one
// millisecond before Date.now reaches the authoritative publication deadline.
function withClock(t, run) {
  let now = 10_000;
  const pending = new Set();
  const wall = t.mock.method(Date, 'now', () => now);
  const timer = t.mock.method(globalThis, 'setTimeout', (callback, delay) => {
    const handle = {callback, delay};
    pending.add(handle);
    return handle;
  });
  const cancel = t.mock.method(globalThis, 'clearTimeout', handle => pending.delete(handle));
  try {
    run({pending,
      fire(handle, at) {
        assert.ok(pending.delete(handle), 'The callback belongs to a pending timeout');
        now = at;
        handle.callback();
      },
      queued(handle, at) { now = at; handle.callback(); },
    });
  } finally {
    cancel.mock.restore();
    timer.mock.restore();
    wall.mock.restore();
  }
}

test('estimate answer and outcome gates stay closed until their separate deadlines', () => {
  for (const mode of ['soclose', 'wayoff']) for (const version of [undefined, 2]) {
    const room = makeRoom(mode, version);
    if (version === undefined) delete room.estimateReveal.version;
    const [answerAt, resultsAt] = deadlines(room);
    assert.equal(estimateStage(room, answerAt - 1), 'guesses');
    assert.equal(estimateStage(room, answerAt), 'answer');
    assert.equal(estimateStage(room, resultsAt - 1), 'answer');
    assert.equal(estimateStage(room, resultsAt), 'results');
  }
});

test('early estimate callbacks rearm both deadlines without publishing the previous stage', t => {
  withClock(t, clock => {
    const room = makeRoom();
    const [answerAt, resultsAt] = deadlines(room);
    const published = [];
    scheduleEstimateStages(room, () => published.push({stage:estimateStage(room), at:Date.now()}));
    assert.equal(clock.pending.size, 2);
    for (const [slot, at, stage] of [[0, answerAt, 'answer'], [1, resultsAt, 'results']]) {
      const before = published.length;
      const first = room.estimateTimers[slot];
      clock.fire(first, at - 1);
      assert.equal(published.length, before, 'An early callback cannot publish a stale stage');
      const retry = room.estimateTimers[slot];
      assert.notEqual(retry, first, 'The replacement timeout remains tracked for cancellation');
      assert.ok(clock.pending.has(retry));
      assert.equal(retry.delay, 1);
      // A second early delivery must remain safe too, rather than consuming the
      // one opportunity to release the answer or the final outcome.
      clock.fire(retry, at - 1);
      const last = room.estimateTimers[slot];
      assert.notEqual(last, retry);
      assert.equal(last.delay, 1);
      assert.equal(published.length, before);
      clock.fire(last, at);
      assert.deepEqual(published.at(-1), {stage, at});
      assert.equal(published.length, before + 1);
    }
    assert.deepEqual(published.map(entry => entry.stage), ['answer', 'results']);
    assert.equal(clock.pending.size, 0);
  });
});

test('clearing a reveal cancels its replacement timeout and prevents queued callbacks from rearming', t => {
  withClock(t, clock => {
    const room = makeRoom();
    const [answerAt] = deadlines(room);
    const published = [];
    scheduleEstimateStages(room, () => published.push(estimateStage(room)));
    clock.fire(room.estimateTimers[0], answerAt - 1);
    const retry = room.estimateTimers[0];
    clearEstimateTimers(room);
    assert.equal(room.estimateTimers, undefined);
    assert.equal(clock.pending.size, 0);
    clock.queued(retry, answerAt - 1);
    clock.queued(retry, answerAt);
    assert.equal(clock.pending.size, 0);
    assert.deepEqual(published, []);
  });
});

test('stale or skipped reveal callbacks neither publish nor schedule another timeout', t => {
  const changes = [
    room => { room.phase = 'question'; },
    room => { room.game++; },
    room => { room.index++; },
    room => { room.estimateReveal.starts++; },
    room => { room.estimateReveal.skipped = true; },
  ];
  for (const change of changes) withClock(t, clock => {
    const room = makeRoom();
    const [answerAt, resultsAt] = deadlines(room);
    const published = [];
    scheduleEstimateStages(room, () => published.push(estimateStage(room)));
    const [answer, results] = room.estimateTimers;
    change(room);
    clock.fire(answer, answerAt - 1);
    assert.equal(clock.pending.size, 1, 'An obsolete early callback does not rearm');
    clock.fire(results, resultsAt);
    assert.equal(clock.pending.size, 0);
    assert.deepEqual(published, []);
  });
});

test('rescheduling the same reveal invalidates callbacks captured by the previous schedule', t => {
  withClock(t, clock => {
    const room = makeRoom();
    const [answerAt] = deadlines(room);
    const published = [];
    const publish = () => published.push(estimateStage(room));
    scheduleEstimateStages(room, publish);
    const old = room.estimateTimers[0];
    scheduleEstimateStages(room, publish);
    const current = room.estimateTimers[0];
    assert.equal(clock.pending.size, 2);
    clock.queued(old, answerAt - 1);
    clock.queued(old, answerAt);
    assert.equal(clock.pending.size, 2);
    assert.equal(room.estimateTimers[0], current);
    assert.deepEqual(published, []);
    clock.fire(current, answerAt);
    assert.deepEqual(published, ['answer']);
    clearEstimateTimers(room);
  });
});
