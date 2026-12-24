// Mascots in place of player photos (owner direction, 22 December 2026).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { giveMascots, seatMascot, takenMascots } from '../mascot-room.js';
import { MASCOTS, MASCOT_COLOURS, MASCOT_GROUPS, crowdGrid, isMascot, mascotColour, mascotOf, mascotPicker, mascotUrl, mascotWallView, randomMascot } from '../public/mascots.js';
import { lobbyView } from '../public/game-views.js';
import { roomCapacity } from '../public/game-config.js';
import { avatarView } from '../public/party-views.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const room = (...avatars) => ({ players: new Map(avatars.map((avatar, index) => ['k' + index, { id: 'p' + index, name: 'P' + index, avatar }])), waiting: new Map() });
const seat = (current, wanted) => {
  const avatar = seatMascot(current, wanted), index = current.players.size;
  current.players.set('k' + index, { id: 'p' + index, avatar });
  return mascotOf(avatar);
};

test('every mascot on the list has its own small flat drawing, and there are no strays', () => {
  assert.equal(MASCOTS.length, 60);
  assert.equal(new Set(MASCOTS.map(({ name }) => name)).size, 60);
  assert.deepEqual(MASCOT_GROUPS.map(({ mascots }) => mascots.length), [12, 12, 12, 12, 12], 'a group is one page of large faces');
  assert.deepEqual(readdirSync(new URL('../public/mascots/', import.meta.url)).sort(), MASCOTS.map(({ id }) => id + '.svg').sort());
  const drawings = MASCOTS.map(({ id }) => read('public' + mascotUrl(id)));
  assert.equal(new Set(drawings).size, 60);
  for (const [index, svg] of drawings.entries()) {
    const { id } = MASCOTS[index];
    assert.match(svg, /viewBox="0 0 100 100"/, id);
    assert.ok(Buffer.byteLength(svg) < 3072, id + ' stays under 3 KB, all its moods included');
    // The one style in a picture is the short one that picks a mood.
    assert.doesNotMatch(svg.replace(/<style>[^<]{0,700}<\/style>/, ''), /<text|gradient|<filter|<image|<script|<style|href=|\son\w+=/i, id + ' is plain shapes');
  }
});

test('a player gets the mascot they asked for, or the next free one; repeats only once all are in use', () => {
  const current = room();
  assert.equal(seat(current, 'fox'), 'fox');
  assert.equal(seat(current, 'fox'), 'cat');
  assert.equal(seat(current, 'teapot'), 'teapot');
  assert.equal(seat(current, 'teapot'), 'dog', 'the list goes round');
  assert.deepEqual(takenMascots(current), ['fox', 'cat', 'teapot', 'dog']);
  while (current.players.size < 60) seat(current);
  assert.equal(takenMascots(current).length, 60, 'the first 60 people all look different');
  assert.ok([...current.players.values()].every(({ avatar }) => mascotColour(avatar) === 1), 'in front of the usual cream');
  assert.equal(seat(current, 'cat'), 'cat');
  assert.equal(seat(current, 'cat'), 'dog', 'then they are shared out evenly');
});

test('a massive group: everyone in a full room has a face of their own', () => {
  assert.equal(MASCOTS.length * MASCOT_COLOURS, roomCapacity);
  const current = room();
  while (current.players.size < roomCapacity) seat(current, current.players.size % 3 ? undefined : 'fox');
  const faces = [...current.players.values()].map(({ avatar }) => avatar);
  assert.equal(new Set(faces).size, roomCapacity);
  // Somebody leaves and somebody joins: the gap is filled, not doubled up.
  const [key, { avatar }] = [...current.players][123];
  current.players.delete(key);
  assert.equal(seatMascot(current), avatar);
  // The colour is a mark on the address, so each picture is still fetched once.
  assert.equal(mascotUrl('fox', 3), '/mascots/fox.svg#3');
  assert.equal(mascotOf('/mascots/fox.svg#3'), 'fox');
  assert.equal(mascotColour('/mascots/fox.svg#3'), 3);
  for (const wrong of ['/mascots/fox.svg#1', '/mascots/fox.svg#6', '/mascots/fox.svg#22', '/mascots/fox.svg#', '/mascots/fox.svg?x#2']) assert.equal(mascotOf(wrong), undefined, wrong);
});

test('the TV’s waiting page fits any size of group: faces fill the space without touching', () => {
  for (let people = 31; people <= roomCapacity; people++) {
    const { cols, face } = crowdGrid(people, 64, 20), rows = Math.ceil(people / cols);
    assert.ok(cols * face <= 64 && rows * face * 1.1 <= 20.01, `${people}: ${cols} by ${rows} of ${face}`);
    assert.ok(face >= 1.8, `${people} people still have a face of ${face}`);
  }
  const tv = count => lobbyView({ mode: 'classic', phase: 'lobby', code: '123456', joinUrl: 'https://example.test/?join=123456', players: Array.from({ length: count }, (_, i) => ({ id: 'p' + i, name: 'Player ' + i, connected: true, avatar: mascotUrl('fox') })), connected: count, notReadyCount: count, playerCount: count, count: 5, seconds: 30, playStyle: 'individual' },
    { host: true, escape: String, icons: () => '', modeName: () => 'Classic Quiz' });
  assert.match(tv(30), /data-players="many"/);
  assert.doesNotMatch(tv(30), /Just joined/);
  assert.match(tv(31), /data-players="crowd"/);
  assert.match(tv(120), /Just joined <strong>Player 119, Player 118, Player 117<\/strong>/);
});

test('people waiting for the next game and benched computers keep theirs', () => {
  const current = { ...room(), waiting: new Map([['w', { id: 'w', avatar: mascotUrl('fox') }]]), computerBench: new Map([['c', { id: 'c', avatar: mascotUrl('frog') }]]) };
  assert.equal(seat(current, 'fox'), 'cat');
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
  assert.equal(html.match(/<input type="radio" name="mascot"/g).length, 60);
  assert.match(html, /<button class="mascot-all" type="button" data-mascot-wall aria-label="See all 60 mascots">/);
  // The page of large faces: one group at a time, the chosen one marked and taken ones not offered.
  const wall = mascotWallView('tasty', 'toast', ['pizza']);
  assert.equal(wall.match(/value="group:/g).length, 5);
  assert.equal(wall.match(/value="pick:/g).length, 12);
  assert.match(wall, /value="pick:toast" aria-label="Crumbs the Toast" aria-pressed="true">/);
  assert.match(wall, /value="pick:pizza" aria-label="Pepper the Pizza, taken" aria-pressed="false" disabled>/);
  assert.equal(html.match(/ checked/g).length, 1);
  assert.match(html, /value="toast" aria-label="Crumbs the Toast" checked/);
  assert.match(avatarView({ name: 'Ada', avatar: mascotUrl('fox') }, String), /data-room-avatar="\/mascots\/fox\.svg"/);
});

test('no photo can be taken, sent or served any more', () => {
  for (const file of ['public/app.js', 'public/phone-home.js', 'public/mascots.js']) assert.doesNotMatch(read(file), /type="file"[^>]*image|capture="user"|toDataURL|selfie/i, file);
  assert.doesNotMatch(read('server.js'), /\/avatar\/|room\.avatars/);
  assert.match(read('public/privacy.html'), /does not take, ask for or store photos of players/);
});
