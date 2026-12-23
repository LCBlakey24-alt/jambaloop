// The TV's front page, the wall of games and the captain's wall on the phone (owner, 23 December 2026).
// The browser half is scripts/tv-home-remote-browser.mjs and scripts/lobby-picker-browser.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { homeLauncherModes, tvHomeView } from '../public/home-launcher.js';
import { gatherTv, pickerPhone, pickerTv } from '../public/lobby-picker.js';

const modes = homeLauncherModes(); // every game, and Marble Race
const icons = name => `<svg data-icon="${name}"></svg>`;
const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const count = (html, pattern) => (html.match(pattern) ?? []).length;
const people = ['Maya', 'Theo', 'Priya'].map((name, at) => ({ id: 'p' + at, name, connected: true }));
const room = { code: '482913', joinUrl: 'https://play.example/?join=482913', qr: 'data:image/png;base64,AA', picker: { mode: 'wheel' },
  players: people, playerCount: 3, connected: 3, captainId: 'p0', captainName: 'Maya', player: people[1], afterHoursNight: false };

test('the TV front page has one large button; everything else is a small link under it', () => {
  const page = tvHomeView({}, { icons });
  assert.equal(count(page, /button primary/g), 1);
  assert.match(page, /class="button primary tv-home-go" data-action="party">Start a party</);
  assert.ok(page.indexOf('tv-home-go') < page.indexOf('tv-home-bar'), 'the big button is where the remote starts');
  assert.match(page, /\d+ games ready to play/);
  assert.doesNotMatch(page, /Resume a room/, 'nothing to resume, nothing offered');
  assert.match(tvHomeView({ resume: true }, { icons }), /data-action="recent-rooms"/);
});

test('the TV wall shows every playable game once, with the one being looked at marked and explained', () => {
  const wall = pickerTv(room, { escape, canDrive: true });
  assert.equal(count(wall, /class="picker-tile"/g), modes.length);
  assert.deepEqual([...wall.matchAll(/class="picker-tile"[^>]*data-mode="([^"]+)"/g)].map(([, id]) => id).sort(), modes.map(([id]) => id).sort());
  assert.equal(count(wall, /aria-current="true"/g), 1);
  assert.match(wall, /data-mode="wheel"[^>]*\n\s*aria-current="true"/);
  assert.match(wall, /class="picker-name">Spin the Wheel</);
  assert.ok(wall.includes('482913') && wall.includes('alt="QR code to join room 482913"'), 'a late guest can still join');
  assert.match(wall, /Maya can choose on their phone/);
});

test('the captain has the same wall on the phone; everybody else watches the game being looked at', () => {
  const captain = pickerPhone(room, { escape, canDrive: true }), guest = pickerPhone(room, { escape, canDrive: false });
  assert.equal(count(captain, /<button type="button" class="picker-tile"/g), modes.length);
  assert.equal(count(captain, /class="picker-tile"[^>]*disabled/g), 0);
  assert.equal(count(captain, /data-action="picker-play"/g), 1, 'one button chooses');
  assert.equal(count(guest, /<button/g), 0, 'a guest has nothing to press');
  assert.equal(count(guest, /class="picker-tile"/g), 1);
  assert.match(guest, /Maya is choosing the game/);
});

test('names are escaped wherever the picker shows them', () => {
  const rude = { ...room, captainName: '<b>x', players: [{ id: 'p0', name: '<b>x', connected: true }], player: { id: 'p0', name: '<b>x' } };
  for (const html of [pickerTv(rude, { escape, canDrive: true }), pickerPhone(rude, { escape, canDrive: false }), gatherTv(rude, { escape })])
    assert.doesNotMatch(html, /<b>x/);
});

test('an empty room is welcomed by Loop, and the party cannot start until somebody is in', () => {
  const empty = gatherTv({ ...room, players: [], playerCount: 0, captainName: undefined }, { escape });
  assert.match(empty, /Hi, I’m Loop!/);
  assert.match(empty, /data-action="party-start" disabled/);
  const full = gatherTv(room, { escape });
  assert.doesNotMatch(full, /I’m Loop/);
  assert.doesNotMatch(full, /data-action="party-start" disabled/);
});
