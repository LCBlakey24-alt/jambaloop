// Selfies on the TV: a 96 px picture was blown up three times or more on a TV and looked stretched and
// blocky (owner report, 28 November 2026). Phones now send a sharp 320 px square, and the server accepts it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AVATAR_QUALITY, AVATAR_SIZE, centreSquare, downscaleSteps } from '../public/selfie.js';
import { AVATAR_MAX_LENGTH, readAvatar } from '../room-http.js';

test('a selfie is the centred square of the photo, never squashed', () => {
  assert.deepEqual(centreSquare(1080, 1440), { x: 0, y: 180, side: 1080 }, 'a portrait phone photo loses only top and bottom');
  assert.deepEqual(centreSquare(4032, 3024), { x: 504, y: 0, side: 3024 }, 'a landscape photo loses only the sides');
  assert.deepEqual(centreSquare(500, 500), { x: 0, y: 0, side: 500 });
});

test('it is made 320 px by halving in steps, without a huge canvas or blowing a small photo up', () => {
  assert.equal(AVATAR_SIZE, 320);
  assert.ok(AVATAR_QUALITY >= .8);
  for (const side of [3024, 1080, 700, 640, 321]) {
    const steps = downscaleSteps(side);
    assert.equal(steps.at(-1), 320, `${side}: ends at 320`);
    assert.ok(steps[0] <= 1280, `${side}: the first canvas is at most four times the avatar`);
    for (let i = 1; i < steps.length; i++) assert.ok(steps[i - 1] / steps[i] <= 2.0001, `${side}: never more than halved in one step (${steps})`);
  }
  assert.deepEqual(downscaleSteps(200), [200], 'a small photo keeps its own size');
});

test('the server takes a 320 px selfie but still refuses anything that is not a JPEG or is too big', () => {
  const jpeg = bytes => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(bytes - 5, 7), Buffer.from([0xff, 0xd9])]).toString('base64');
  assert.ok(readAvatar(jpeg(30_000)), 'a typical 320 px selfie (about 30 KB) is accepted');
  assert.ok(AVATAR_MAX_LENGTH >= 60_000 && AVATAR_MAX_LENGTH <= 100_000);
  assert.equal(readAvatar(jpeg(Math.ceil(AVATAR_MAX_LENGTH * 3 / 4))), undefined, 'an oversized picture is refused');
  assert.equal(readAvatar('data:image/png;base64,' + Buffer.alloc(100, 1).toString('base64')), undefined, 'not a JPEG');
  assert.equal(readAvatar('data:image/jpeg;base64,' + Buffer.alloc(100, 1).toString('base64')), undefined, 'JPEG label without JPEG markers');
});

test('taking a selfie or choosing a photo sends the sharp real photo, and the TV fills its tile without squashing it', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const canvas = squareSelfie\(bitmap\);/);
  assert.doesNotMatch(app, /canvas\.width = canvas\.height = 96/, 'no 96 px selfie any more');
  assert.equal((app.match(/joinAvatar = avatarDataUrl\(canvas\);/g) ?? []).length, 1, 'the sharp photo is what is sent');
  // Taking a selfie and choosing a photo share one path, and a camera photo is turned upright first.
  assert.equal((app.match(/<input data-selfie type="file" accept="image\/\*"/g) ?? []).length, 2);
  assert.match(app, /createImageBitmap\(input\.files\[0\], \{ imageOrientation: 'from-image' \}\)/);
  // Only the real photo: there is no cartoon version any more (owner direction, 28 November 2026).
  assert.doesNotMatch(app, /cartoon/i);
  assert.match(readFileSync(new URL('../public/presentation.css', import.meta.url), 'utf8'), /\.player-avatar \{[^}]*object-fit: cover/);
});
