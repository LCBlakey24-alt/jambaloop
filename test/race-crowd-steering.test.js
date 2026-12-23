import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceQuizRace, createQuizRace, publicRaceState, raceReplay, steerRace, submitRaceAnswer} from '../quiz-race.js';
import {replayRacers} from '../public/race-replay.js';

for (const style of ['quiz', 'symbols']) test(style + ': 30 drivers can steer independently without disclosing private tasks to the TV or replay', () => {
  const players = new Map(Array.from({length:30}, (_, i) => ['secret-' + i, {id:'public-' + i, name:'Racer ' + i}]));
  const questions = Array.from({length:30}, (_, i) => ({type:'choice', prompt:'Private task ' + i, options:['A','B','C','D'], correct:i % 4}));
  const race = createQuizRace([...players], questions, {style, length:'short', scale:.2});
  const room = {players, mode:'quizrace', game:2, phase:'race', race};
  advanceQuizRace(race, 3100);
  const direction = marker => (marker % 2 ? 1 : -1);
  for (const [key, racer] of race.racers) {
    const phone = publicRaceState(race, key, false);
    assert.equal(phone.own.question.prompt, racer.question.item.prompt);
    assert.equal(phone.own.question.correct, undefined);
    assert.equal(steerRace(room, key, {game:2, raceRound:0, steer:direction(racer.marker)}), 204);
  }
  advanceQuizRace(race, 4000);
  const field = publicRaceState(race, undefined, true);
  assert.equal(raceReplay(race), undefined);
  assert.doesNotMatch(JSON.stringify(field), /secret-|Private task|correct|options|tiles|target/i);
  for (const racer of field.racers) assert.equal(racer.wheel, direction(racer.marker));
  // Force an overtake to make sure a driver's input stays attached to the
  // same kart when they are in a different position.
  const last = race.racers.get('secret-29');
  assert.equal(submitRaceAnswer(race, 'secret-29', {questionId:last.question.id, option:last.question.item.correct}).status, 204);
  advanceQuizRace(race, 60000);
  assert.ok(race.finished);
  const recording = raceReplay(race);
  assert.doesNotMatch(JSON.stringify(recording), /secret-|Private task|correct|options|tiles|target/i);
  const replay = replayRacers(recording, 5000);
  assert.equal(replay.length, 30);
  for (const racer of replay) assert.equal(racer.wheel, direction(racer.marker));
  assert.equal(replay.find(r => r.position === 1).marker, 30);
  const order = racers => [...racers].sort((a,b) => a.position - b.position).map(r => r.id);
  assert.deepEqual(order(replayRacers(recording, 60000)), order(publicRaceState(race, undefined, true).racers));
});
