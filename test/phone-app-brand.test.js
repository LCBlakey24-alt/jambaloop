// The installed phone app shows the current brand everywhere (owner request, 12 December 2026): home-screen icon,
// install sheet, iPhone launch screen, browser tab and offline page. See docs/PHONE_APP_BRANDING_2026-12-12.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const NAVY = '#101226';
const file = path => new URL('../public' + path, import.meta.url);
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const manifest = JSON.parse(read('public/manifest.webmanifest'));
const html = read('public/index.html');

/** Width, height and (when asked) the decoded pixels of an 8-bit, non-interlaced PNG. */
function png(path, { pixels = false } = {}) {
  const data = readFileSync(file(path));
  assert.equal(data.toString('ascii', 1, 4), 'PNG', `${path} is a PNG`);
  const width = data.readUInt32BE(16), height = data.readUInt32BE(20);
  if (!pixels) return { width, height };
  const [depth, type, , , interlace] = data.subarray(24, 29);
  assert.equal(depth, 8);
  assert.equal(interlace, 0);
  const idat = [];
  let palette;
  for (let at = 8; at < data.length;) {
    const length = data.readUInt32BE(at), kind = data.toString('ascii', at + 4, at + 8), body = data.subarray(at + 8, at + 8 + length);
    if (kind === 'IDAT') idat.push(body);
    if (kind === 'PLTE') palette = body;
    at += 12 + length;
  }
  const channels = { 2: 3, 3: 1, 6: 4 }[type];
  assert.ok(channels, `${path}: colour type ${type} is RGB, RGBA or a palette`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels, rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= channels ? rows[y * stride + x - channels] : 0;
      const up = y ? rows[(y - 1) * stride + x] : 0;
      const corner = y && x >= channels ? rows[(y - 1) * stride + x - channels] : 0;
      const p = left + up - corner, pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - corner);
      const predictor = [0, left, up, (left + up) >> 1, pa <= pb && pa <= pc ? left : pb <= pc ? up : corner][filter];
      rows[y * stride + x] = (value + predictor) & 255;
    }
  }
  const rgb = (x, y) => {
    const at = (y * width + x) * channels;
    if (type === 3) return [...palette.subarray(rows[at] * 3, rows[at] * 3 + 3)];
    return [rows[at], rows[at + 1], rows[at + 2]];
  };
  return { width, height, rgb };
}

/** Width and height of a baseline or progressive JPEG. */
function jpeg(path) {
  const data = readFileSync(file(path));
  assert.equal(data.readUInt16BE(0), 0xffd8, `${path} is a JPEG`);
  for (let at = 2; at < data.length;) {
    const marker = data.readUInt16BE(at), length = data.readUInt16BE(at + 2);
    if (marker === 0xffc0 || marker === 0xffc2) return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
    at += 2 + length;
  }
  throw new Error(`${path}: no frame header`);
}

const hex = ([r, g, b]) => '#' + [r, g, b].map(value => value.toString(16).padStart(2, '0')).join('');

test('the manifest and page wear the navy brand colours', () => {
  assert.equal(manifest.theme_color, NAVY);
  assert.equal(manifest.background_color, NAVY, 'Android\'s launch screen is the brand navy behind the icon');
  assert.match(html, /<meta name="theme-color" content="#101226">/);
  // iOS offers only white, black or see-through status bars; black is the nearest to navy, and see-through would
  // put the clock over the page.
  assert.match(html, /<meta name="apple-mobile-web-app-status-bar-style" content="black">/);
  assert.equal(manifest.description, 'Party games for the TV, played on your phone.');
});

test('the maskable icon keeps the emblem inside the central 80% circle Android may crop to', () => {
  const icon = png('/app-icons/maskable-512.png', { pixels: true });
  assert.deepEqual([icon.width, icon.height], [512, 512]);
  const background = icon.rgb(2, 2);
  assert.equal(hex(background), NAVY, 'the maskable icon is the emblem on brand navy');
  let furthest = 0;
  for (let y = 0; y < icon.height; y += 2) for (let x = 0; x < icon.width; x += 2) {
    const colour = icon.rgb(x, y);
    if (colour.reduce((sum, value, i) => sum + Math.abs(value - background[i]), 0) > 30) furthest = Math.max(furthest, Math.hypot(x + 0.5 - 256, y + 0.5 - 256));
  }
  assert.ok(furthest > 100, 'the emblem is there');
  assert.ok(furthest <= 512 * 0.4, `the emblem reaches ${furthest.toFixed(0)}px from the centre; the safe circle is 205px`);
});

test('install shortcuts open the phone app at its join screen and guide, with the app icon', () => {
  assert.deepEqual(manifest.shortcuts.map(shortcut => [shortcut.name, shortcut.url]), [['Join a game', '/?join'], ['How to play', '/?guide=welcome']]);
  for (const shortcut of manifest.shortcuts) {
    assert.ok(shortcut.url.startsWith(manifest.scope), 'inside the app');
    assert.ok(shortcut.short_name.length <= 12, 'short enough for a long-press menu');
    for (const icon of shortcut.icons) {
      const [width, height] = icon.sizes.split('x').map(Number);
      assert.ok(width >= 96, 'Chrome needs shortcut icons of 96px or more');
      assert.deepEqual(Object.values(png(icon.src)), [width, height], `${icon.src} really is ${icon.sizes}`);
    }
  }
});

test('the richer Android install sheet has phone screenshots in the current look', () => {
  assert.equal(manifest.screenshots.length, 2);
  for (const shot of manifest.screenshots) {
    assert.equal(shot.form_factor, 'narrow', 'phone screenshots');
    assert.equal(shot.type, 'image/jpeg');
    assert.ok(shot.label);
    const { width, height } = jpeg(shot.src);
    assert.equal(shot.sizes, `${width}x${height}`, `${shot.src} really is ${shot.sizes}`);
    assert.ok(Math.min(width, height) >= 320 && Math.max(width, height) <= 3840, 'within Chrome\'s screenshot size limits');
    assert.ok(height / width <= 2.3, 'no taller than Chrome accepts');
    assert.ok(statSync(file(shot.src)).size < 200_000, `${shot.src} stays small`);
  }
});

test('every iPhone launch screen the page links exists at the exact size its screen needs, in brand navy', () => {
  const links = [...html.matchAll(/<link rel="apple-touch-startup-image" media="([^"]+)" href="([^"]+)">/g)];
  const screens = links.map(([, media, href]) => {
    const match = media.match(/^screen and \(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: portrait\)$/);
    assert.ok(match, `a standard portrait media query: ${media}`);
    const [width, height, ratio] = match.slice(1).map(Number);
    return { width, height, ratio, href };
  });
  const covered = screens.map(({ width, height, ratio }) => `${width}x${height}@${ratio}`);
  for (const phone of ['375x667@2', '390x844@3', '393x852@3', '428x926@3', '430x932@3', '402x874@3', '440x956@3']) {
    assert.ok(covered.includes(phone), `a launch screen for ${phone}`);
  }
  assert.equal(new Set(covered).size, covered.length, 'one image per screen');
  for (const { width, height, ratio, href } of screens) {
    assert.equal(href, `/app-icons/launch/iphone-${width * ratio}x${height * ratio}.png`, 'named by its size');
    assert.ok(statSync(file(href)).size < 150_000, `${href} stays small`);
  }
  // Decoding them all is slow, so check the smallest and largest in full.
  for (const href of ['/app-icons/launch/iphone-750x1334.png', '/app-icons/launch/iphone-1320x2868.png']) {
    const image = png(href, { pixels: true });
    for (const [x, y] of [[0, 0], [image.width - 1, image.height - 1], [image.width >> 1, 8]]) assert.equal(hex(image.rgb(x, y)), NAVY, `${href} is navy around the logo`);
    const column = Array.from({ length: Math.round(image.height * 0.3) }, (_, i) => image.rgb(image.width >> 1, Math.round(image.height * 0.3) + i));
    assert.ok(column.some(([r, g, b]) => r + g + b > 450), `${href} has the bright emblem in the middle`);
    const words = Array.from({ length: image.width >> 1 }, (_, i) => image.rgb((image.width >> 2) + i, Math.round(image.height * 0.56)));
    assert.ok(words.filter(([r, g, b]) => r > 230 && g > 230 && b > 220).length > image.width * 0.05, `${href} has the white wordmark beneath`);
  }
  for (const { width, height, ratio, href } of screens) {
    assert.deepEqual(Object.values(png(href)), [width * ratio, height * ratio], `${href} matches its screen pixel for pixel`);
  }
});

test('browser tabs get the emblem at small sizes, and /favicon.ico exists', () => {
  assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="16x16 32x32 48x48">/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="32x32" href="\/app-icons\/favicon-32\.png">/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="384x384" href="\/branding\/jambaloop-icon\.png">/, 'the large emblem stays linked');
  assert.deepEqual(Object.values(png('/app-icons/favicon-32.png')), [32, 32]);
  const ico = readFileSync(file('/favicon.ico'));
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2)], [0, 1], 'an icon file');
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + i * 16] || 256).sort((a, b) => a - b);
  assert.deepEqual(sizes, [16, 32, 48]);
});

test('the offline page shows the current wordmark and emblem on navy, stored by the service worker', () => {
  const offline = read('public/offline.html');
  assert.match(offline, /<img class="logo" src="\/branding\/jambaloop-logo-white\.webp" alt="Jambaloop" width="900" height="161">/);
  assert.match(offline, /background: #101226/);
  assert.match(offline, /<meta name="theme-color" content="#101226">/);
  assert.doesNotMatch(offline, /icon-192/, 'the pre-rebrand icon is not used');
  assert.match(read('public/sw.js'), /const KEEP = \[OFFLINE, LOGO\];/);
});

test('the new phone-app art is recorded in the brand asset register', () => {
  const register = read('docs/BRANDING_ASSETS.md');
  for (const entry of ['scripts/build-phone-app-art.py', 'public/app-icons/launch/', 'public/favicon.ico', 'public/app-icons/favicon-32.png', 'public/app-icons/screenshots/', 'scripts/capture-app-screenshots.mjs']) {
    assert.ok(register.includes(entry), `docs/BRANDING_ASSETS.md records ${entry}`);
  }
});
