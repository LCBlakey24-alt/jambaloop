// Spotlight Wheel and absent players (owner, 5 December 2026): experts are drawn only from players who are here;
// an absent contestant's turn is skipped by itself, with no press from the TV and no score change; a player who
// comes back rejoins the rotation. See docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { describe, test } from 'node:test';
import { advancePartyWhenReady } from '../party-games.js';
import { reconnectWindow } from '../room-presence.js';
import { advanceSpotlight, publicSpotlight, startSpotlightGame, submitSpotlight } from '../spotlight-wheel.js';
import { makeRoom, startServer, until } from './fair-absent-helpers.js';

const GONE = Date.now() - reconnectWindow - 1000;
function spotlightRoom(names, away = [], laps = 1) {
  const players = new Map(names.map((name, i) => [name, { id: 'p' + i, name, score: 0, wins: 0 }]));
  return { mode: 'spotlight', players, waiting: new Map(), liveConnections: new Map(), seen: new Set(), index: 0, count: laps, game: 1, phase: 'lobby', pausedAt: 0, ends: 0,
    lastSeen: new Map(names.map(name => [name, away.includes(name) ? GONE : Date.now()])) };
}
const noPublish = () => {};
const scores = room => [...room.players.values()].map(player => player.score);
// Play the current turn through to its reveal and on to the next turn, with no advice and no answer.
const playTurn = room => { for (let i = 0; i < 4 && room.phase !== 'finished'; i++) advanceSpotlight(room, noPublish); };

describe('Spotlight Wheel engine', () => {
  test('experts are drawn only from players who are here', () => {
    for (let run = 0; run < 40; run++) {
      const room = spotlightRoom(['Ada', 'Bo', 'Cy', 'Di'], ['Cy'], 2);
      startSpotlightGame(room, noPublish);
      for (let turn = 0; turn < 8 && room.phase !== 'finished'; turn++) {
        assert.notEqual(room.party.contestantKey, 'Cy', 'an absent contestant never takes the stage');
        advanceSpotlight(room, noPublish);
        assert.ok(['Ada', 'Bo', 'Di'].includes(room.party.expertKey), 'expert ' + room.party.expertKey);
        assert.notEqual(room.party.expertKey, room.party.contestantKey);
        for (let i = 0; i < 3; i++) advanceSpotlight(room, noPublish);
      }
      assert.equal(room.phase, 'finished');
    }
  });

  test('if nobody but the contestant is here, the expert draw falls back to everyone; with nobody here at all, nothing is skipped', () => {
    const room = spotlightRoom(['Ada', 'Bo', 'Cy']);
    startSpotlightGame(room, noPublish);
    const first = room.party.contestantKey;
    for (const key of room.players.keys()) if (key !== first) room.lastSeen.set(key, GONE);
    advanceSpotlight(room, noPublish);
    assert.ok(room.party.expertKey && room.party.expertKey !== first, 'an expert is still drawn');
    // The contestant goes too: with nobody else here the turn waits rather than the game running out.
    room.lastSeen.set(first, GONE);
    assert.equal(advancePartyWhenReady(room, noPublish), false);
    assert.equal(room.phase, 'spotlight-expert');
  });

  test('an absent contestant\'s turn is skipped at the start of the turn, by itself and with no score change', () => {
    const room = spotlightRoom(['Ada', 'Bo', 'Cy', 'Di'], ['Cy']);
    startSpotlightGame(room, noPublish);
    room.spotlightOrder = ['Cy', 'Ada', 'Bo', 'Di'];
    room.count = 4;
    room.index = -1;
    const before = scores(room);
    advanceAfterReveal(room);
    assert.equal(room.phase, 'spotlight-ready');
    assert.equal(room.party.contestantKey, 'Ada');
    assert.equal(room.index, 1, 'the skipped turn is used up');
    assert.deepEqual(room.party.skipped, [{ id: 'p2', name: 'Cy' }]);
    assert.deepEqual(scores(room), before, 'nobody scores for a skipped turn');
    assert.deepEqual(publicSpotlight(room, 'host').skipped, [{ id: 'p2', name: 'Cy' }]);
  });

  test('a contestant who goes away mid-turn: the presence check skips the turn once the grace has passed, scoring nothing', () => {
    const room = spotlightRoom(['Ada', 'Bo', 'Cy'], [], 2);
    startSpotlightGame(room, noPublish);
    const contestant = room.party.contestantKey;
    advanceSpotlight(room, noPublish);
    const expert = room.party.expertKey;
    assert.deepEqual(submitSpotlight(room, expert, { action: 'advice', index: 0, option: room.party.question.correct }, noPublish), [204]);
    assert.equal(room.phase, 'spotlight-answer');
    // Still within the grace: nothing moves.
    assert.equal(advancePartyWhenReady(room, noPublish), false);
    assert.equal(room.phase, 'spotlight-answer');
    room.lastSeen.set(contestant, GONE);
    assert.equal(advancePartyWhenReady(room, noPublish), true);
    assert.equal(room.phase, 'spotlight-ready');
    assert.equal(room.index, 1);
    assert.notEqual(room.party.contestantKey, contestant);
    assert.deepEqual(room.party.skipped.map(row => row.name), [room.players.get(contestant).name]);
    assert.deepEqual(scores(room), [0, 0, 0], 'the expert\'s advice on a skipped turn scores nothing either');
    assert.equal(advancePartyWhenReady(room, noPublish), false, 'skipped once only');
  });

  test('a player who comes back rejoins the rotation; an absent player on the last turn ends the game', () => {
    const room = spotlightRoom(['Ada', 'Bo', 'Cy'], ['Cy'], 2);
    startSpotlightGame(room, noPublish);
    room.spotlightOrder = ['Ada', 'Cy', 'Bo'];
    room.index = -1;
    room.count = 6;
    advanceAfterReveal(room); // Ada's turn
    assert.equal(room.party.contestantKey, 'Ada');
    playTurn(room); // Cy is away: skipped straight to Bo
    assert.deepEqual([room.party.contestantKey, room.index, room.party.skipped?.[0].name], ['Bo', 2, 'Cy']);
    room.lastSeen.set('Cy', Date.now()); // Cy's phone is back
    playTurn(room); // Ada again
    playTurn(room);
    assert.deepEqual([room.party.contestantKey, room.index, room.party.skipped], ['Cy', 4, undefined], 'Cy has their turn in the second lap');
    playTurn(room);
    assert.equal(room.party.contestantKey, 'Bo');
    room.lastSeen.set('Bo', GONE);
    assert.equal(advancePartyWhenReady(room, noPublish), true);
    assert.equal(room.phase, 'finished', 'the last turn was Bo\'s and Bo has gone');
  });
});

// From a reveal (or before the first turn), move to the next turn as the TV's Next would.
function advanceAfterReveal(room) {
  room.phase = 'spotlight-reveal';
  advanceSpotlight(room, noPublish);
}

test('on a real server: a contestant who has gone is never asked to play or advise, the room moves on with no press, and they rejoin on return', { timeout: 120_000 }, async () => {
  const server = await startServer();
  try {
    const g = await makeRoom(server, { mode: 'spotlight', category: 'mixed', format: 'choice', count: 2, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    const streams = [g.live(ada), g.live(bo), g.live(di)];
    await Promise.all(streams.map(stream => stream.ready));
    // Cy's phone has gone: nothing from it for longer than the grace.
    await until(async () => (await g.state()).connected === 3, 'Cy to count as gone', reconnectWindow + 9000);
    assert.equal((await g.press()).status, 204);
    const cyId = (await g.state()).roster.find(row => row.name === 'Cy').id;
    let skippedSeen = false;
    let cyBack = false;
    let cyPlayed = false;
    for (let turn = 0; turn < 8; turn++) {
      const at = await g.state();
      if (at.phase === 'finished') break;
      assert.equal(at.phase, 'spotlight-ready');
      if (at.party.skipped?.some(row => row.id === cyId)) skippedSeen = true;
      // Cy's phone comes back as soon as the TV has been told their turn was skipped, so their next turn in the
      // order (one lap later) is always after their return, whatever the shuffled order.
      if (skippedSeen && !cyBack) {
        streams.push(g.live(cy)); await streams.at(-1).ready;
        await until(async () => (await g.state()).connected === 4, 'Cy to count as back', 15000);
        cyBack = true;
      }
      if (at.party.contestant.id === cyId) {
        assert.ok(cyBack, 'Cy only takes the stage once their phone is back');
        cyPlayed = true;
      }
      assert.equal((await g.press(g.host, at)).status, 204);
      const asking = await g.state();
      if (!cyBack) assert.notEqual(asking.party.expert.id, cyId, 'Cy is never drawn as the expert while away');
      for (let i = 0; i < 3; i++) assert.equal((await g.press()).status, 204);
    }
    assert.ok(skippedSeen, 'the TV was told Cy\'s turn was skipped');
    assert.ok(cyPlayed, 'Cy rejoined the rotation');
    const end = await g.state();
    assert.equal(end.phase, 'finished');
    streams.forEach(stream => stream.close());
  } finally { await server.stop(); }
});

test('on a real server: a contestant who leaves mid-turn has the turn skipped by the presence check, with no press', { timeout: 120_000 }, async () => {
  const server = await startServer();
  try {
    const g = await makeRoom(server, { mode: 'spotlight', category: 'mixed', format: 'choice', count: 1, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const streams = new Map(g.keys.map(key => [key, g.live(key)]));
    await Promise.all([...streams.values()].map(stream => stream.ready));
    assert.equal((await g.press()).status, 204);
    const at = await g.state();
    const contestantKey = g.keys[at.roster.findIndex(row => row.id === at.party.contestant.id)];
    streams.get(contestantKey).close();
    const moved = await until(async () => { const now = await g.state(); return (now.index !== at.index || now.phase === 'finished') && now; },
      'the turn to move on by itself', reconnectWindow + 9000);
    if (moved.phase !== 'finished') assert.deepEqual(moved.party.skipped.map(row => row.id), [at.party.contestant.id]);
    assert.ok((await g.state()).players.every(row => row.score === 0), 'no score change');
    for (const stream of streams.values()) stream.close();
  } finally { await server.stop(); }
  await pause(0);
});
