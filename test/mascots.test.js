// Mascots in place of player photos (owner direction, 22 December 2026).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { giveMascots, seatMascot, takenMascots } from '../mascot-room.js';
import { MASCOTS, isMascot, mascotOf, mascotPicker, mascotUrl, randomMascot } from '../public/mascots.js';
import { avatarView } from '../public/party-views.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const room = (...avatars) => ({ players: new Map(avatars.map((avatar, index) => ['k' + index, { id: 'p' + index, name: 'P' + index, avatar }])), waiting: new Map() });
const seat = (current, wanted) => {
  const avatar = seatMascot(current, wanted), index = current.players.size;
  current.players.set('k' + index, { id: 'p' + index, avatar });
  return mascotOf(avatar);
};

test('every mascot on the list has its own small flat drawing, and there are no strays', () => {
  assert.equal(MASCOTS.length, 24);
  assert.equal(new Set(MASCOTS.map(({ name }) => name)).size, 24);
  assert.deepEqual(readdirSync(new URL('../public/mascots/', import.meta.url)).sort(), MASCOTS.map(({ id }) => id + '.svg').sort());
  const drawings = MASCOTS.map(({ id }) => read('public' + mascotUrl(id)));
  assert.equal(new Set(drawings).size, 24);
  for (const [index, svg] of drawings.entries()) {
    const { id } = MASCOTS[index];
    assert.match(svg, /viewBox="0 0 100 100"/, id);
    assert.ok(Buffer.byteLength(svg) < 3072, id + ' stays under 3 KB');
    assert.doesNotMatch(svg, /<text|gradient|<filter|<image|<script|<style|href=|\son\w+=/i, id + ' is plain shapes');
  }
});

test('a player gets the mascot they asked for, or the next free one; repeats only once all are in use', () => {
  const current = room();
  assert.equal(seat(current, 'panda'), 'panda');
  assert.equal(seat(current, 'panda'), 'yeti');
  assert.equal(seat(current, 'panda'), 'fox', 'the list goes round');
  assert.deepEqual(takenMascots(current), ['panda', 'yeti', 'fox']);
  while (current.players.size < 24) seat(current);
  assert.equal(takenMascots(current).length, 24, 'the first 24 people all look different');
  assert.equal(seat(current, 'cat'), 'cat');
  assert.equal(seat(current, 'cat'), 'toast', 'then they are shared out evenly');
  while (current.players.size < 48) seat(current);
  const uses = [...current.players.values()].map(player => player.avatar);
  assert.ok(MASCOTS.every(({ id }) => uses.filter(avatar => avatar === mascotUrl(id)).length === 2));
});

test('people waiting for the next game and benched computers keep theirs', () => {
  const current = { ...room(), waiting: new Map([['w', { id: 'w', avatar: mascotUrl('fox') }]]), computerBench: new Map([['c', { id: 'c', avatar: mascotUrl('frog') }]]) };
  assert.equal(seat(current, 'fox'), 'octopus');
});

test('only a mascot from the list counts as a choice or an avatar', () => {
  for (const wrong of [undefined, null, '', 'wolf', 'constructor', '../fox', ['fox'], { id: 'fox' }]) {
    assert.equal(isMascot(wrong), false);
    assert.ok(mascotOf(seatMascot(room(), wrong)), 'the room chooses instead');
  }
  for (const wrong of [undefined, '/computer-player.svg', '/api/rooms/123456/avatar/p1', '/mascots/wolf.svg', 'https://example.com/mascots/fox.svg', { data: 'x' }]) assert.equal(mascotOf(wrong), undefined);
  assert.equal(randomMascot(MASCOTS.slice(1).map(({ id }) => id)), 'fox', 'the one that is left');
  assert.ok(isMascot(randomMascot(MASCOTS.map(({ id }) => id))));
});

test('a room from before mascots gives everyone one, wherever their old picture was copied', () => {
  const photo = '/api/rooms/123456/avatar/p0';
  const current = room(photo, '/computer-player.svg', mascotUrl('owl'), undefined);
  current.avatars = new Map([['p0', Buffer.from('photo')]]);
  current.leaders = [{ id: 'p0', avatar: photo, again: { id: 'p1', avatar: '/computer-player.svg' } }, { id: 'gone', avatar: '/api/rooms/123456/avatar/gone' }];
  current.self = current;
  giveMascots(current);
  assert.equal(current.avatars, undefined);
  const faces = [...current.players.values()].map(player => player.avatar);
  assert.ok(faces.every(mascotOf));
  assert.equal(new Set(faces).size, 4);
  assert.equal(faces[2], mascotUrl('owl'), 'a mascot already chosen stays');
  assert.equal(current.leaders[0].avatar, faces[0]);
  assert.equal(current.leaders[0].again.avatar, faces[1]);
  assert.equal('avatar' in current.leaders[1], false);
});

test('the picker is a named radio group with one mascot ready, and a face is drawn from its address', () => {
  const html = mascotPicker('toast');
  assert.match(html, /<fieldset class="mascot-picker">\s*<legend>Pick your mascot <span data-mascot-name>Crumbs the Toast<\/span><\/legend>/);
  assert.equal(html.match(/<input type="radio" name="mascot"/g).length, 24);
  assert.equal(html.match(/ checked/g).length, 1);
  assert.match(html, /value="toast" aria-label="Crumbs the Toast" checked/);
  assert.match(avatarView({ name: 'Ada', avatar: mascotUrl('fox') }, String), /data-room-avatar="\/mascots\/fox\.svg"/);
});

test('no photo can be taken, sent or served any more', () => {
  for (const file of ['public/app.js', 'public/phone-home.js', 'public/mascots.js']) assert.doesNotMatch(read(file), /type="file"[^>]*image|capture="user"|toDataURL|selfie/i, file);
  assert.doesNotMatch(read('server.js'), /\/avatar\/|room\.avatars/);
  assert.match(read('public/privacy.html'), /does not take, ask for or store photos of players/);
});
