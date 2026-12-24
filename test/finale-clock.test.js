// The end of a game is one show on every screen (owner, 23 December 2026): the TV counts the places down and gives
// the awards one at a time; each phone hears its own place and its own awards at those moments, and nobody else's.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import test from 'node:test';
import {deskAwards, nextCeremonyStep, openCeremony, ownFinale} from '../awards.js';
import {currentFrame, finaleStage, frameView, revealFrames} from '../public/ceremony.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

const people = [['a', 900], ['b', 700], ['c', 500], ['d', 100]].map(([id, score], index) => ({id, name: id.toUpperCase(), score, rank: index + 1, avatar: 'mascot:fox', wins: 4 - index, misses: index}));

test('a phone learns its own place as the TV reaches it, and the winner last', () => {
  const awards = deskAwards(people), ceremony = openCeremony(revealFrames(people, awards), 1000);
  const at = id => ownFinale({ceremony, awards}, {id}).finale.place;
  assert.ok(at('d') < at('c') && at('c') < at('b') && at('b') < at('a'), 'last place first');
  assert.ok(at('a') < ceremony.scores, 'the winner is named before the full results open');
  const own = ownFinale({ceremony, awards}, {id: 'a'});
  assert.equal(finaleStage(own.finale, 1000), 'wait');
  assert.equal(finaleStage(own.finale, 1000 + own.finale.place), 'place');
  assert.equal(finaleStage(own.finale, 1000 + ceremony.scores), 'full');
  assert.equal(finaleStage({...own.finale, skipped: true}, 1000), 'full');
});

test('each phone gets its own awards only, timed to the TV', () => {
  const awards = deskAwards(people), ceremony = openCeremony(revealFrames(people, awards), 0);
  const mine = ownFinale({ceremony, awards}, {id: 'a'}).ownAwards, last = ownFinale({ceremony, awards}, {id: 'd'}).ownAwards;
  assert.deepEqual(mine.map(award => award.id), ['correct']);
  assert.deepEqual(last.map(award => award.id), ['wrong']);
  assert.equal(last[0].value, '3 wrong');
  assert.ok(mine[0].at >= ceremony.scores, 'awards come after the places');
  assert.ok(!JSON.stringify(mine).includes('"d"') && mine.every(award => !('winners' in award) && !('names' in award)));
});

test('Next on the TV moves every screen to the following step, once each, and stops at the end', () => {
  const ceremony = openCeremony(revealFrames(people, []), 50_000);
  for (let step = 1; step < ceremony.steps.length; step++) {
    assert.equal(nextCeremonyStep(ceremony, 50_000), true);
    assert.equal(currentFrame(ceremony, 50_000), step);
  }
  assert.equal(nextCeremonyStep(ceremony, 50_000), true);
  assert.equal(currentFrame(ceremony, 50_000), -1, 'over');
  assert.equal(nextCeremonyStep(ceremony, 50_000), false);
  assert.equal(nextCeremonyStep({...openCeremony(revealFrames(people, []), 0), skipped: true}, 10), false);
});

test('a massive group is not read out one by one: the last 24 before the podium are, everyone else is shown together', () => {
  const group = count => Array.from({length: count}, (_, index) => ({id: 'p' + index, name: 'P' + index, score: 1000 - index, rank: index + 1}));
  const length = count => openCeremony(revealFrames(group(count), []), 0).steps.at(-1) / 1000;
  assert.equal(revealFrames(group(39), []).some(frame => frame.crowd), false, '39 players are all read out');
  const frames = revealFrames(group(300), []), ceremony = openCeremony(frames, 0);
  assert.deepEqual(frames.map(frame => frame.rows.length), [0, 273, 12, 12, 1, 1, 1]);
  assert.equal(frames[2].rows[0].rank, 27, 'the read-out starts at 27th');
  assert.equal(length(300), length(60), 'and 300 people take no longer than 60');
  assert.ok(length(300) < 60 && length(300) < length(39) + 1, length(300) + ' seconds');
  const at = index => ownFinale({ceremony, awards: []}, {id: 'p' + index}).finale.place;
  assert.equal(at(299), at(27), 'the crowd all hear their place at once');
  assert.ok(at(27) < at(26) && at(26) < at(2) && at(2) < at(0));
  const html = frameView(frames[1], String, () => '');
  assert.match(html, /273 players\. Your place is on your phone\./);
  assert.equal(html.match(/<li>/g).length, 273);
  assert.doesNotMatch(html, /pts|#\d/, 'no scores and no last place');
});

test('a finale that was never given a running order simply shows the results', () => {
  assert.deepEqual(ownFinale({ceremony: {starts: 5, skipped: false}, awards: []}, {id: 'a'}), {finale: undefined, ownAwards: []});
  assert.equal(finaleStage(undefined, 5), 'full');
});

test('games with an engine of their own end with the same timed show, on the server that ends them and after a restore', async t => {
  const secret = 'finale-clock-test-only', key = sealingKey(secret);
  const start = async () => {
    const child = spawn(process.execPath, ['server.js'], {cwd: new URL('..', import.meta.url).pathname, env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret}, stdio: ['ignore', 'pipe', 'inherit']});
    t.after(() => child.kill('SIGKILL'));
    const [output] = await once(child.stdout, 'data');
    child.stdout.resume();
    const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
    const watching = new AbortController();
    t.after(() => watching.abort());
    const api = async (path, who, body, expected = body === undefined ? 200 : 204) => {
      const response = await fetch(origin + '/api/rooms' + path, {method: body === undefined ? 'GET' : 'POST', headers: {'content-type': 'application/json', ...(who ? {'x-game-key': who} : {})}, body: body && JSON.stringify(body)});
      const result = response.status === 204 ? undefined : await response.json();
      assert.equal(response.status, expected, path + ': ' + result?.error);
      return result;
    };
    api.watch = who => fetch(origin + '/api/rooms' + path + '/live', {headers: {'x-game-key': who}, signal: watching.signal})
      .then(response => { assert.equal(response.status, 200); response.body.pipeTo(new WritableStream()).catch(() => {}); });
    return api;
  };
  let path;
  const first = await start();
  const {code, host} = await first('', undefined, {mode: 'edge', category: 'mixed', count: 6, seconds: 0}, 201);
  path = '/' + code;
  const keys = [];
  for (const name of ['Ada', 'Ben', 'Cy']) keys.push((await first(path + '/join', undefined, {name}, 201)).key);
  const lobby = await first(path, host);
  await first(path + '/advance', host, {game: lobby.game, index: lobby.index, phase: lobby.phase, lobbyVersion: lobby.lobbyVersion});
  const kept = await first(path + '/keep', host);
  const change = edit => { const room = openKept(key, kept.room, kept.faces).room; edit(room); return {room: keepRoom(key, room, {now: Date.now()}).room, faces: kept.faces}; };
  const timed = async (api, label) => {
    const alone = await api(path, keys[0]);
    assert.equal(alone.finale, undefined, label + ': with no TV watching, a phone shows the results at once');
    await api.watch(host);
    const tv = await api(path, host);
    assert.equal(tv.phase, 'finished', label);
    assert.ok(tv.ceremony.steps.length >= 4, label + ': an opening, then three places');
    const own = await Promise.all(keys.map(who => api(path, who)));
    assert.ok(own.every(view => view.finale.place <= view.finale.scores && view.ceremony === undefined), label + ': each phone knows only its own moment');
  };
  // The last reveal: the TV's Next ends the game.
  const second = await start();
  await second('/restore', host, change(room => { room.phase = 'edge-reveal'; room.index = room.count - 1; room.party.dropIndex = room.party.order?.length ?? 0; }), 201);
  const reveal = await second(path, host);
  await second(path + '/advance', host, {game: reveal.game, index: reveal.index, phase: reveal.phase, clockVersion: reveal.clockVersion});
  await timed(second, 'ended here');
  // A finished room kept by an older server, which only said when the show began.
  const third = await start();
  await third('/restore', host, change(room => { room.phase = 'finished'; room.awards = []; room.ceremony = {starts: Date.now(), skipped: false}; }), 201);
  await timed(third, 'restored');
});
