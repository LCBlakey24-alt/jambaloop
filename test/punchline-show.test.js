import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import test from 'node:test';
import {startSocialRound, advanceSocial, controlPunchlineShow, publicSocial} from '../social-games.js';
import {encodeRoom, decodeRoom} from '../room-handover.js';
import {punchlineRoundView} from '../public/punchline-show.js';
import {momentFor} from '../public/moment-calls.js';

const publish = () => {};
function roomFixture(mode = 'punchline', count = 3) {
  const keys = ['a', 'b', 'c'];
  const room = {mode, game: 1, index: 0, count, host: 'tv', captain: 'a', seen: new Set(), playStyle: 'individual', teams: [],
    players: new Map(keys.map((key, index) => [key, {id: 'p' + index, name: 'Writer ' + key, score: 0}])),
    lastSeen: new Map(keys.map(key => [key, Date.now()]))};
  startSocialRound(room, publish);
  return room;
}
function showAction(room, action, key = room.host, overrides = {}) {
  return controlPunchlineShow(room, key, {game: room.game, index: room.index, phase: room.phase, version: room.party.show?.version ?? 0, action, ...overrides}, publish);
}
function voteFixture(room, enabled = true) {
  if (enabled) assert.equal(showAction(room, 'enable')[0], 204);
  for (const key of room.players.keys()) room.party.entries.set(key, {id: key + '-entry', key, text: 'A joke by ' + key});
  advanceSocial(room, publish);
  const entries = room.party.ballot;
  for (let i = 0; i < entries.length; i++) room.party.votes.set(entries[i].key, entries[(i + 1) % entries.length].id);
  advanceSocial(room, publish);
}

test('Punchline defaults to the full gallery and preserves ordinary immediate scoring', () => {
  const room = roomFixture();
  assert.equal(publicSocial(room, 'tv').show.enabled, false);
  voteFixture(room, false);
  assert.equal(room.phase, 'party-reveal');
  assert.ok([...room.players.values()].every(player => player.score === 100));
  assert.ok(publicSocial(room, 'tv').ballot.every(entry => entry.name && entry.votes === 1));
  assert.equal(publicSocial(room, 'tv').favourites.length, 3);
  assert.equal(publicSocial(room, 'tv').show.stage, 'complete');
});

test('staged Punchline results withhold identities, counts and score changes until their public steps', () => {
  const room = roomFixture();
  voteFixture(room);
  for (const key of ['tv', ...room.players.keys()]) {
    const shown = publicSocial(room, key);
    assert.equal(shown.show.stage, 'results');
    assert.equal(shown.show.revealed, 0);
    assert.equal(shown.favourites, undefined);
    assert.ok(shown.ballot.every(entry => entry.name === undefined && entry.votes === undefined));
    for (const secret of ['entries', 'totals', 'pendingScores', 'votes']) assert.equal(shown[secret], undefined);
  }
  const version = room.party.show.version;
  assert.equal(showAction(room, 'reveal', 'b')[0], 403);
  assert.equal(showAction(room, 'reveal', 'a')[0], 204, 'captain can present');
  assert.equal(showAction(room, 'reveal', 'a', {version})[0], 409, 'a retry cannot reveal a second entry');
  const shown = publicSocial(room, 'tv');
  assert.equal(shown.ballot[0].votes, 1);
  assert.equal(shown.ballot[0].name, room.players.get(room.party.ballot[0].key).name);
  assert.ok(shown.ballot.slice(1).every(entry => entry.name === undefined && entry.votes === undefined));
  assert.ok([...room.players.values()].every(player => player.score === 0));
  assert.equal(showAction(room, 'reveal', 'tv', {index: 1})[0], 409);
  assert.equal(showAction(room, 'reveal', 'tv', {game: 2})[0], 409);
  assert.equal(showAction(room, 'skip')[0], 204);
  assert.equal(publicSocial(room, 'tv').show.stage, 'complete');
  assert.ok([...room.players.values()].every(player => player.score === 100));
  assert.equal(showAction(room, 'skip')[0], 409, 'completed scores cannot be settled twice');
});

test('one click reveals one full result, final ties share the round and opt-in carries to the next round', () => {
  const room = roomFixture();
  voteFixture(room);
  for (let i = 1; i <= 3; i++) {
    assert.equal(showAction(room, 'reveal')[0], 204);
    assert.equal(publicSocial(room, 'tv').show.revealed, i);
  }
  assert.equal(publicSocial(room, 'tv').favourites.length, 3);
  assert.ok([...room.players.values()].every(player => player.score === 100));
  advanceSocial(room, publish);
  assert.equal(room.phase, 'party-write');
  assert.equal(room.index, 1);
  assert.deepEqual(room.party.show, {enabled: true, gallery: false, focus: 0, version: 0});
  assert.equal(showAction(room, 'disable')[0], 204);
  voteFixture(room, false);
  assert.equal(publicSocial(room, 'tv').show.stage, 'complete');
  assert.ok([...room.players.values()].every(player => player.score === 200));
});

test('a partially revealed round survives serialisation without revealing another entry or losing held points', () => {
  const room = roomFixture();
  voteFixture(room);
  showAction(room, 'reveal');
  const encoded = encodeRoom(room);
  assert.deepEqual(encoded.skipped, []);
  const restored = decodeRoom(JSON.parse(JSON.stringify(encoded.data)), encoded.images);
  assert.deepEqual(publicSocial(restored, 'tv'), publicSocial(room, 'tv'));
  showAction(restored, 'skip');
  assert.ok([...restored.players.values()].every(player => player.score === 100));
  assert.ok([...room.players.values()].every(player => player.score === 0));
});

test('empty ballots and legacy rooms finish without a presentation dead end', () => {
  const room = roomFixture();
  showAction(room, 'enable');
  advanceSocial(room, publish);
  assert.equal(room.phase, 'party-reveal');
  assert.equal(publicSocial(room, 'tv').show.stage, 'complete');
  assert.deepEqual(publicSocial(room, 'tv').ballot, []);
  advanceSocial(room, publish);
  assert.equal(room.index, 1);
  delete room.party.show;
  assert.equal(publicSocial(room, 'tv').show.enabled, false);
  assert.equal(showAction(room, 'enable')[0], 204, 'a restored older room can opt in');
  const cards = roomFixture('cards');
  assert.equal(publicSocial(cards, 'tv').show, undefined);
  assert.equal(showAction(cards, 'enable')[0], 409);
  const noVotes = roomFixture();
  showAction(noVotes, 'enable');
  for (const key of noVotes.players.keys()) noVotes.party.entries.set(key, {id: key, key, text: 'Unvoted line ' + key});
  advanceSocial(noVotes, publish);
  showAction(noVotes, 'gallery');
  assert.equal(publicSocial(noVotes, 'tv').show.enabled, true, 'the full gallery keeps staged results enabled');
  assert.equal(publicSocial(noVotes, 'tv').show.gallery, true);
  advanceSocial(noVotes, publish);
  assert.equal(publicSocial(noVotes, 'tv').show.stage, 'results');
  showAction(noVotes, 'skip');
  assert.equal(publicSocial(noVotes, 'tv').favourites, undefined, 'zero votes do not invent favourites');
  assert.ok([...noVotes.players.values()].every(player => player.score === 0));
});

test('Punchline narrator waits for complete results, and view escapes player text with equal tied recognition', () => {
  const before = {game: 1, mode: 'punchline', phase: 'party-vote', index: 0, total: 3, party: {}};
  const partial = {...before, phase: 'party-reveal', party: {show: {stage: 'results'}, ballot: [{votes: 2}, {}]}};
  assert.equal(momentFor(before, partial), undefined);
  const complete = {...partial, party: {show: {stage: 'complete'}, ballot: [{votes: 2}, {votes: 2}]}};
  assert.deepEqual(momentFor(partial, complete)?.slice(0, 2), ['funny', 'tie']);
  assert.equal(momentFor(complete, complete), undefined);
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const html = punchlineRoundView({...complete, party: {...complete.party, prompt: '<script>prompt</script>', favourites: ['a', 'b'],
    ballot: [{id: 'a', name: '<Writer>', text: '<img src=x>', votes: 2}, {id: 'b', name: 'Other', text: 'Another line', votes: 2}]}},
  {host: true, canControl: true, escape, vote: () => '', next: () => ''});
  assert.doesNotMatch(html, /<script>|<img src=x>|<Writer>/);
  assert.match(html, /2 joint round favourites/);
  assert.equal((html.match(/punchline-favourite-entry/g) ?? []).length, 2);
});

// A real HTTP/stream round checks the wider scoreboard and controller contract,
// not only the publicSocial projection in isolation.
async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: 'punchline-test-seal-key-2026'}, stdio: ['ignore', 'pipe', 'inherit']});
  t.after(() => child.kill('SIGKILL'));
  const [output] = await once(child.stdout, 'data');
  child.stdout.resume();
  return String(output).match(/http:\/\/localhost:\d+/)[0];
}
function apiAt(origin) {
  return async (path, key, body, expected = 200) => {
    const response = await fetch(origin + '/api/rooms' + path, {method: body === undefined ? 'GET' : 'POST',
      headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})}, body: JSON.stringify(body)});
    const data = response.status === 204 ? undefined : await response.json();
    assert.equal(response.status, expected, JSON.stringify(data));
    return data;
  };
}
async function firstLiveState(origin, path, key) {
  const request = get(origin + '/api/rooms' + path + '/live', {headers: {'x-game-key': key}});
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  return new Promise((resolve, reject) => {
    let buffer = '';
    response.on('error', reject);
    response.on('data', chunk => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim(); buffer = buffer.slice(newline + 1);
        if (!line) continue;
        const value = JSON.parse(line);
        if (value.phase) {resolve(value); request.destroy(); return;}
      }
    });
  });
}

test('HTTP and streams hold team/phone scores, enforce host/captain steps, and restore the exact partial reveal', async t => {
  let origin = await startServer(t);
  let api = apiAt(origin);
  const {code, host} = await api('', undefined, {mode: 'punchline', category: 'mixed', format: 'choice', count: 3, seconds: 0, playStyle: 'teams', teamCount: 2}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of ['Alex', 'Bailey', 'Casey', 'Drew']) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  let state = await api(path, host);
  const advance = state => ({game: state.game, phase: state.phase, index: state.index, punchlineVersion: state.party?.show?.version});
  await api(path + '/advance', host, advance(state), 204);
  state = await api(path, host);
  const command = (state, action) => ({game: state.game, phase: state.phase, index: state.index, version: state.party.show.version, action});
  await api(path + '/punchline-show', keys[1], command(state, 'enable'), 403);
  await api(path + '/punchline-show', keys[0], command(state, 'enable'), 204);
  for (const [i, key] of keys.entries()) await api(path + '/party', key, {game: state.game, index: 0, action: 'write', text: 'Original line ' + i}, 204);
  state = await api(path, host);
  assert.equal(state.phase, 'party-vote');
  const ballotIds = state.party.ballot.map(entry => entry.id);
  await api(path + '/punchline-show', host, command(state, 'next'), 204);
  assert.deepEqual((await api(path, keys[2])).party.ballot.map(entry => entry.id), ballotIds, 'TV browsing never filters or reorders a phone ballot');
  for (const [i, key] of keys.entries()) {
    const target = state.party.ballot.find(entry => entry.text === 'Original line ' + ((i + 1) % keys.length));
    await api(path + '/party', key, {game: state.game, index: 0, action: 'vote', id: target.id}, 204);
  }
  const checkHeld = state => {
    assert.equal(state.phase, 'party-reveal');
    assert.ok(state.players.every(player => player.score === 0));
    assert.ok(state.teams.every(team => team.score === 0));
    if (state.player) assert.equal(state.player.score, 0);
    assert.equal(state.party.favourites, undefined);
    assert.ok(state.party.ballot.slice(state.party.show.revealed).every(entry => entry.name === undefined && entry.votes === undefined));
  };
  for (const key of [host, ...keys]) checkHeld(await api(path, key));
  checkHeld(await firstLiveState(origin, path, host));
  checkHeld(await firstLiveState(origin, path, keys[1]));
  state = await api(path, host);
  const staleAdvance = advance(state);
  const firstReveal = command(state, 'reveal');
  await api(path + '/punchline-show', keys[0], firstReveal, 204);
  await api(path + '/punchline-show', keys[0], firstReveal, 409);
  state = await api(path, host);
  assert.equal(state.party.show.revealed, 1);
  checkHeld(state);
  const copy = await api(path + '/keep?revision=&faces=', host);
  origin = await startServer(t);
  api = apiAt(origin);
  await api('/restore', host, {room: copy.room, faces: copy.faces}, 201);
  const restored = await api(path, host);
  assert.deepEqual(restored.party, state.party);
  checkHeld(restored);
  await api(path + '/punchline-show', keys[0], command(restored, 'skip'), 204);
  const complete = await api(path, host);
  assert.equal(complete.party.show.stage, 'complete');
  assert.equal(complete.party.favourites.length, 4);
  assert.ok(complete.players.every(player => player.score === 100));
  assert.ok(complete.teams.every(team => team.score > 0));
  await api(path + '/advance', host, staleAdvance, 204);
  assert.equal((await api(path, host)).index, 0, 'a late advance cannot skip past the completed results');
  await api(path + '/advance', keys[0], advance(complete), 204);
  const next = await api(path, host);
  assert.equal(next.index, 1);
  assert.equal(next.phase, 'party-write');
  assert.equal(next.party.show.enabled, true);
  assert.ok(next.players.every(player => player.score === 100), 'points awarded only once across restore and retries');
});
