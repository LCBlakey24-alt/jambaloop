// Connection reliability sweep for the party and social games, 1 December 2026: a player leaves for good in
// the middle of a phase. Their phone's stream is closed and it sends nothing more, so after the 18-second
// reconnect grace the real server counts them out. Every game is set up first and the grace is waited out once.
// See docs/CONNECTION_RELIABILITY_2026-12-01_PARTY.md for the record.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { partySettings } from '../public/game-night.js';
import { reconnectWindow, SHORT_HANDED_CONFIRM_MS } from '../room-presence.js';

const base = mode => ({ ...partySettings(mode), seconds: 0 });
let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000',
      BLUFF_UNMASK_MS: '300', DONT_LOOK_SECONDS: '30' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [output] = await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code))]);
  server.stdout.resume();
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

async function call(path, key, data) {
  const response = await fetch(origin + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }), signal: AbortSignal.timeout(10000) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

const streams = [];
after(() => { for (const stream of streams) stream.destroy(); });
// A phone or TV that stays: it holds its live stream open and so counts as connected without asking anything.
function stay(path, key) {
  const request = get(origin + '/api/rooms' + path + '/live', { headers: { 'x-game-key': key } });
  request.on('error', () => {});
  streams.push(request);
  return once(request, 'response').then(([response]) => { response.on('error', () => {}); response.resume(); });
}

async function game(settings, players) {
  const made = await call('', undefined, settings);
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const path = '/' + made.body.code, host = made.body.host, keys = [];
  for (let i = 0; i < players; i++) keys.push((await call(path + '/join', undefined, { name: 'Player ' + (i + 1) })).body.key);
  const state = async (key = host) => (await call(path, key)).body;
  const press = async (key = host) => { const at = await state(key); return call(path + '/advance', key, { game: at.game, phase: at.phase, index: at.index }); };
  const send = (key, data) => call(path + '/party', key, data);
  const party = async (key, data) => { const at = await state(key); return send(key, { game: at.game, index: at.index, ...data }); };
  const lobby = await state();
  assert.equal((await call(path + '/advance', host, { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion })).status, 204, settings.mode + ' starts');
  if (settings.mode === 'tracks') assert.equal((await press()).status, 204, 'tracks: everyone is with their team');
  const who = async wanted => { for (const key of keys) if (wanted(await state(key))) return key; assert.fail(settings.mode + ': nobody has that role'); };
  // Everyone but the leavers (and the TV) keeps a stream open. The leavers ask nothing from here on.
  const leave = async (...leavers) => { await Promise.all([host, ...keys.filter(key => !leavers.includes(key))].map(key => stay(path, key))); };
  const ok = async (key, data, what) => { const sent = await party(key, data); assert.equal(sent.status, 204, `${settings.mode}: ${what} (${sent.status} ${sent.body?.error})`); };
  return { path, host, keys, captain: keys[0], state, press, send, party, ok, who, leave, post: (sub, key, data) => call(path + sub, key, data) };
}

// Each entry sets a game up with someone about to leave for good, and returns the check to run after the grace.
const scenes = {
  async 'Punchline Party: a writer leaves after writing, another before'() {
    const g = await game({ ...base('punchline'), count: 3 }, 4);
    const [a, b, wrote, never] = g.keys;
    for (const [key, text] of [[a, 'entry A'], [b, 'entry B'], [wrote, 'entry from the one who left']]) await g.ok(key, { action: 'write', text }, 'an entry');
    assert.equal((await g.state()).phase, 'party-write', 'still waiting for the fourth player');
    await g.leave(wrote, never);
    return async () => {
      const tv = await g.state();
      assert.equal(tv.phase, 'party-vote', 'writing closed without the player who left');
      assert.equal(tv.party.ballot.length, 3, 'the entry of the player who left is still on the ballot');
      const pick = async (key, text) => g.ok(key, { action: 'vote', id: (await g.state(key)).party.ballot.find(entry => entry.text === text).id }, 'a vote');
      await pick(a, 'entry from the one who left');
      await pick(b, 'entry A');
      const done = await g.state();
      assert.equal(done.phase, 'party-reveal', 'the vote closes on the two who are here');
      assert.equal(done.players.find(player => player.name === 'Player 3').score, 100, 'a vote for the absent player\'s entry still scores for them');
      const back = await g.state(never);
      assert.deepEqual([back.phase, back.party.wrote, back.party.voted], ['party-reveal', false, false], 'whoever comes back later joins the step the room is on');
    };
  },
  async 'Fill the Blank: a player leaves holding their hand'() {
    const g = await game({ ...base('cards'), count: 3 }, 3);
    const [a, b, gone] = g.keys;
    for (const key of [a, b]) await g.ok(key, { action: 'card', option: 0, handVersion: 0 }, 'a card');
    await g.leave(gone);
    return async () => {
      assert.equal((await g.state()).phase, 'party-vote');
      for (const key of [a, b]) await g.ok(key, { action: 'vote', id: (await g.state(key)).party.ballot.find(entry => !entry.yours).id }, 'a vote');
      assert.equal((await g.state()).phase, 'party-reveal');
    };
  },
  async 'Same Page: a player leaves before answering'() {
    const g = await game({ ...base('samepage'), count: 3 }, 3);
    const [a, b, gone] = g.keys;
    await g.ok(a, { action: 'write', text: 'tulip' }, 'an answer');
    await g.ok(b, { action: 'write', text: 'Tulip' }, 'an answer');
    await g.leave(gone);
    return async () => {
      const tv = await g.state();
      assert.equal(tv.phase, 'party-reveal');
      assert.deepEqual(tv.party.groups.map(group => [group.count, group.points]), [[2, 100]], 'the two who answered are scored');
    };
  },
  async 'Spot the Bluff: the bluffer leaves during the writing'() {
    const g = await game({ ...base('bluff'), count: 3 }, 4);
    const bluffer = await g.who(view => view.party.bluffing);
    const blufferName = (await g.state(bluffer)).player.name;
    const others = g.keys.filter(key => key !== bluffer);
    for (const key of others) await g.ok(key, { action: 'write', text: 'reply ' + others.indexOf(key) }, 'a reply');
    assert.equal((await g.state()).phase, 'party-write', 'still waiting for the bluffer');
    await g.leave(bluffer);
    return async () => {
      const tv = await g.state();
      assert.equal(tv.phase, 'party-vote', 'the writing closed without the bluffer');
      assert.equal(tv.party.replies.length, 3);
      assert.equal(tv.party.responseTarget, 3, 'the vote waits only for those who are here');
      const ids = await Promise.all(others.map(async key => (await g.state(key)).player.id));
      for (const [i, key] of others.entries()) await g.ok(key, { action: 'vote', id: ids[(i + 1) % 3] }, 'a vote');
      assert.equal((await g.state()).phase, 'party-reveal');
      await pause(600);
      const shown = await g.state();
      assert.deepEqual([shown.party.stage, shown.party.liarName, shown.party.caught, shown.party.escaped, shown.party.bluffPoints], ['unmask', blufferName, false, false, 0],
        'the absent bluffer is unmasked, neither caught nor rewarded');
      assert.ok(shown.players.every(player => player.score === 0), 'nobody could vote for a bluffer with no reply, so nobody scores');
      assert.equal((await g.press()).status, 204);
      const next = await g.state();
      assert.deepEqual([next.phase, next.index], ['party-write', 1], 'three are still here: the next round starts');
      assert.equal((await Promise.all(others.map(key => g.state(key)))).filter(view => view.party.bluffing).length, 1, 'and the new bluffer is someone who is here');
    };
  },
  async 'Fork in the Tracks: a team-mate leaves during the card vote'() {
    const g = await game(base('tracks'), 5);
    const driver = await g.who(view => view.party.driverTurn);
    const members = g.keys.filter(key => key !== driver);
    for (const key of members.slice(1)) await g.ok(key, { action: 'card', step: 0, option: 1 }, 'a card vote');
    assert.equal((await g.state()).phase, 'party-build', 'still waiting for one vote');
    await g.leave(members[0]);
    return async () => {
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.placed], ['party-placed', 0], 'the vote closed on the team-mates who are here');
      // One prompt at a time: Track B's follows Track A's by itself, or on the TV's Next.
      if (tv.party.showing === 0) assert.equal((await g.press()).status, 204);
      assert.ok((await g.state()).party.placements.every(track => track[0]), 'both teams\' cards are down');
    };
  },
  async 'Fork in the Tracks: the Trolley Driver leaves before the verdict'() {
    const g = await game(base('tracks'), 3);
    const driver = await g.who(view => view.party.driverTurn);
    const members = g.keys.filter(key => key !== driver);
    for (let step = 0; step < 3; step++) {
      for (const key of members) await g.ok(key, { action: 'card', step, option: 0 }, 'a card vote');
      assert.equal((await g.state()).phase, 'party-placed');
      for (const track of ['A', 'B']) assert.equal((await g.press()).status, 204, 'Track ' + track + ' has been read');
    }
    const judging = await g.state();
    assert.equal(judging.phase, 'party-judge');
    assert.equal((await g.send(g.host, { game: judging.game, index: judging.index, action: 'judge', track: 0 })).status, 403, 'the TV cannot judge while the driver may still be here');
    await g.leave(driver);
    return async () => {
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.canJudge, tv.party.driverConnected], ['party-judge', true, false], 'the TV is offered the lever once the driver has gone');
      assert.equal((await g.send(members[0], { game: tv.game, index: tv.index, action: 'judge', track: 0 })).status, 403, 'a team-mate cannot pull it');
      assert.equal((await g.send(g.host, { game: tv.game, index: tv.index, action: 'judge', track: 0 })).status, 204, 'the TV can');
      const done = await g.state();
      assert.deepEqual([done.phase, done.party.hit, done.party.saved], ['party-reveal', 0, 1]);
      assert.equal((await g.send(g.host, { game: tv.game, index: tv.index, action: 'judge', track: 1 })).status, 409, 'a second verdict is refused');
      assert.deepEqual(done.players.map(player => player.score).sort(), [0, 0, 100], 'the saved team scores once');
    };
  },
  async 'Bloodmoon: the vampire leaves during the night'() {
    const g = await game({ ...base('bloodmoon'), phaseTimers: { roles: 0, night: 0, discussion: 0, vote: 0 } }, 5);
    const vampire = await g.who(view => view.party.you.role === 'vampire');
    const village = g.keys.filter(key => key !== vampire);
    for (const key of g.keys) await g.ok(key, { action: 'ready' }, 'ready');
    assert.equal((await g.state()).phase, 'blood-night');
    for (const key of village) {
      const view = await g.state(key);
      const other = view.party.seats.find(seat => seat.id !== view.player.id);
      await g.ok(key, { action: 'night', night: view.party.night, id: other.id }, 'a night choice');
    }
    assert.equal((await g.state()).phase, 'blood-night', 'still waiting for the vampire');
    await g.leave(vampire);
    return async () => {
      const tv = await g.state();
      assert.equal(tv.phase, 'blood-dawn', 'the night ends without the vampire');
      assert.equal(tv.party.dawn.victim, null, 'nobody was bitten');
      assert.equal(tv.party.aliveCount, 5);
      assert.ok(tv.party.seats.every(seat => seat.role === undefined), 'who was missing does not give the vampire away: no role is shown');
      const seat = tv.party.seats.filter(entry => !entry.connected);
      assert.equal(seat.length, 1, 'the TV shows one phone away, as it would for any player');
      // The day and the vote go on with those who are here.
      assert.equal((await g.press()).status, 204);
      assert.equal((await g.press()).status, 204);
      assert.equal((await g.state()).phase, 'blood-vote');
      for (const key of village) await g.ok(key, { action: 'vote', night: 1, id: 'abstain' }, 'a ballot');
      assert.equal((await g.state()).phase, 'blood-verdict', 'the vote closes on the four who are here');
      const back = await g.state(vampire);
      assert.deepEqual([back.phase, back.party.you.role, back.party.you.alive], ['blood-verdict', 'vampire', true], 'the vampire comes back to their role');
    };
  },
  async 'Hot Potato: the holder leaves'() {
    const g = await game({ ...base('potato'), potatoRounds: 3, potatoSeconds: 180 }, 3);
    const holder = await g.who(view => view.party.holding);
    const held = await g.state(holder);
    const early = await g.state();
    assert.equal((await g.post('/potato-rescue', g.host, { game: early.game, step: early.party.step })).status, 409, 'no rescue while the holder may still be here');
    await g.leave(holder);
    return async () => {
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.canRescue, tv.party.holderConnected, tv.party.holder.id], ['party-potato', true, false, held.player.id], 'the TV is offered the rescue');
      assert.equal(tv.ends, early.ends, 'the potato clock ran on');
      const captain = g.keys.find(key => key !== holder);
      assert.equal((await g.post('/potato-rescue', captain, { game: tv.game, step: tv.party.step })).status, 403, 'only the TV moves a potato');
      assert.equal((await g.post('/potato-rescue', g.host, { game: tv.game, step: tv.party.step })).status, 204);
      assert.equal((await g.post('/potato-rescue', g.host, { game: tv.game, step: tv.party.step })).status, 409, 'a double press moves it once');
      const moved = await g.state();
      assert.notEqual(moved.party.holder.id, held.player.id);
      assert.equal(moved.party.rescues, 1);
      // The old holder's phone wakes with its old question on screen.
      const late = await g.send(holder, { game: held.game, index: held.index, action: 'answer', option: 0, step: held.party.step });
      assert.equal(late.status, 409, 'their old answer does not land');
      const back = await g.state(holder);
      assert.deepEqual([back.party.holding, back.party.question], [false, undefined], 'and they no longer hold the question');
      assert.equal((await g.state()).party.holder.id, moved.party.holder.id);
    };
  },
  async 'Hot Potato: one of two players leaves at the break'() {
    const g = await game({ ...base('potato'), potatoRounds: 3, potatoSeconds: 0 }, 2);
    assert.equal((await g.press()).status, 204);
    assert.equal((await g.state()).phase, 'potato-break');
    await g.leave(g.keys[1]);
    return async () => {
      const first = await g.press();
      assert.equal(first.status, 409, 'the first press waits for the other phone');
      assert.match(first.body.error, /press again to end the match/);
      assert.equal((await g.state()).phase, 'potato-break');
      await pause(SHORT_HANDED_CONFIRM_MS + 150);
      assert.equal((await g.press()).status, 204, 'a deliberate second press is accepted');
      assert.equal((await g.state()).phase, 'finished', 'the match ends instead of leaving the room stuck');
    };
  },
  async 'Shade: a guesser leaves mid-clue'() {
    const g = await game(base('shade'), 3);
    const giver = await g.who(view => view.party.giving);
    const [here, gone] = g.keys.filter(key => key !== giver);
    await g.ok(here, { action: 'guess', step: 1, square: [3, 3] }, 'a guess');
    assert.equal((await g.state()).phase, 'shade-clue');
    await g.leave(gone);
    return async () => {
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.responseTarget], ['shade-clue2', 1], 'the clue moved on for the guesser who is here');
      const back = await g.state(gone);
      assert.deepEqual([back.party.left, back.party.target], [2, undefined], 'the other guesser comes back with both guesses to place and no target');
    };
  },
  async 'Don\'t Look!: the guesser leaves before their turn'() {
    const g = await game(base('dontlook'), 4);
    const guesser = await g.who(view => view.party.guessing);
    const mate = await g.who(view => !view.party.guessing && view.party.team === view.party.active);
    await g.leave(guesser);
    return async () => {
      assert.equal((await g.state()).phase, 'look-ready', 'the turn waits to be started');
      assert.equal((await g.press()).status, 204, 'the TV starts it for them');
      const turn = await g.state(mate);
      assert.deepEqual([turn.phase, turn.party.canMark], ['look-turn', true]);
      await g.ok(mate, { action: 'mark', step: turn.party.step, result: 'correct' }, 'a mark');
      assert.equal((await g.state()).party.count, 1, 'and their team plays on');
      const back = await g.state(guesser);
      assert.deepEqual([back.party.guessing, back.party.card], [true, undefined], 'the guesser comes back still without the word');
    };
  },
  async 'Sketch Sprint: the last guesser leaves, then the next round is held'() {
    const g = await game({ ...base('sketch'), count: 3, phaseTimers: { draw: 0 } }, 3);
    const artist = await g.who(view => view.party.drawing);
    const answer = (await g.state(artist)).party.prompt;
    const [here, gone] = g.keys.filter(key => key !== artist);
    await g.ok(here, { action: 'guess', text: answer }, 'a correct guess');
    assert.equal((await g.state()).phase, 'sketch-draw');
    await g.leave(gone);
    return async () => {
      assert.equal((await g.state()).phase, 'sketch-reveal', 'the drawing is revealed once everyone who is here has it');
      assert.equal((await g.press()).status, 204);
      const held = await g.state();
      assert.deepEqual([held.phase, held.index, held.party.shortHanded], ['sketch-reveal', 0, 2], 'Next holds the game and says two are connected');
      // The phone comes back.
      assert.equal((await g.state(gone)).party.shortHanded, undefined);
      assert.equal((await g.state()).party.shortHanded, undefined, 'the notice clears as soon as three are connected');
      assert.equal((await g.press()).status, 204);
      const next = await g.state();
      assert.deepEqual([next.phase, next.index], ['sketch-draw', 1]);
    };
  },
  async 'Floor Time: a voter leaves during the vote'() {
    const g = await game({ ...base('debate'), phaseTimers: { speech: 0, vote: 0 } }, 4);
    assert.equal((await g.press()).status, 204);
    assert.equal((await g.press()).status, 204);
    assert.equal((await g.state()).phase, 'debate-vote');
    const voters = [];
    for (const key of g.keys) if ((await g.state(key)).party.mySide < 0) voters.push(key);
    assert.equal(voters.length, 2);
    await g.ok(voters[0], { action: 'vote', option: 0 }, 'a ballot');
    assert.equal((await g.state()).phase, 'debate-vote');
    await g.leave(voters[1]);
    return async () => {
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.counts], ['debate-reveal', [1, 0]], 'the vote closes on the ballot that was cast');
      const late = await g.send(voters[1], { game: tv.game, index: tv.index, action: 'vote', option: 1 });
      assert.equal(late.status, 409, 'a ballot arriving after the verdict is refused');
      assert.deepEqual((await g.state()).party.counts, [1, 0]);
    };
  },
};

test('a player who leaves for good mid-phase never holds the room up, and what they had sent still counts', { timeout: 120_000 }, async () => {
  const checks = [];
  for (const [name, arrange] of Object.entries(scenes)) checks.push([name, await arrange()]);
  // The reconnect grace, then one presence check (every 3 seconds) and its update.
  await pause(reconnectWindow + 4500);
  const failures = [];
  for (const [name, check] of checks) {
    try { await check(); } catch (error) { failures.push(name + ': ' + error.message); }
  }
  assert.deepEqual(failures, []);
});
