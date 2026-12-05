// Stuck rooms, item 5 (owner, 5 December 2026): a phone told "room not found" keeps its saved seat for 20
// minutes, matching the time a TV's sealed copy can bring the room back (KEEP_MAX_AGE_MS). A TV restoring the
// room after a deploy then gets its phones back rather than them finding their nickname taken.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KEEP_MAX_AGE_MS } from '../room-handover.js';
import { lobby, startServer } from './stuck-rooms-helpers.js';

const store = new Map();
globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key) };
const { forgetPlayer, keepPlayerAfterMissing, missingRoomSeatMs, rememberPlayer, rememberedPlayer } = await import('../public/room-session.js');

test('the saved seat lasts the TV\'s restore window after "room not found", counted from the first one', () => {
  assert.equal(missingRoomSeatMs, KEEP_MAX_AGE_MS, 'the same 20 minutes as the sealed copy');
  const realNow = Date.now;
  try {
    const start = realNow();
    rememberPlayer({ code: '123456', key: 'phone-key', host: false, name: 'Sam' });
    Date.now = () => start;
    keepPlayerAfterMissing('123456', start);
    Date.now = () => start + 19 * 60 * 1000;
    assert.equal(rememberedPlayer('123456')?.key, 'phone-key', 'kept at 19 minutes');
    // A second "not found" (the player tried again) does not extend it, even after a fresh rememberPlayer.
    rememberPlayer({ ...rememberedPlayer('123456') });
    keepPlayerAfterMissing('123456', Date.now());
    Date.now = () => start + missingRoomSeatMs + 1000;
    assert.equal(rememberedPlayer('123456'), undefined, 'gone after 20 minutes');
    // The room coming back clears the mark: the seat is an ordinary recent room again (24 hours).
    Date.now = () => start;
    rememberPlayer({ code: '654321', key: 'other-key', host: false });
    keepPlayerAfterMissing('654321', start);
    rememberPlayer({ ...rememberedPlayer('654321'), missingSince: undefined });
    Date.now = () => start + missingRoomSeatMs + 1000;
    assert.equal(rememberedPlayer('654321')?.key, 'other-key');
    assert.equal(rememberedPlayer('654321').missingSince, undefined);
    forgetPlayer('654321');
    assert.equal(rememberedPlayer('654321'), undefined, 'a refused key is still forgotten at once');
  } finally {
    Date.now = realNow;
  }
});

test('the phone keeps the seat on a 404 and forgets it on a 403; it clears the mark once the room answers', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /error\.status === 404 \? keepPlayerAfterMissing\(current\.code\) : forgetPlayer\(current\.code\)/);
  assert.match(app, /current\.missingSince !== undefined\) \{\s*delete current\.missingSince;\s*rememberPlayer\(\{ \.\.\.current, missingSince: undefined \}\);/);
});

test('a restored room takes its phone back by the saved key, so the nickname is not "taken"', { timeout: 60_000 }, async t => {
  const first = await startServer(t);
  const room = await lobby(first, { mode: 'classic', count: 5 }, 2);
  const copy = await first.ok(room.path + '/keep', room.host);
  await first.stop();
  // The new server has no room yet, and its short wait for a returning TV has passed: phones are told "not found".
  const second = await startServer(t, { ROOM_RESTORE_WINDOW_MS: '1' });
  assert.equal((await second.call(room.path, room.keys[1])).status, 404, 'room not found');
  // A fresh join with the same name would be refused once the room is back, so the phone keeps its key instead.
  assert.equal((await second.call('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  const back = await second.ok(room.path, room.keys[1]);
  assert.equal(back.player.name, 'Sam', 'the saved key is the same seat');
  assert.equal((await second.call(room.path + '/join', undefined, { name: 'Sam' })).status, 409, 'a new join would have found the name taken');
});
