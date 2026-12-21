import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceQuizRace, createQuizRace, publicRaceState, raceReplay, steerRace, submitRaceAnswer} from '../quiz-race.js';
import {raceMarkerPlacement} from '../public/quiz-race-track.js';
import {kartPlacement, ROAD_HALF} from '../public/race-course.js';
import {replayRacers} from '../public/race-replay.js';

test('the SVG fallback fits every marker on the road at full lock and shares one finish line', () => {
  for (let count = 2; count <= 30; count++) {
    const grid = new Set();
    for (let marker = 1; marker <= count; marker++) {
      const racer = {marker, distance:0, speed:1};
      const centre = raceMarkerPlacement(racer, count, 100);
      grid.add(centre.position + '/' + centre.lane);
      for (const wheel of [-1, 1]) {
        const pose = raceMarkerPlacement({...racer, wheel}, count, 100);
        assert.ok(Math.abs(pose.lane) + 24.5 * pose.scale <= 123 / 2, 'including the coloured outline');
        assert.equal(pose.position, centre.position);
        assert.ok((pose.lane - centre.lane) * wheel > 0);
      }
      assert.equal(raceMarkerPlacement({...racer, distance:100, finishedAt:90000}, count, 100, 250).position, 1);
    }
    assert.equal(grid.size, count);
  }
});

test('a driver from the fifth row drawing alongside the first cannot steer through them', () => {
  // These server distances put the two karts within 0.01 world units after
  // the stagger on a 90-unit circuit. The lane gap must still be protected.
  const pack = [{marker:1, distance:5, speed:1, wheel:1}, {marker:26, distance:11.98, speed:1, wheel:-1}];
  const [a, b] = pack.map(racer => kartPlacement(racer, 30, 100, 90, 0, pack));
  assert.ok(Math.abs(a.u - b.u) * 90 < .01);
  assert.ok(b.lane - a.lane >= .619 * a.scale);
});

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
  const grid = new Set();
  for (const racer of field.racers) {
    assert.equal(racer.wheel, direction(racer.marker));
    const {lane, u, scale} = kartPlacement(racer, 30, race.length, 70, 250, field.racers);
    assert.ok(Math.abs(lane) + .35 * scale <= ROAD_HALF);
    grid.add(lane + '/' + u);
  }
  assert.equal(grid.size, 30);
  // Force an overtake to make sure a driver's input stays attached to the
  // same kart when the TV puts them in a different position.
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
