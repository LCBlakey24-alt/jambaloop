// 3D asset shelf (prototypes/asset-shelf, 22 December 2026): every staged model has a catalogue entry whose figures
// match the file, a licence recorded in docs/BRANDING_ASSETS.md and a licence text on the shelf, and stays inside the
// Fire Stick budgets (props about 3,000 triangles and 150 kB, hero models 6,000 and 400 kB, textures 512 px or
// 1,024 for a hero). The whole shelf stays under 12 MB.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';

const shelf = new URL('../prototypes/asset-shelf/', import.meta.url);
const catalogue = JSON.parse(readFileSync(new URL('catalogue.json', shelf), 'utf8'));
const sources = JSON.parse(readFileSync(new URL('sources.json', shelf), 'utf8'));
const branding = readFileSync(new URL('../docs/BRANDING_ASSETS.md', import.meta.url), 'utf8');
const LIMITS = {prop: {triangles: 3000, bytes: 150 * 1024, texture: 512}, hero: {triangles: 6000, bytes: 400 * 1024, texture: 1024}};

const files = readdirSync(new URL('models/', shelf)).flatMap(game =>
  readdirSync(new URL(`models/${game}/`, shelf)).map(name => `models/${game}/${name}`));

/** Reads a GLB's JSON and binary chunks; no three.js or glTF library needed. */
function readGlb(path) {
  const buf = readFileSync(new URL(path, shelf));
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${path} is not a binary glTF`);
  assert.equal(buf.readUInt32LE(4), 2, `${path} is not glTF 2.0`);
  const jsonLength = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
  const binStart = 20 + jsonLength + 8;
  return {json, bin: buf.subarray(binStart), bytes: buf.length};
}

function imageSize(data) {
  if (data[0] === 0x89 && data.toString('ascii', 1, 4) === 'PNG') return [data.readUInt32BE(16), data.readUInt32BE(20)];
  if (data[0] === 0xff && data[1] === 0xd8) {
    for (let i = 2; i < data.length;) {
      const marker = data[i + 1];
      const length = data.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return [data.readUInt16BE(i + 7), data.readUInt16BE(i + 5)];
      i += 2 + length;
    }
  }
  throw new Error('unknown image format');
}

function figures({json, bin}) {
  let triangles = 0;
  for (const node of json.nodes || []) {
    if (node.mesh === undefined) continue;
    for (const p of json.meshes[node.mesh].primitives) {
      if ((p.mode ?? 4) !== 4) continue;
      triangles += json.accessors[p.indices ?? p.attributes.POSITION].count / 3;
    }
  }
  const sizes = (json.images || []).map(image => {
    assert.equal(image.uri, undefined, 'textures must be embedded, not external files');
    const view = json.bufferViews[image.bufferView];
    return imageSize(bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength));
  });
  return {triangles: Math.round(triangles), materials: (json.materials || []).length, textureSize: sizes.length ? Math.max(...sizes.flat()) : 0};
}

test('every shelf model has exactly one catalogue entry and every entry has its file', () => {
  const listed = catalogue.models.map(m => m.file);
  assert.deepEqual([...listed].sort(), [...files].sort());
  assert.equal(new Set(listed).size, listed.length, 'duplicate catalogue entries');
  for (const m of catalogue.models) {
    for (const key of ['id', 'name', 'game', 'file', 'tier', 'licence', 'triangles', 'materials', 'textureSize', 'fileSize', 'suggestedUse']) {
      assert.ok(m[key] !== undefined && m[key] !== '', `${m.file} lacks ${key}`);
    }
    assert.ok(m.source?.pack && m.source?.author && /^https:\/\//.test(m.source.url), `${m.file} lacks a source`);
    assert.match(m.status, /^(ready|review|hold)$/);
  }
});

test('catalogue figures match the files and stay within the Fire Stick budgets', () => {
  for (const m of catalogue.models) {
    const glb = readGlb(m.file);
    const actual = figures(glb);
    const limit = LIMITS[m.tier];
    assert.ok(limit, `${m.file} has an unknown tier`);
    assert.equal(glb.bytes, statSync(new URL(m.file, shelf)).size);
    assert.equal(m.fileSize, glb.bytes, `${m.file} file size`);
    assert.equal(m.triangles, actual.triangles, `${m.file} triangle count`);
    assert.equal(m.materials, actual.materials, `${m.file} material count`);
    assert.equal(m.textureSize, actual.textureSize, `${m.file} texture size`);
    assert.ok(actual.triangles <= limit.triangles, `${m.file}: ${actual.triangles} triangles`);
    assert.ok(glb.bytes <= limit.bytes, `${m.file}: ${glb.bytes} bytes`);
    assert.ok(actual.textureSize <= limit.texture, `${m.file}: ${actual.textureSize} px texture`);
    assert.ok(actual.materials <= 6, `${m.file}: ${actual.materials} materials`);
    // Only extensions three.js's GLTFLoader reads without a decoder: no Draco, meshopt or KTX2.
    for (const ext of glb.json.extensionsRequired || []) assert.ok(['KHR_mesh_quantization', 'KHR_texture_transform'].includes(ext), `${m.file} requires ${ext}`);
  }
  const total = catalogue.models.reduce((n, m) => n + m.fileSize, 0);
  assert.ok(total <= 12 * 1024 * 1024, `shelf is ${total} bytes`);
});

test('every model has its licence recorded in the branding guide and a licence text on the shelf', () => {
  const section = branding.slice(branding.indexOf('## 3D asset shelf'));
  assert.ok(section.length > 100, 'docs/BRANDING_ASSETS.md has no 3D asset shelf section');
  const rows = section.split('\n').filter(line => line.startsWith('| '));
  for (const m of catalogue.models) {
    const entry = sources.models.find(s => s.id === m.id && s.game === m.game);
    assert.ok(entry, `${m.file} is not in sources.json`);
    const pack = sources.packs[entry.pack];
    assert.equal(m.licence, pack.licence);
    assert.match(pack.licence, /^(CC0-1\.0|Meshy-paid-private)$/, `${m.file}: licence ${pack.licence} is not one the owner accepted`);
    const row = rows.find(line => line.startsWith(`| ${pack.title} |`));
    assert.ok(row, `${pack.title} has no row in the branding guide`);
    assert.ok(row.includes(`\`${m.game}/${m.id}.glb\``), `${m.file} is not listed in the ${pack.title} row`);
    assert.ok(row.includes(pack.retrieved) && row.includes(pack.url), `${pack.title} row lacks its date or source`);
    const text = row.match(/text at `prototypes\/asset-shelf\/(licences\/[^`]+)`/);
    assert.ok(text && existsSync(new URL(text[1], shelf)), `${pack.title} licence text is missing`);
    if (pack.licence === 'CC0-1.0') assert.match(readFileSync(new URL(text[1], shelf), 'utf8'), /CC0|publicdomain\/zero\/1\.0/);
  }
});

test('the shelf is staged only: no live game page loads it', () => {
  for (const name of readdirSync(new URL('../public/', import.meta.url)).filter(n => /\.(js|html)$/.test(n))) {
    assert.doesNotMatch(readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'), /asset-shelf/, `public/${name} loads the shelf`);
  }
});
