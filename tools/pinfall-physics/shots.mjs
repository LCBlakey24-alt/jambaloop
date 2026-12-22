// The repeatable mixed-shot batch for the weighted lab. Pure data and seeded arithmetic: the same seed always
// builds the same inputs, so the batch is a regression record, not a random sample.
import {rackPins, LANE} from '../../public/strike-sim.js';
import {seededUnit, jitterRack, houseFor, labLane} from './simulate.mjs';

export const IDEAL = 0.78; // power giving about 8.1 m/s (18 mph), a typical league speed
const POCKET = 0.07; // ball centre at the head-pin row for the 1–3 pocket (right-handed side)

// Scatter: how far a seeded variation may move each input (uniform ±). "tight" is a near-perfect stop of the
// meters; "human" is an ordinary throw.
const tight = {aim: 0.006, power: 0.01, release: 0};
const human = {aim: 0.03, power: 0.06, release: 0.15};

const pinsOf = numbers => rackPins().filter(p => numbers.includes(p.n));
const at = n => rackPins().find(p => p.n === n).x;

/**
 * Each shot: a label, the group it reports under, the nominal inputs (target = ball line at the head-pin row in
 * metres, spot, power 0–1, release −1…1) and the scatter. Second-ball shots carry the standing pins.
 */
export const shots = [
  {group: 'Head-on', label: 'Head-on, ideal power', spot: 0, target: 0, power: IDEAL, scatter: tight},
  {group: 'Head-on', label: 'Head-on, full power', spot: 0, target: 0, power: 1, scatter: tight},
  {group: 'Pocket', label: 'Pocket 1–3, ideal power, perfect release', spot: 0, target: POCKET, power: IDEAL, scatter: tight},
  {group: 'Pocket', label: 'Pocket 1–3, full power, perfect release', spot: 0, target: POCKET, power: 1, scatter: tight},
  {group: 'Pocket', label: 'Pocket 1–2 (Brooklyn side), ideal power', spot: 0, target: -POCKET, power: IDEAL, scatter: tight},
  {group: 'Pocket', label: 'Pocket 1–3 from the left, crossing', spot: -0.29, target: POCKET, power: IDEAL, scatter: tight},
  {group: 'Pocket', label: 'Pocket 1–3, ordinary human throw', spot: 0, target: POCKET, power: IDEAL, scatter: human},
  {group: 'Pocket', label: 'Hook into the pocket (late 0.5, aimed left of it)', spot: 0.19, target: POCKET - 0.15, power: IDEAL, release: 0.5, scatter: tight},
  {group: 'Edge', label: 'Light edge (3–6–10 side)', spot: 0, target: 0.3, power: IDEAL, scatter: tight},
  {group: 'Edge', label: 'Thin edge (10 pin only)', spot: 0.19, target: 0.42, power: IDEAL, scatter: tight},
  ...[0.15, 0.4, 0.8].flatMap(size => [
    {group: 'Release', label: `Early release −${size} (aimed at the pocket)`, spot: 0, target: POCKET, power: IDEAL, release: -size, scatter: tight},
    {group: 'Release', label: `Late release +${size} (aimed at the pocket)`, spot: 0, target: POCKET, power: IDEAL, release: size, scatter: tight},
  ]),
  {group: 'Release', label: 'Late +0.8 at full power (faster ball curves less)', spot: 0, target: POCKET, power: 1, release: 0.8, scatter: tight},
  {group: 'Power', label: 'Weak (0.15) at the pocket, ordinary throw', spot: 0, target: POCKET, power: 0.15, scatter: human},
  {group: 'Power', label: 'Weak (0.3) at the pocket, ordinary throw', spot: 0, target: POCKET, power: 0.3, scatter: human},
  {group: 'Power', label: 'Full power (1.0) at the pocket, ordinary throw', spot: 0, target: POCKET, power: 1, scatter: human},
  {group: 'Miss', label: 'Gutter (straight off the right edge)', spot: 0.38, target: 0.7, power: IDEAL, scatter: tight},
  {group: 'Miss', label: 'Gutter (early release −1 hooks off the left)', spot: -0.29, target: -0.3, power: 0.5, release: -1, scatter: tight},
  {group: 'Miss', label: 'No contact (zero power: ball set down)', spot: 0, target: 0, power: 0, scatter: {aim: 0, power: 0, release: 0}},
  // Second ball at common leaves and splits: standing pins on their spots (jittered like any rack).
  {group: 'Spare', label: '10 pin, cross-lane from the left', spot: -0.29, target: at(10) - 0.07, power: IDEAL, scatter: human, rack: [10]},
  {group: 'Spare', label: '7 pin, cross-lane from the right', spot: 0.29, target: at(7) + 0.07, power: IDEAL, scatter: human, rack: [7]},
  {group: 'Spare', label: '5 pin, straight up the middle', spot: 0, target: 0, power: IDEAL, scatter: human, rack: [5]},
  {group: 'Spare', label: '2–4–5–8 bucket', spot: 0, target: -0.1, power: IDEAL, scatter: human, rack: [2, 4, 5, 8]},
  {group: 'Spare', label: '3–6–10', spot: -0.1, target: 0.2, power: IDEAL, scatter: human, rack: [3, 6, 10]},
  {group: 'Split', label: '3–10 (baby split)', spot: -0.1, target: 0.3, power: IDEAL, scatter: human, rack: [3, 10]},
  {group: 'Split', label: '4–6', spot: 0, target: -0.26, power: 1, scatter: human, rack: [4, 6]},
  {group: 'Split', label: '7–10 (thin on the 10, try to slide it across)', spot: -0.29, target: at(10) - 0.15, power: 1, scatter: human, rack: [7, 10]},
];

/** The concrete inputs for variation `seed` of shot `index`. Seed 0 is the nominal throw. */
export function variation(shot, index, seed) {
  const s = shot.scatter;
  const k = (salt, amount) => (seed === 0 || !amount ? 0 : amount * seededUnit(seed * 7919 + 13, index, salt));
  const target = shot.target + k(1, s.aim);
  const power = Math.min(1, Math.max(0, shot.power + (shot.power === 0 ? 0 : k(2, s.power))));
  const release = Math.max(-1, Math.min(1, (shot.release ?? 0) + k(3, s.release)));
  const house = houseFor(seed === 0 ? 0 : seed * 104729 + index);
  const pins = jitterRack(shot.rack ? pinsOf(shot.rack) : rackPins(), house.rackSeed);
  return {spot: shot.spot, aim: (target - shot.spot) / 0.5, power, release, pins, lane: {...labLane(), lean: house.lean}};
}

/** A simple spare policy for a leave: aim through the middle of the standing pins from the opposite side. */
export function spareShot(standing) {
  const mid = standing.reduce((sum, p) => sum + p.x, 0) / standing.length;
  const target = Math.max(-0.42, Math.min(0.42, mid));
  const spot = target > 0.1 ? -0.19 : target < -0.1 ? 0.19 : 0;
  return {spot, aim: (target - spot) / 0.5, power: IDEAL, release: 0};
}

export {LANE};
