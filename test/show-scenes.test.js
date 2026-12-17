import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { identityVariables } from '../public/game-identities.js';
import { sceneModes, sceneSvg } from '../public/show-scenes.js';
import { launcherTile, launcherPreview } from '../public/home-launcher.js';
import { awaitingRecording, recordedShowIds, titleStingFor } from '../public/game-media.js';

const ids = modes.map(([id]) => id);

test('every game has its own scene, and the committed SVG matches the drawing code', () => {
  assert.deepEqual([...sceneModes].sort(), [...ids].sort());
  const scenes = ids.map(sceneSvg);
  assert.equal(new Set(scenes).size, ids.length, 'every scene is different');
  for (const [index, id] of ids.entries()) {
    const file = readFileSync(new URL(`../public/scenes/${id}.svg`, import.meta.url), 'utf8');
    assert.equal(file, scenes[index], `${id}.svg is stale: run node scripts/build-show-scenes.mjs`);
  }
});

test('scenes are plain vector artwork: no scripts, text, images, links or handlers', () => {
  for (const id of ids) {
    const svg = sceneSvg(id);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 400 400"/);
    assert.doesNotMatch(svg, /<(script|text|image|foreignObject|use|a)\b|href=|\son[a-z]+=/i, id);
    assert.doesNotMatch(svg, /NaN|undefined/, `${id} has a bad coordinate`);
  }
});

test('every show has a panel scene and two sizes of illustrated cover', () => {
  for (const mode of modes) {
    const [id] = mode;
    assert.ok(identityVariables(id).includes(`--id-scene:url('/scenes/${id}.svg')`), id);
    for (const suffix of ['', '-small']) {
      const path = `/covers/${id}${suffix}.webp`;
      const image = readFileSync(new URL('../public' + path, import.meta.url));
      assert.equal(image.toString('ascii', 8, 12), 'WEBP', path);
      assert.ok(identityVariables(id).includes(`url('${path}')`));
    }
    assert.ok(launcherTile(mode).includes(`data-show="${id}"`));
  }
  assert.ok(identityVariables('__proto__').includes("--id-scene:url('/scenes/classic.svg')"), 'unknown modes fall back safely');
  const css = readFileSync(new URL('../public/game-identities.css', import.meta.url), 'utf8');
  assert.match(css, /\.tile-art\[data-show\]::before \{[^}]*background:var\(--id-cover-small\)/, 'compact tiles paint their small illustration');
  assert.match(css, /\.game-panel:not\(\.game-panel \.game-panel\) \{[^}]*var\(--id-scene\)/, 'game panels paint the same scene');
  assert.match(css, /\.lobby-tile \{[^}]*var\(--id-cover-small\)/, 'the lobby card shows the tile');
});

test('the card-table shelf exports fit the TV and compact poster budgets', () => {
  for (const id of ['colourcircuit', 'relicriot']) {
    for (const [suffix, size, maxBytes] of [['', 800, 96 * 1024], ['-small', 360, 26 * 1024]]) {
      const filename = id + suffix + '.webp';
      const image = readFileSync(new URL('../public/covers/' + filename, import.meta.url));
      // These opaque shelf exports use WebP's lossy VP8 frame header.
      assert.equal(image.toString('ascii', 12, 16), 'VP8 ', filename);
      assert.equal(image.readUInt16LE(26) & 0x3fff, size, filename + ' width');
      assert.equal(image.readUInt16LE(28) & 0x3fff, size, filename + ' height');
      assert.ok(image.length <= maxBytes, filename + ' download budget');
    }
  }
});

test('tiles show only the game logo, with no tagline', () => {
  for (const mode of modes) {
    assert.doesNotMatch(launcherTile(mode), /tile-strap/);
    assert.doesNotMatch(launcherPreview(mode[0]), /tile-strap/);
  }
});

test('published title stings remain shipped, including the card games recorded on 1 December 2026', () => {
  for (const id of [...recordedShowIds, 'bank', 'relicriot', 'colourcircuit']) {
    assert.equal(titleStingFor(id), 'sting-' + id);
    assert.ok(readFileSync(new URL(`../public/audio/sfx/sting-${id}.mp3`, import.meta.url)).length > 5000, id);
  }
  assert.deepEqual(ids.filter(id => !titleStingFor(id)).sort(), [...awaitingRecording].sort(), 'only games awaiting a recording fall back to the synthesised cue');
});

test('the four illustrated arcade covers fit the shelf and phone budgets', () => {
  const art = new Set();
  for (const id of ['strike', 'offer', 'edge', 'slamdeck']) {
    for (const [suffix, size, kib] of [['', 410, 56], ['-small', 192, 13]]) {
      const name = id + suffix + '.webp';
      const image = readFileSync(new URL('../public/covers/' + name, import.meta.url));
      assert.equal(image.toString('ascii', 12, 16), 'VP8 ', name);
      assert.equal(image.readUInt16LE(26) & 0x3fff, size, name + ' width');
      assert.equal(image.readUInt16LE(28) & 0x3fff, size, name + ' height');
      assert.ok(image.length <= kib * 1024, name + ' download budget');
      art.add(image.toString('base64'));
    }
  }
  assert.equal(art.size, 8, 'no two posters share an export');
});
