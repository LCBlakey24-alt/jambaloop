import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {checkImages, checkNativeNotes, imageSize, listingFields, readPack} from '../scripts/check-appstore-listing.mjs';

const source = readPack();
const copy = listingFields(source);

test('Fire TV listing and reviewer guide describe the current game and phone experience', () => {
  assert.deepEqual(listingFields(source.replaceAll('\n', '\r\n')), copy);
  assert.match(copy.testingInstructions, /independent browser profiles/i);
  assert.match(copy.testingInstructions, /Motion Lab.+phone/i);
  assert.match(copy.testingInstructions, /microphone.+optional/i);
  assert.match(copy.testingInstructions, /nothing 18\+ can be reached/i);
  for (const name of ['Classic Quiz', 'Spin the Wheel', 'So Close', 'Knockout', 'Hot Potato']) assert.ok(copy.long.includes(name), name);
});

test('the preflight catches TV truncation, non-plain text and stale catalogue claims', () => {
  const change = (from, to) => () => listingFields(source.replace(from, to));
  assert.throws(change(copy.short, 'a'.repeat(201)), /200 characters/);
  assert.throws(change(copy.long, 'b'.repeat(4001)), /4000 characters/);
  assert.throws(change(copy.long, '<b>' + copy.long + '</b>'), /plain text/);
  assert.throws(change(copy.features[0], copy.features[1]), /distinct feature/);
  assert.throws(change(copy.keywords, 'games, ,trivia'), /keywords/);
  assert.throws(change(copy.short, copy.short.replace(/\d+ games/, '99 games')), /TV game count/);
  assert.throws(change(copy.long, copy.long + ' Bring 300 friends.'), /Unverified room capacity/);
  assert.throws(change(copy.long, copy.long + ' Try After Hours (18+).'), /18\+/);
  assert.throws(change(copy.long, copy.long + ' Then play Punchline Party.'), /Punchline Party is Coming Soon/);
  assert.throws(change(copy.long, copy.long + ' Then watch Marble Race.'), /Marble Race is Coming Soon/);
  assert.throws(change(copy.long, copy.long.replace(/\d+ individually/, '50 individually')), /Tumble Tray/);
});

test('release notes track APK version and network-only permission disclosures', () => {
  checkNativeNotes(source);
  assert.throws(() => checkNativeNotes(source.replace(/version \d+\.\d+ \(code \d+\)/g, 'version unavailable')), /native release notes/);
});

test('store art matches the inventory, sizes, colour formats and screenshot count', () => {
  assert.ok(checkImages(source) >= 3);
  assert.throws(() => checkImages(source.replace('screenshot-1-home-shelf.jpg', 'missing.jpg')), /inventory/);
  const name = 'fire-tv-app-icon-1280x720.png';
  const icon = readFileSync(new URL('../docs/appstore/images/' + name, import.meta.url));
  icon[25] = 6; // RGBA
  assert.throws(() => imageSize(name, icon), /24-bit RGB/);
  icon[25] = 2;
  icon.write('tRNS', 37);
  assert.throws(() => imageSize(name, icon), /transparency/);
  const broken = Buffer.from('ffd8ffe00000ffd9', 'hex'); // Zero-length JPEG segment
  assert.throws(() => imageSize('broken.jpg', broken), /image header/);
});
