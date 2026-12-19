// Big groups at the card tables (owner direction, 19 December 2026; docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md).
// Thirty phones join each game through the real server. Bank, Colour Circuit and Relic Riot deal the room into
// crews that share a seat; The Night Broker plays in teams; Tumble Tray takes thirty in Teams. A crew's hand stays
// inside the crew, a team's votes stay counts only, and the TV's snapshot and live stream carry no hand.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {test} from 'node:test';

const BIG = 30;
const names = count => Array.from({length:count}, (_, index) => `Guest ${String(index + 1).padStart(2, '0')}`);

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:'', ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore', 'pipe', 'pipe']});
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Big-group test server exited ' + status + ': ' + errors); })]);
  let logs = '';
  child.stdout.on('data', chunk => { logs += String(chunk); });
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, errors);
  t.after(async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  });
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method:body === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {origin, api, logs:() => logs + errors};
}

async function makeRoom(server, settings, count = BIG) {
  const {code, host} = await server.api('', undefined, {category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names(count)) keys.push((await server.api(path + '/join', undefined, {name}, 201)).key);
  const state = key => server.api(path, key);
  const advance = (key, at, status = 204) => server.api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api:server.api, server};
}

/** The TV's live stream, line by line, to check that it carries no hand. */
async function openLive(t, server, code, key) {
  const lines = [];
  const request = get(server.origin + '/api/rooms/' + code + '/live', {headers:{'x-game-key':key}});
  request.on('error', () => {});
  t.after(() => request.destroy());
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  response.on('data', chunk => lines.push(...String(chunk).split('\n').filter(Boolean)));
  return lines;
}

let sequence = 0;
const tableCommand = (state, type, extra = {}) => ({game:state.game, gameId:state.cardTable.gameId, turnId:state.cardTable.turnId,
  revision:state.cardTable.revision, actionId:'big-card-' + (++sequence), type, ...extra});
const bankCommand = (state, type, extra = {}) => ({game:state.game, gameId:state.bank.gameId, turnId:state.bank.turnId,
  revision:state.bank.revision, actionId:'big-bank-' + (++sequence), type, ...extra});
const offerCommand = (state, type, extra = {}) => ({game:state.game, gameId:state.offer.gameId, turnId:state.offer.turnId,
  revision:state.offer.revision, actionId:'big-offer-' + (++sequence), type, ...extra});

function tablePlay(state) {
  const table = state.cardTable;
  const legal = new Set(table.legalCardIds);
  const chosen = table.hand.find(card => legal.has(card.id));
  if (!chosen) return tableCommand(state, table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw');
  return tableCommand(state, 'play', {cardId:chosen.id, ...(chosen.requiresTarget ? {targetId:table.targetIds[0]} : {}),
    ...(['wild', 'draw4'].includes(chosen.kind) ? {colour:'teal'} : {})});
}

/** Every phone's crew agrees with the TV's list; 30 people are spread evenly over the seats. */
function checkCrews(hostCrews, states, seats) {
  assert.equal(hostCrews.length, seats);
  const sizes = hostCrews.map(crew => crew.members.length);
  assert.equal(sizes.reduce((sum, size) => sum + size, 0), BIG);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, 'crews differ by one at most: ' + sizes);
  const seatOf = new Map(hostCrews.flatMap(crew => crew.members.map(member => [member.id, crew.id])));
  for (const state of states) {
    assert.equal(seatOf.get(state.player.id), (state.cardTable ?? state.bank).crew.seatId, state.player.name + ' is in the crew the TV shows');
  }
  return seatOf;
}

for (const [mode, seats] of [['colourcircuit', 8], ['relicriot', 12]]) {
  test(`${mode} seats 30 players as ${seats} crews; the 31st is refused; a crew shares one hand that nobody else sees`, async t => {
    const server = await startServer(t);
    const g = await makeRoom(server, {mode});
    await g.api(g.path + '/join', undefined, {name:'Guest 31'}, 409);
    const tv = await openLive(t, server, g.code, g.host);
    await g.advance(g.keys[0], await g.state(g.host));
    if (mode === 'relicriot') {
      // Any crewmate may choose the crew's character; the TV deals the rest.
      const picker = await g.state(g.keys[5]);
      assert.equal(picker.cardTable.phase, 'picking');
      await g.api(g.path + '/card-table', g.keys[5], tableCommand(picker, 'deal'), 403);
      await g.api(g.path + '/card-table', g.host, tableCommand(await g.state(g.host), 'deal'));
    }
    const host = await g.state(g.host);
    const states = await Promise.all(g.keys.map(key => g.state(key)));
    const seatOf = checkCrews(host.cardTable.crews, states, seats);
    assert.equal(host.cardTable.hand?.length ?? 0, 0, 'the TV holds no hand');
    assert.equal(host.cardTable.players.length, seats);
    assert.ok(host.cardTable.players.every(seat => seat.members.length >= 2), 'every seat names its crew');
    // Crewmates see the same hand; another crew's hand is never in a phone's snapshot.
    const handBySeat = new Map();
    for (const state of states) {
      const seat = seatOf.get(state.player.id);
      const ids = state.cardTable.hand.map(card => card.id).join(',');
      if (handBySeat.has(seat)) assert.equal(ids, handBySeat.get(seat), 'one hand per crew');
      else handBySeat.set(seat, ids);
    }
    for (const state of states) {
      const text = JSON.stringify(state);
      for (const key of g.keys) assert.ok(!text.includes(key), 'no session key in a snapshot');
      for (const [seat, ids] of handBySeat) {
        if (seat === seatOf.get(state.player.id) || mode === 'relicriot') continue; // Relic decks share named cards.
        for (const id of ids.split(',')) assert.ok(!state.cardTable.hand.some(card => card.id === id), 'another crew\'s card');
      }
      assert.equal(state.cardTable.deck, undefined);
    }
    // Only the caller plays; a crewmate's attempt is refused and the call rotates when the turn passes.
    let active = host.cardTable.currentPlayerId;
    const crew = host.cardTable.crews.find(entry => entry.id === active);
    const keyOf = id => g.keys[states.findIndex(state => state.player.id === id)];
    const caller = keyOf(crew.callerId);
    const crewmate = keyOf(crew.members.find(member => member.id !== crew.callerId).id);
    const crewmateView = await g.state(crewmate);
    assert.equal(crewmateView.cardTable.crew.isCaller, false);
    assert.deepEqual(crewmateView.cardTable.legalCardIds ?? [], []);
    await g.api(g.path + '/card-table', crewmate, tablePlay(await g.state(caller)), 403);
    // Play a few turns; each crew's call moves on to the next member.
    const callers = new Map();
    for (let turn = 0; turn < seats * 2; turn++) {
      const now = await g.state(g.host);
      if (now.cardTable.phase !== 'playing') break;
      active = now.cardTable.currentPlayerId;
      const entry = now.cardTable.crews.find(row => row.id === active);
      callers.set(active, [...callers.get(active) ?? [], entry.callerId]);
      for (let step = 0; step < 4; step++) {
        const at = await g.state(keyOf(entry.callerId));
        if (at.cardTable.currentPlayerId !== active || at.cardTable.phase !== 'playing') break;
        await g.api(g.path + '/card-table', keyOf(entry.callerId), tablePlay(at));
      }
    }
    const repeated = [...callers.values()].filter(list => list.length > 1);
    assert.ok(repeated.length, 'some crew had two turns');
    for (const list of repeated) assert.notEqual(list[0], list[1], 'a crew\'s second turn has a different caller');
    // Nothing on the TV's stream or in the server log shows a hand.
    await new Promise(resolve => setTimeout(resolve, 100));
    for (const line of tv) assert.ok(!/"hand":\[\{/.test(line), 'the TV stream carries no card in a hand');
    assert.ok(tv.some(line => line.includes('"cardTable"')), 'the TV stream did carry the table');
    for (const [, ids] of handBySeat) for (const id of ids.split(',').slice(0, 2)) assert.ok(!server.logs().includes(id + '"'), 'no card id in the log');
  });
}

test('Bank seats 30 players as six crews; the call moves on after every card decision; the 31st is refused', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mode:'bank', bankTarget:20, bankJokerCount:2});
  await g.api(g.path + '/join', undefined, {name:'Guest 31'}, 409);
  await g.advance(g.keys[0], await g.state(g.host));
  const host = await g.state(g.host);
  const states = await Promise.all(g.keys.map(key => g.state(key)));
  checkCrews(host.bank.crews, states, 6);
  assert.equal(host.bank.players.length, 6, 'six seats in the engine');
  const keyOf = id => g.keys[states.findIndex(state => state.player.id === id)];
  const seat = host.bank.currentPlayerId;
  const first = host.bank.crews.find(crew => crew.id === seat).callerId;
  const other = host.bank.crews.find(crew => crew.id === seat).members.find(member => member.id !== first).id;
  const callerView = await g.state(keyOf(first));
  assert.ok(callerView.bank.availableActions.length, 'the caller has the choice');
  const otherView = await g.state(keyOf(other));
  assert.deepEqual(otherView.bank.availableActions, [], 'a crewmate waits for their call');
  const decision = callerView.bank.availableActions.includes('keep') ? bankCommand(callerView, 'keep') : bankCommand(callerView, 'predict', {direction:'higher'});
  await g.api(g.path + '/bank', keyOf(other), decision, 403);
  await g.api(g.path + '/bank', keyOf(first), decision);
  // A network retry from the former caller is still answered as a duplicate after the call moved on.
  await g.api(g.path + '/bank', keyOf(first), decision);
  const after = await g.state(g.host);
  if (after.bank.currentPlayerId === seat && after.bank.phase !== 'turn-result') {
    assert.notEqual(after.bank.crews.find(crew => crew.id === seat).callerId, first, 'the next card decision belongs to a crewmate');
  }
  // The future deck never reaches a phone or the TV.
  for (const state of [after, ...await Promise.all(g.keys.slice(0, 6).map(key => g.state(key)))]) {
    assert.equal(state.bank.deck, undefined);
    assert.ok(!JSON.stringify(state).includes('"deck"'));
  }
});

test('The Night Broker plays 30 as teams: one teammate holds the lockers at a time, and a team\'s votes stay counts', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mode:'offer', offerRules:{size:'quick', format:'everyone', teams:3}});
  await g.api(g.path + '/join', undefined, {name:'Guest 31'}, 409);
  await g.advance(g.host, await g.state(g.host));
  const host = await g.state(g.host);
  assert.equal(host.offer.format, 'teams', '"Everyone" above twelve players plays in teams');
  const states = await Promise.all(g.keys.map(key => g.state(key)));
  const keyOf = id => g.keys[states.findIndex(state => state.player.id === id)];
  const members = host.offer.turn.contestant.members;
  assert.ok(members.length >= 9, 'a team of ten');
  const holder = host.offer.turn.handId;
  assert.ok(members.includes(holder));
  const teammate = members.find(id => id !== holder);
  await g.api(g.path + '/offer', keyOf(teammate), offerCommand(await g.state(keyOf(teammate)), 'pick', {locker:0}), 403);
  await g.api(g.path + '/offer', keyOf(holder), offerCommand(await g.state(keyOf(holder)), 'pick', {locker:0}));
  const holders = [holder];
  for (;;) {
    const at = await g.state(g.host);
    if (at.offer.turn.stage === 'ask' || at.offer.turn.stage !== 'open') break;
    const next = at.offer.turn.handId;
    holders.push(next);
    const view = await g.state(keyOf(next));
    const locker = view.offer.turn.lockers.find(entry => !entry.opened && !entry.own).number - 1;
    await g.api(g.path + '/offer', keyOf(next), offerCommand(view, 'open', {locker}));
  }
  assert.ok(new Set(holders).size >= 4, 'the lockers passed round the team: ' + holders.length);
  const atOffer = await g.state(keyOf(members[0]));
  assert.equal(atOffer.offer.turn.stage, 'offer');
  // Two teammates vote; the others, other teams and the TV see a count and never who chose what.
  await g.api(g.path + '/offer', keyOf(members[0]), offerCommand(atOffer, 'vote', {choice:'take', offerNumber:atOffer.offer.turn.offers.length, stage:'offer'}));
  await g.api(g.path + '/offer', keyOf(members[1]), offerCommand(await g.state(keyOf(members[1])), 'vote', {choice:'play', offerNumber:atOffer.offer.turn.offers.length, stage:'offer'}));
  const outsider = states.find(state => !members.includes(state.player.id));
  for (const key of [g.host, keyOf(members[2]), keyOf(outsider.player.id)]) {
    const view = await g.state(key);
    assert.deepEqual(Object.keys(view.offer.turn.votes ?? {}).sort(), ['count', 'of']);
    assert.equal(view.offer.turn.votes.count, 2);
    assert.equal(view.offer.myVote ?? null, null, 'nobody sees another person\'s vote');
    assert.ok(!JSON.stringify(view).includes('voteOrder'));
  }
  assert.equal((await g.state(keyOf(members[0]))).offer.myVote, 'take', 'a voter sees only their own vote');
});

test('Tumble Tray takes 30 in Teams and refuses a 13-player individual start with a pointer to Teams', async t => {
  const server = await startServer(t);
  const teams = await makeRoom(server, {mode:'edge', count:6, playStyle:'teams', teamCount:4});
  await teams.api(teams.path + '/join', undefined, {name:'Guest 31'}, 409);
  await teams.advance(teams.keys[0], await teams.state(teams.host));
  const started = await teams.state(teams.host);
  assert.notEqual(started.phase, 'lobby');
  const solo = await makeRoom(server, {mode:'edge', count:6, playStyle:'individual'}, 13);
  const response = await fetch(server.origin + '/api/rooms' + solo.path + '/advance', {method:'POST',
    headers:{'content-type':'application/json', 'x-game-key':solo.keys[0]}, body:JSON.stringify((({game, phase, index}) => ({game, phase, index}))(await solo.state(solo.host)))});
  assert.equal(response.status, 409);
  assert.match((await response.json()).error, /up to 12 individual players\. Choose Teams for a bigger group \(up to 30\)/);
});
