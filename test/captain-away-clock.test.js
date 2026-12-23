// How long the captain's phone must be gone before somebody else is made captain (owner, 23 December 2026): the real
// ten seconds, and a server restart in the middle of a wait. The rules themselves are in captain-away.test.js.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { liveRoom, openLive, start, startServer, until } from './stuck-rooms-helpers.js';

const options = { timeout: 90_000 };

test('a restart in the middle of the wait: everyone is given time to come back, and then somebody here takes over', options, async t => {
  const server = await startServer(t, { CAPTAIN_AWAY_MS: '4000' });
  const room = await liveRoom(t, server, {}, 3);
  const [alex, sam, robin] = room.phones;
  await start(room);
  alex.live.close();
  await pause(2000);
  assert.equal(await room.captain(), alex.id);
  const copy = await server.ok(room.path + '/keep', room.host);
  await server.stop();
  const next = await startServer(t, { CAPTAIN_AWAY_MS: '4000' });
  assert.equal((await next.call('/restore', room.host, { room: copy.room })).status, 201);
  const restored = Date.now();
  const tv = openLive(t, next, room.code, room.host);
  const [samBack, robinBack] = [sam, robin].map(phone => openLive(t, next, room.code, phone.key));
  await Promise.all([tv.ready, samBack.ready, robinBack.ready]);
  // The seconds before the restart do not count: Alex's phone has to find the new server too.
  await pause(9000);
  assert.equal((await next.ok(room.path, room.host)).captainId, alex.id);
  // No request from anyone, and no timer to lose: the presence check of the new server does it.
  await until(() => tv.last()?.captainNews, 'a new captain after the restart', 45_000);
  assert.ok(Date.now() - restored > 30_000, 'the usual time to reconnect came first');
  assert.equal(tv.last().captainNews.name, sam.name);
  await until(() => samBack.last()?.isCaptain === true, 'Sam to be told');
  assert.equal((await next.ok(room.path, alex.key)).isCaptain, false);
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

test('a phone that dies with its stream still open: a new captain just as soon, and the seat can be carried on', options, async t => {
  const server = await startServer(t);
  const room = await liveRoom(t, server, {}, 2);
  const [alex, sam] = room.phones;
  const say = phone => server.ok(room.path + '/here', phone.key, {});
  // Both phones say "here" every three seconds, as the page does.
  for (let i = 0; i < 4; i++) { await Promise.all([say(alex), say(sam)]); await pause(3000); }
  assert.equal(await room.captain(), alex.id);
  assert.deepEqual((await server.ok(room.path + '/away')).seats, []);
  assert.equal((await server.call(room.path + '/here', undefined, {})).status, 403, 'players only');
  // Alex's phone runs out of battery: nothing more is heard, and the stream is never closed.
  const left = Date.now();
  const talking = setInterval(() => say(sam).catch(() => {}), 3000);
  t.after(() => clearInterval(talking));
  await until(() => sam.live.last()?.isCaptain === true, 'Sam to be made captain', 20_000);
  const took = Date.now() - left;
  assert.ok(took >= 7000 && took <= 17_000, took + ' ms');
  assert.deepEqual((await server.ok(room.path + '/away')).seats.map(seat => seat.name), ['Alex']);
  const back = await server.ok(room.path + '/rejoin', undefined, { player: alex.id }, 201);
  const again = openLive(t, server, room.code, back.key);
  assert.equal(await again.ready, 200);
  await until(() => again.last()?.player?.id === alex.id, 'Alex back on another phone');
  assert.deepEqual((await server.ok(room.path + '/away')).seats, []);
  assert.equal((await server.call(room.path, alex.key)).body.code, 'seat-moved');
});
