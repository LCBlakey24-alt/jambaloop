// One simple tile for every game (owner, 23 December 2026): the game's own flat colour, one flat symbol, its name in
// its own typeface, and one small line. scripts/game-tiles-browser.mjs measures the same tiles in a real browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { homeLauncherModes, launcherCopy, launcherPreview, launcherSetupArtwork, launcherTile, launcherVariables, tileArt } from '../public/home-launcher.js';
import { identities, marbleIdentity } from '../public/game-identities.js';
import { carouselView } from '../public/game-carousel.js';
import { pickerPhone, pickerTv } from '../public/lobby-picker.js';
import { isComingSoon, isOpenGame, modes } from '../public/game-config.js';
import { coverIds, coverSvg } from '../scripts/build-tile-covers.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const all = { ...identities, marble: marbleIdentity };
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = colour => {
  const [r, g, b] = colour.map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// The CSS filter on a Coming Soon tile: saturate(s) brightness(b).
const quieter = ([r, g, b], s, bright) => [
  (.213 + .787 * s) * r + (.715 - .715 * s) * g + (.072 - .072 * s) * b,
  (.213 - .213 * s) * r + (.715 + .285 * s) * g + (.072 - .072 * s) * b,
  (.213 - .213 * s) * r + (.715 - .715 * s) * g + (.072 + .928 * s) * b,
].map(v => Math.min(1, Math.max(0, v)) * bright);

test('every game has one tile: its colour, its symbol, its name and one small line', () => {
  for (const mode of homeLauncherModes()) {
    const art = tileArt(mode[0]);
    const lines = launcherCopy(mode[0]).lines;
    assert.ok(art.includes(lines.map(line => `<span>${line}</span>`).join('')), mode[0] + ' name, one line per span');
    assert.match(art, /<span class="tile-players">\d+(?:\+|–\d+) players<\/span>/, mode[0]);
    assert.equal(art.match(/<span class="tile-/g).length, 3, mode[0] + ' has nothing else on it');
    assert.doesNotMatch(art, /<img|\p{Extended_Pictographic}|data-motif|tile-strap|tile-motion/u, mode[0]);
    assert.match(launcherVariables(mode[0]), new RegExp(`--id-tile:${all[mode[0]].tile};--id-lettering:[\\d.]+;--id-cover:url\\('/covers/${mode[0]}\\.svg'\\)`));
  }
});

test('the launcher, the shelf, the room picker, the preview and the setup page draw the same tile', () => {
  const state = { picker: { mode: 'wheel' }, code: '123456', playerCount: 2, players: [], captainName: 'Maya' };
  const views = [
    launcherTile(modes.find(([id]) => id === 'wheel')), launcherPreview('wheel'), launcherSetupArtwork('wheel'),
    carouselView(homeLauncherModes(), 1, false), pickerTv(state, { escape: String, canDrive: true }), pickerPhone(state, { escape: String, canDrive: true }),
  ];
  for (const view of views) assert.ok(view.includes(tileArt('wheel')));
});

test('a tile’s field is one of its game’s own colours, and its text reads on it, Coming Soon included', () => {
  const css = read('public/game-identities.css');
  const [, saturation, brightness] = css.match(/\.tile-art\[data-soon\] \{ filter:saturate\(([\d.]+)\) brightness\(([\d.]+)\); \}/);
  for (const [id, game] of Object.entries(all)) {
    assert.ok([...game.bg, game.surface, game.surface2].includes(game.tile), id + ' keeps its own colour');
    const [ink, field] = [rgb(game.ink), rgb(game.tile)];
    assert.ok(contrast(ink, field) >= 4.5, `${id} ${contrast(ink, field).toFixed(2)}`);
    if (!isOpenGame(id)) {
      const quiet = contrast(...[ink, field].map(colour => quieter(colour, +saturation, +brightness)));
      assert.ok(quiet >= 4.5, `${id} Coming Soon ${quiet.toFixed(2)}`);
    }
    // Room for the name on the smallest tile that shows one, and for the symbol above it.
    assert.ok(game.lettering >= 10 && game.lettering <= (launcherCopy(id).lines.length > 1 ? 14 : 18), id);
  }
});

test('the symbols are flat, hand-drawn, tiny, distinct and in step with the palettes', () => {
  assert.deepEqual([...coverIds].sort(), Object.keys(all).sort());
  assert.deepEqual(readdirSync(new URL('../public/covers/', import.meta.url)).sort(), coverIds.map(id => id + '.svg').sort(), 'no painted covers are left on the site');
  const shapes = new Set();
  for (const id of coverIds) {
    const svg = read(`public/covers/${id}.svg`);
    assert.equal(svg, coverSvg(id), id + ': run node scripts/build-tile-covers.mjs');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="400" height="400" viewBox="0 0 200 200">/);
    assert.doesNotMatch(svg, /<(script|text|image|foreignObject|use|a|filter|linearGradient|radialGradient|pattern)\b|href=|\son[a-z]+=|opacity|NaN|undefined/, id);
    assert.ok(svg.length <= 1500, `${id} is ${svg.length} bytes`);
    const used = new Set(svg.match(/#[0-9a-f]{6}/g));
    const game = all[id];
    used.delete(game.tile);
    assert.ok(used.size >= 1 && used.size <= 3 && [...used].every(colour => [game.accent, game.accent2, game.ink].includes(colour)), id + ' uses its own colours only');
    shapes.add(svg.replace(/#[0-9a-f]{6}/g, ''));
  }
  assert.equal(shapes.size, coverIds.length, 'no two games share a symbol');
});

test('one set of rules draws the tile, with no tilt, glare, frame or badge left behind', () => {
  const sheets = readdirSync(new URL('../public/', import.meta.url)).filter(name => name.endsWith('.css'));
  const css = Object.fromEntries(sheets.map(name => [name, read('public/' + name)]));
  for (const [name, text] of Object.entries(css)) {
    if (name !== 'game-identities.css') assert.doesNotMatch(text, /\.tile-(?:art|wordmark|release-status)\b/, name);
    assert.doesNotMatch(text, /\.tile-(?:info|kind|minimum|strap|motion)\b|--tilt-|--glare-|--id-cover-small|\.tile-art\[data-(?:show|motif)/, name);
  }
  assert.doesNotMatch(read('public/motion.js'), /tilt/i);
  assert.match(css['home-arcade.css'], /\.game-tile:focus-visible \{ outline:3px solid #fff; outline-offset:2px; \}/);
  assert.match(css['home-arcade.css'], /@media \(prefers-reduced-motion:reduce\) \{[\s\S]*?\.game-tile \{ transition:none; \}\s*\.game-tile:hover \{ transform:none; \}/);
});

test('a game that is Coming Soon keeps the same tile, marked and quieter, at the back', () => {
  // The server's marker on the public page is what locks a game (game-config.js); with it in place, look again.
  const before = globalThis.document;
  globalThis.document = { querySelector: selector => selector.includes('jambaloop-coming-soon') ? {} : null };
  try {
    const list = homeLauncherModes();
    const locked = list.map(([id]) => isComingSoon(id));
    const first = locked.indexOf(true);
    assert.ok(first > 0 && locked.slice(first).every(Boolean), 'open games first, locked games at the back');
    for (const mode of list) {
      const [id] = mode;
      const html = launcherTile(mode);
      assert.equal(html.includes(`<span class="tile-art" data-show="${id}" data-soon aria-hidden="true">`), isComingSoon(id), id);
      assert.equal(/<span class="tile-release-status"><svg[\s\S]*?<\/svg>Coming Soon<\/span>/.test(html), isComingSoon(id), id);
      assert.equal(html.includes('tile-players'), !isComingSoon(id), id);
      if (isComingSoon(id)) assert.match(html, /aria-label="[^"]*coming soon/i, id);
    }
  } finally {
    if (before === undefined) delete globalThis.document; else globalThis.document = before;
  }
});
