import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceQuizRace, createQuizRace, raceMovement, raceSpeed, submitRaceAnswer, useRacePower} from '../quiz-race.js';

const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-8,
  `${message}: expected ${expected}, got ${actual}`);

test('movement integrates the same capped speed that the race displays', () => {
  const racer = {effect:{amount:2.25, duration:4000, start:1000}};
  close(raceSpeed(racer, 1000), 2.6, 'final-sprint boost starts at the speed cap');
  close(raceMovement(racer, 1000, 2000), 2.6, 'one second below the cap-release time');
  // Speed stays at 2.6 until t = 4000 * (1 - 1.6 / 2.25), then
  // falls linearly to 1. The area is a rectangle plus a trapezium.
  const cappedMs = 4000 * (1 - 1.6 / 2.25);
  const expected = 2.6 * cappedMs / 1000 + (2.6 + 1) / 2 * (4000 - cappedMs) / 1000;
  close(raceMovement(racer, 1000, 5000), expected, 'whole effect');
  close(raceMovement(racer, 0, 6000), expected + 2, 'normal travel before and after the effect');
});

test('capped movement is additive and agrees with numerical speed integration', () => {
  for (const amount of [-2, -.6, -.45, 0, .75, 1.5, 2.25, 2.85]) {
    const racer = {effect:{amount, duration:3400, start:700}};
    const whole = raceMovement(racer, 0, 5000);
    let pieces = 0;
    for (let from = 0; from < 5000; from += 25) pieces += raceMovement(racer, from, from + 25);
    close(pieces, whole, `tick independence for amount ${amount}`);
    let numerical = 0;
    const step = .25;
    for (let from = 0; from < 5000; from += step) numerical += raceSpeed(racer, from + step / 2) * step / 1000;
    assert.ok(Math.abs(numerical - whole) < 1e-6, `speed integral for amount ${amount}: ${numerical} vs ${whole}`);
    assert.ok(whole >= .4 * 5 && whole <= 2.6 * 5, 'movement stays within the advertised speed bounds');
  }
});

test('real final-sprint boosts cannot move faster than their displayed cap', () => {
  for (const style of ['quiz', 'symbols']) {
    const pool = [{type:'choice', category:'general', prompt:'A simple sum', options:['2','3'], correct:0}];
    const race = createQuizRace([['a',{id:'a',name:'Ada'}],['b',{id:'b',name:'Bo'}]], pool,
      {length:'long', style}, 0);
    advanceQuizRace(race, 3050);
    const racer = race.racers.get('a');
    racer.distance = race.length * .86;
    const before = racer.distance;
    assert.equal(useRacePower(race, 'a', 'boost').status, 204);
    assert.equal(submitRaceAnswer(race, 'a', {questionId:racer.question.id, option:racer.question.item.correct}).status, 204);
    assert.ok(racer.effect.amount > 1.6, 'the sprint and armed boost reach the cap');
    advanceQuizRace(race, 3550);
    close(racer.distance - before, 2.6 * .5, `${style} actual half-second movement`);
    close(racer.speed, 2.6, `${style} public speed`);
  }
});
