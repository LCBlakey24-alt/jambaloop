// The captain's phone has gone: somebody who is here is made captain, in every part of an evening (owner, 23 December
// 2026). A real server; phones are live streams, as on the night. CAPTAIN_AWAY_MS shortens the 10 seconds here,
// except in the last test, which keeps the real clock.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { captainAwayMs } from '../room-presence.js';
import { captainNoticeView } from '../public/captain-cover-view.js';
import { pageClosedNote, settingsSnapshot } from '../public/lobby-picker.js';
import { names, openLive, start, startServer, until } from './stuck-rooms-helpers.js';

const quick = { CAPTAIN_AWAY_MS: '1000' };
const options = { timeout: 90_000 };
const settings = { mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 0 };

/** A room with the TV and each phone on its own live stream, joined in order. */
async function liveRoom(t, server, extra = {}, count = 3) {
  const { code, host } = await server.ok('', undefined, { ...settings, ...extra }, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  const phones = [];
  for (const name of names.slice(0, count)) {
    const { key } = await server.ok(path + '/join', undefined, { name }, 201);
    const live = openLive(t, server, code, key);
    await live.ready;
    phones.push({ name, key, live, id: (await server.ok(path, key)).player.id });
    await pause(5);
  }
  const room = { code, path, host, server, tv, phones };
  room.view = (key = host) => server.ok(path, key);
  room.captain = async () => (await room.view()).captainId;
  room.advance = async key => { const s = await room.view(); return server.call(path + '/advance', key, { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }); };
  /** The captain's phone goes; the next person takes over by the presence check alone. */
  room.handOver = async (from, to) => {
    from.live.close();
    await until(() => to.live.last()?.isCaptain === true, to.name + ' to be made captain', 12_000);
    assert.deepEqual([to.live.last().captainNotice.id, to.live.last().captainNotice.reason], [to.id, 'away']);
    assert.equal(to.live.last().captainNotice.at, undefined);
    await until(() => room.tv.last()?.captainNews?.name === to.name, 'the TV to be told');
    assert.equal(await room.captain(), to.id);
  };
  room.back = async phone => { phone.live = openLive(t, server, code, phone.key); await phone.live.ready; await until(() => phone.live.last(), phone.name + ' back'); };
  return room;
}

test('ten seconds, and the words are short', () => {
  assert.equal(captainAwayMs, 10_000);
  const notice = captainNoticeView({ captainNotice: { version: 2, id: 'x', reason: 'away' } }, { escape: String });
  assert.match(notice, /You are the captain now\.<\/strong> The last captain’s phone has gone\./);
});

test('in the lobby, the picker and an open settings page', options, async t => {
  const server = await startServer(t, quick);
  const room = await liveRoom(t, server, { picker: true });
  const [alex, sam, robin] = room.phones;
  assert.equal(await room.captain(), alex.id);
  // The captain has a game's settings open when their phone goes.
  await server.ok(room.path + '/browse', alex.key, { open: true, game: 1, skipIntro: true });
  await server.ok(room.path + '/setting-up', alex.key, { open: true, mode: 'classic', game: 1 });
  const opened = await room.view(alex.key);
  const page = { mode: 'classic', snapshot: settingsSnapshot(opened) };
  await room.handOver(alex, sam);
  assert.equal((await room.view()).settingUp, undefined, 'the page is no longer open for the room');
  // The new captain can open it at once.
  await server.ok(room.path + '/setting-up', sam.key, { open: true, mode: 'classic', game: 1 });
  assert.equal((await room.view()).settingUp.by, 'captain');
  // The old captain comes back as an ordinary player: their page closes with a line, and their buttons are refused.
  await room.back(alex);
  const returned = await room.view(alex.key);
  assert.equal(returned.isCaptain, false);
  assert.equal(returned.captainNotice, undefined);
  assert.match(pageClosedNote(page, returned, { host: false }), /captain/i);
  assert.equal((await server.call(room.path + '/setting-up', alex.key, { open: false, mode: 'classic', game: 1 })).status, 403);
  assert.equal((await room.view()).settingUp.by, 'captain', 'the new captain’s page is still open');
  assert.equal((await server.call(room.path + '/browse', alex.key, { mode: 'wheel', game: 1 })).status, 403);
  // Given back, they are captain again.
  await server.ok(room.path + '/captain', sam.key, { player: alex.id, game: 1 });
  assert.equal(await room.captain(), alex.id);
  assert.ok(robin);
});

test('at every step of a question game and on the results', options, async t => {
  const server = await startServer(t, quick);
  const room = await liveRoom(t, server, { mode: 'knockout', count: 20 }, 3);
  await start(room);
  const seen = [];
  const order = [...room.phones];
  // Whoever is captain goes, the next takes over, and the one before comes back to the end of the line.
  const change = async () => {
    const phase = (await room.view()).phase;
    const captain = order.find(phone => phone.id === room.tv.last().captainId) ?? order[0];
    const others = order.filter(phone => phone !== captain).sort((a, b) => (a.since ?? 0) - (b.since ?? 0));
    await room.handOver(captain, others[0]);
    // The hearts move on to the answers on their own clock.
    if (phase !== 'hearts') assert.equal((await room.view()).phase, phase, 'the game itself has not moved');
    // The new captain's phone moves the game on; the old one no longer can.
    assert.equal((await room.advance(captain.key)).status, 403);
    captain.since = Date.now();
    await room.back(captain);
    seen.push(phase);
  };
  for (const wanted of ['question', 'hearts', 'reveal']) {
    await until(async () => (await room.view()).phase === wanted || (await room.advance(room.host), false), wanted);
    await change();
  }
  for (let i = 0; i < 300 && (await room.view()).phase !== 'finished'; i++) await room.advance(room.host);
  await change();
  assert.deepEqual([seen[0], seen.at(-1)], ['question', 'finished']);
  assert.ok(seen.includes('hearts') && seen.includes('reveal'), seen.join());
});

test('never a computer player or somebody away; with nobody here the role waits', options, async t => {
  const server = await startServer(t, quick);
  const room = await liveRoom(t, server, {}, 3);
  const [alex, sam, robin] = room.phones;
  await server.ok(room.path + '/computer', room.host, { game: 1, action: 'add', level: 'easy' });
  sam.live.close(); robin.live.close();
  await pause(300);
  alex.live.close();
  await pause(6500);
  assert.equal(await room.captain(), alex.id, 'only a computer player is here: nobody is made captain');
  await room.back(robin);
  await until(() => robin.live.last()?.isCaptain === true, 'the first person back', 12_000);
  assert.equal(await room.captain(), robin.id);
});

test('the Wi-Fi drops for everybody: the first phone back does not take the role from a captain just behind it', options, async t => {
  const server = await startServer(t, { CAPTAIN_AWAY_MS: '5000' });
  const room = await liveRoom(t, server, {}, 2);
  const [alex, sam] = room.phones;
  for (const phone of room.phones) phone.live.close();
  await pause(8500);
  await room.back(sam);
  await pause(1500);
  assert.equal(await room.captain(), alex.id);
  await room.back(alex);
  await pause(6500);
  assert.equal(await room.captain(), alex.id, 'the captain is back and keeps the role');
});

test('on the real clock: not on a short lock or a reload, then within about 15 seconds', options, async t => {
  const server = await startServer(t);
  const room = await liveRoom(t, server, {}, 2);
  const [alex, sam] = room.phones;
  alex.live.close();
  await pause(7000);
  assert.equal(await room.captain(), alex.id, 'locked for seven seconds');
  await room.back(alex);
  await pause(4000);
  assert.equal(await room.captain(), alex.id);
  const left = Date.now();
  alex.live.close();
  await until(() => sam.live.last()?.isCaptain === true, 'Sam to be made captain', 20_000);
  const took = Date.now() - left;
  assert.ok(took >= 9900 && took <= 16_000, took + ' ms');
});
