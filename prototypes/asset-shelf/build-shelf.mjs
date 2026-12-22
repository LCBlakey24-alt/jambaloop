// Builds the 3D asset shelf: reads sources.json, takes each model from a local folder of raw downloads, makes it
// Fire Stick friendly and writes models/<game>/<id>.glb plus catalogue.json.
//
//   node prototypes/asset-shelf/build-shelf.mjs --raw=<folder of raw downloads> --tools=<folder with node_modules>
//
// The raw downloads are never committed. The tools folder is a throwaway `npm i @gltf-transform/core@4
// @gltf-transform/functions@4 @gltf-transform/extensions@4 obj2gltf sharp meshoptimizer` outside the repository:
// these are build-time tools only and are not game dependencies.
import {readFile, writeFile, mkdir, rm, stat} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const arg = name => (process.argv.find(a => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
const raw = resolve(arg('raw') || '.');
const tools = resolve(arg('tools') || '.');
const req = createRequire(join(tools, 'package.json'));
const load = name => import(pathToFileURL(req.resolve(name)).href);

const {NodeIO} = await load('@gltf-transform/core');
const {ALL_EXTENSIONS} = await load('@gltf-transform/extensions');
const fn = await load('@gltf-transform/functions');
const {MeshoptSimplifier} = await load('meshoptimizer');
const sharp = (await load('sharp')).default;
const obj2gltf = (await load('obj2gltf')).default;

// Budgets from the owner's brief: props about 3,000 triangles and 150 kB, hero models about 6,000 and 400 kB.
export const LIMITS = {prop: {triangles: 3000, bytes: 150 * 1024, texture: 512}, hero: {triangles: 6000, bytes: 400 * 1024, texture: 1024}};

const sources = JSON.parse(await readFile(join(here, 'sources.json'), 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

function triangles(doc) {
  let total = 0;
  const count = mesh => mesh.listPrimitives().reduce((n, p) => {
    const idx = p.getIndices();
    const verts = idx ? idx.getCount() : p.getAttribute('POSITION').getCount();
    return n + (p.getMode() === 4 ? verts / 3 : 0);
  }, 0);
  for (const node of doc.getRoot().listNodes()) if (node.getMesh()) total += count(node.getMesh());
  return Math.round(total);
}

async function readSource(model) {
  const pack = sources.packs[model.pack];
  const file = join(raw, pack.raw, model.file);
  if (model.file.endsWith('.obj')) {
    const glb = await obj2gltf(file, {binary: true});
    return io.readBinary(new Uint8Array(glb));
  }
  return io.read(file);
}

const catalogue = [];
await rm(join(here, 'models'), {recursive: true, force: true});
for (const model of sources.models) {
  const pack = sources.packs[model.pack];
  const tier = model.hero ? 'hero' : 'prop';
  const limit = LIMITS[tier];
  const doc = await readSource(model);
  const root = doc.getRoot();

  if (model.stripSkin) {
    // Spectators only need one standing pose: drop the rig and animation so they render as plain static meshes.
    for (const a of root.listAnimations()) a.dispose();
    for (const node of root.listNodes()) node.setSkin(null);
    for (const s of root.listSkins()) s.dispose();
    for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
      for (const sem of ['JOINTS_0', 'WEIGHTS_0']) if (p.getAttribute(sem)) p.setAttribute(sem, null);
    }
  }
  if (model.texture) {
    // Marble Race uses the kit's Variation B colour map (yellow and purple), so the shelf pieces match it.
    const image = await readFile(join(raw, model.texture));
    for (const t of root.listTextures()) t.setImage(new Uint8Array(image)).setMimeType('image/png').setURI('');
  }
  if (model.colour) for (const m of root.listMaterials()) m.setBaseColorFactor([...model.colour, 1]).setRoughnessFactor(0.85).setMetallicFactor(0);
  for (const t of root.listTextures()) t.setURI('');

  await doc.transform(fn.dedup(), fn.prune(), fn.weld());
  if (model.pack === 'meshy') await doc.transform(fn.center({pivot: 'below'}));
  if (triangles(doc) > limit.triangles) {
    const ratio = Math.max(0.05, (limit.triangles * 0.95) / triangles(doc));
    await doc.transform(fn.simplify({simplifier: MeshoptSimplifier, ratio, error: 0.01}));
  }
  const maxTex = model.pack === 'meshy' ? 512 : limit.texture; // Meshy's 2K maps hold up well at 512 on a TV.
  await doc.transform(fn.textureCompress({encoder: sharp, resize: [maxTex, maxTex], targetFormat: model.pack === 'meshy' ? 'jpeg' : undefined, quality: 82}));
  if (model.pack === 'meshy') await doc.transform(fn.quantize());
  await doc.transform(fn.prune());

  const out = join(here, 'models', model.game, `${model.id}.glb`);
  await mkdir(dirname(out), {recursive: true});
  await io.write(out, doc);

  const bytes = (await stat(out)).size;
  const sizes = root.listTextures().map(t => t.getSize() || [0, 0]);
  const bounds = fn.getBounds(root.listScenes()[0]);
  catalogue.push({
    id: model.id,
    name: model.id.replace(/-/g, ' '),
    game: model.game,
    file: `models/${model.game}/${model.id}.glb`,
    tier,
    source: {pack: pack.title, author: pack.author, url: pack.url, original: model.file},
    licence: pack.licence,
    status: model.status || (model.pack === 'meshy' ? 'review' : 'ready'),
    triangles: triangles(doc),
    materials: root.listMaterials().length,
    textureSize: sizes.length ? Math.max(...sizes.flat()) : 0,
    textures: sizes.length,
    fileSize: bytes,
    size: bounds.max.map((v, i) => Math.round((v - bounds.min[i]) * 1000) / 1000),
    animations: root.listAnimations().length,
    suggestedUse: model.use
  });
  console.log(`${model.game}/${model.id}: ${catalogue.at(-1).triangles} tris, ${catalogue.at(-1).materials} mat, tex ${catalogue.at(-1).textureSize}, ${(bytes / 1024).toFixed(1)} kB`);
}
await writeFile(join(here, 'catalogue.json'), JSON.stringify({generated: '2026-12-22', limits: LIMITS, models: catalogue}, null, 1) + '\n');
console.log(`${catalogue.length} models, ${(catalogue.reduce((n, m) => n + m.fileSize, 0) / 1048576).toFixed(2)} MB`);
