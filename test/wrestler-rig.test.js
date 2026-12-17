// Wrestler rig prototype (prototypes/wrestler-rig, 17 December 2026): the pose solver is deterministic and never
// stretches a limb. Prototype only; the game does not load the rig. Note: docs/WRESTLER_RIG_PROTOTYPE_2026-12-17.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BONES, BONE_IDS, MOVES, MOVE_IDS, makeBody, solveMove, keyframeTimes, effectsAt} from '../prototypes/wrestler-rig/rig.js';
import {LOOKS} from '../prototypes/wrestler-rig/looks.js';

const goliath = makeBody(LOOKS['glitter-goliath']);
const nightjar = makeBody(LOOKS['neon-nightjar']);
// Both ways round: each wrestler as attacker, from their own side of the ring.
const CASTS = [
  {atk:{body:goliath, side:-1}, def:{body:nightjar, side:1}},
  {atk:{body:nightjar, side:1}, def:{body:goliath, side:-1}},
];
const BONE = Object.fromEntries(BONES.map(b => [b.id, b]));

/** Every keyframe time, the midpoints between them, and a fine grid, for one move. */
function sampleTimes(move) {
  const keys = keyframeTimes(move);
  const times = new Set(keys);
  for (let i = 1; i < keys.length; i++) times.add((keys[i - 1] + keys[i]) / 2);
  for (let i = 0; i <= 40; i++) times.add(move.duration * i / 40);
  return [...times].sort((a, b) => a - b);
}

test('the move library has the moves the prototype shows', () => {
  for (const id of ['idle', 'walkin', 'punch', 'kick', 'clothesline', 'dropkick', 'bodyslam', 'suplex', 'pin', 'victory']) {
    assert.ok(MOVES[id], id);
  }
  assert.deepEqual(MOVE_IDS.length, 10);
});

test('the pose solver is deterministic and keeps no hidden state', () => {
  for (const id of MOVE_IDS) {
    const move = MOVES[id];
    const times = sampleTimes(move);
    for (const cast of CASTS) {
      const forward = times.map(t => solveMove(move, t, cast));
      const again = times.map(t => solveMove(move, t, cast));
      const backward = [...times].reverse().map(t => solveMove(move, t, cast)).reverse();
      assert.deepEqual(again, forward, `${id}: same inputs, same bones`);
      assert.deepEqual(backward, forward, `${id}: order of evaluation does not matter`);
      assert.deepEqual(times.map(t => effectsAt(move, t)), times.map(t => effectsAt(move, t)), `${id}: effects repeat`);
    }
  }
});

test('bone lengths never change in any keyframe of any move (no stretching limbs)', () => {
  let checked = 0;
  for (const id of MOVE_IDS) {
    const move = MOVES[id];
    for (const cast of CASTS) for (const t of sampleTimes(move)) {
      const solved = solveMove(move, t, cast);
      for (const role of ['atk', 'def']) {
        const body = cast[role].body;
        const bones = solved[role].bones;
        for (const boneId of BONE_IDS) {
          const b = bones[boneId];
          for (const v of [b.x0, b.y0, b.x1, b.y1, b.a]) assert.ok(Number.isFinite(v), `${id} t=${t} ${role}.${boneId} is finite`);
          const length = Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
          assert.ok(Math.abs(length - body.lengths[boneId]) < 1e-9, `${id} t=${t} ${role}.${boneId}: ${length} ≠ ${body.lengths[boneId]}`);
          // Each joint stays where it belongs on its parent: the skeleton never comes apart.
          const parent = BONE[boneId].parent;
          if (parent) {
            const p = bones[parent], at = BONE[boneId].at;
            assert.ok(Math.hypot(p.x0 + (p.x1 - p.x0) * at - b.x0, p.y0 + (p.y1 - p.y0) * at - b.y0) < 1e-9, `${id} t=${t} ${role}.${boneId} joint`);
          }
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 20000, `checked ${checked} bones`);
});

test('a wrestler keeps the same proportions in every move', () => {
  for (const cast of CASTS) for (const role of ['atk', 'def']) {
    const lengths = new Set();
    for (const id of MOVE_IDS) for (const t of keyframeTimes(MOVES[id])) {
      const bones = solveMove(MOVES[id], t, cast)[role].bones;
      lengths.add(BONE_IDS.map(b => Math.hypot(bones[b].x1 - bones[b].x0, bones[b].y1 - bones[b].y0).toFixed(9)).join(','));
    }
    assert.equal(lengths.size, 1, `${cast[role].body.name} has one set of bone lengths`);
  }
});

test('paired moves: a held wrestler rides the holder rigidly, and nobody sinks into the mat', () => {
  for (const id of ['bodyslam', 'suplex']) {
    const move = MOVES[id];
    let held = 0;
    for (const t of sampleTimes(move)) {
      const solved = solveMove(move, t, CASTS[0]);
      const pose = solved.def.pose;
      if (pose.attachW === 1) {
        held++;
        // The held body's hips sit exactly on the holder's bone frame at the keyed offset: no drift, no slack.
        const spine = solved.atk.bones[pose.abone], s = solved.atk.body.scale, f = solved.atk.facing;
        const dx = Math.sin(spine.a * Math.PI / 180), dy = Math.cos(spine.a * Math.PI / 180);
        const x = spine.x0 + dx * pose.ay * s + f * dy * pose.ax * s, y = spine.y0 + dy * pose.ay * s - f * dx * pose.ax * s;
        assert.ok(Math.hypot(solved.def.bones.pelvis.x0 - x, solved.def.bones.pelvis.y0 - y) < 1e-9, `${id} t=${t}: held rigidly`);
      }
    }
    assert.ok(held > 5, `${id} has a held phase`);
  }
  for (const id of MOVE_IDS) for (const cast of CASTS) for (const t of sampleTimes(MOVES[id])) {
    const solved = solveMove(MOVES[id], t, cast);
    for (const role of ['atk', 'def']) {
      if (solved[role].pose.attachW > 0) continue;
      const low = Math.min(...BONE_IDS.map(b => Math.min(solved[role].bones[b].y0, solved[role].bones[b].y1)));
      assert.ok(low > -2, `${id} t=${t} ${role} is not below the mat (${low})`);
    }
  }
});
