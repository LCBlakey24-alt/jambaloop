// Captures the Main Event look test (version 2) at key moments, 1280×720, for review. Version 1 files stay as they
// are; every version 2 file starts with "v2-".
// Run from the repository root:  node prototypes/turnbuckle-main-event/capture.mjs [--fps] [--only=<name>]
// Needs Playwright with Chromium (not a project dependency: link a global install into node_modules, or set
// PLAYWRIGHT_CHROMIUM to a Chromium binary). Serves the repository root itself on a port from 34400 to 34489.
import http from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const out = join(here, 'screenshots');
const fps = process.argv.includes('--fps');
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.json':'application/json'};

const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = resolve(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, {'content-type':types[extname(file)] || 'application/octet-stream'}).end(body); }
  catch { res.writeHead(404).end('not found'); }
});
const port = await new Promise((ok, fail) => {
  let p = 34400 + Math.floor(Math.random() * 80);
  server.on('error', error => (error.code === 'EADDRINUSE' && p < 34489 ? server.listen(++p, '127.0.0.1') : fail(error)));
  server.listen(p, '127.0.0.1', () => ok(p));
});

const {chromium} = await import('playwright');
const browser = await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM || undefined,
  args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
await mkdir(out, {recursive:true});
const page = await browser.newPage({viewport:{width:1280, height:720}});
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

let marks = {};
async function open(query, file = 'index.html') {
  await page.goto(`http://127.0.0.1:${port}/prototypes/turnbuckle-main-event/${file}?clean&${query}`);
  const mode = await page.evaluate(() => window.__tt.ready);
  await page.waitForTimeout(300);
  marks = {};
  for (const [t, name] of await page.evaluate(() => window.__tt.S.marks.map(m => [m.t, m.name]))) (marks[name] ||= []).push(t);
  const info = await page.evaluate(() => window.__tt.info());
  console.log(query, '→', mode, info ? JSON.stringify(info) : '', 'duration', await page.evaluate(() => window.__tt.S.duration.toFixed(2)));
  return mode;
}
const mark = (name, n = 0) => { if (!marks[name]) throw new Error(`no mark ${name}`); return marks[name][n]; };
async function frame(T) {
  await page.evaluate(t => window.__tt.seek(t), T);
  await page.waitForTimeout(110);
  return page.screenshot({type:'jpeg', quality:88});
}
async function shot(T, name) {
  const img = await frame(T);
  const {writeFile} = await import('node:fs/promises');
  await writeFile(join(out, `${name}.jpg`), img);
}
// A contact sheet: frames laid out in a grid, each with a small time label.
async function sheet(times, name, cols = 4, w = 480, h = 270, labels = null) {
  const shots = [];
  for (const T of times) shots.push((await frame(T)).toString('base64'));
  const rows = Math.ceil(shots.length / cols);
  const p = await browser.newPage({viewport:{width:cols * w, height:rows * h}});
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);background:#000;font:700 14px system-ui">${shots.map((b, i) =>
    `<div style="position:relative;width:${w}px;height:${h}px"><img width="${w}" height="${h}" src="data:image/jpeg;base64,${b}"><span style="position:absolute;left:6px;top:4px;color:#ffd23f;text-shadow:0 1px 2px #000">${labels ? labels[i] : times[i].toFixed(2) + ' s'}</span></div>`).join('')}</body>`);
  await p.waitForTimeout(200);
  await p.screenshot({path:join(out, `${name}.jpg`), type:'jpeg', quality:85});
  await p.close();
}
const want = name => !only || name.includes(only);

const ANIMS = ['punch', 'chop', 'clothesline', 'dropkick', 'rebound', 'bodyslam', 'suplex', 'backbreaker', 'elbow', 'splash', 'crossbody', 'missile', 'moonsault', 'fin-rocket', 'fin-lift'];
const TOP = ['elbow', 'splash', 'crossbody', 'missile', 'moonsault', 'fin-rocket'];

if (want('gallery') || want('move') || want('sheet')) {
  await open('scene=gallery&motion=full&render=3d');
  for (const a of ANIMS) await shot(mark(a) + .1, `v2-move-${a}`);
  await sheet(ANIMS.map(a => mark(a) + .1), 'v2-gallery', 5, 384, 216, ANIMS);
  // Top-rope moves: walk, climb, turn and pose, dive, impact.
  for (const a of TOP) {
    const s = mark(`start:${a}`), c = mark(`climb:${a}`), p = mark(`pose:${a}`), i = mark(a);
    await sheet([s + .5, c, c + .45, p, p + .3, (p + i) / 2 + .15, i - .08, i + .12], `v2-sheet-${a}`, 4, 480, 270,
      ['walk to the corner', 'climbing', 'top rope', 'pose', 'crouch', 'the dive', 'about to land', 'impact']);
  }
  const s = mark('start:fin-lift'), i = mark('fin-lift');
  await sheet([s + .6, s + 1.3, s + 1.9, s + 2.5, i - .15, i + .12, i + .6, i + 1.3], 'v2-sheet-fin-lift', 4, 480, 270,
    ['the grab', 'up it goes', 'held high', 'lights down', 'the drop', 'impact', 'sits out', 'recovers']);
}
if (want('bout')) {
  await open('scene=bout&motion=full&render=3d');
  await shot(2.2, 'v2-bout-intro');
  await shot(3.4, 'v2-bout-bell-announcer');
  await shot(mark('rolloff') - .9, 'v2-rolloff-rolling');
  await shot(mark('rolloff'), 'v2-rolloff');
  await shot(mark('dropkick') + .1, 'v2-bout-turn1-dropkick');
  await shot(mark('climb:crossbody') + .45, 'v2-bout-turn3-top-rope');
  await shot(mark('crossbody') + .1, 'v2-bout-turn3-crossbody');
  await shot(mark('pose:splash'), 'v2-bout-turn4-yeti-on-the-top');
  await shot(mark('splash') + .1, 'v2-bout-turn4-splash');
  await shot(mark('start:rebound') + .2, 'v2-signature-start');
  await shot(mark('rebound') + .1, 'v2-signature-impact');
  await shot(mark('pose:fin-rocket'), 'v2-finisher-lights-down');
  await shot((mark('pose:fin-rocket') + mark('fin-rocket')) / 2 + .4, 'v2-finisher-dive');
  await shot(mark('fin-rocket') + .1, 'v2-finisher-impact');
  await shot(mark('pin') - 1.7, 'v2-pin-count');
  await shot(mark('pin') + .5, 'v2-bell-after-pin');
  await shot(mark('pin') + 4.2, 'v2-winner');
}
if (want('tag')) {
  await open('scene=tag&motion=full&render=3d');
  await shot(2.4, 'v2-tag-intro');
  await shot(mark('rolloff'), 'v2-tag-rolloff');
  await shot(mark('start:punch') - .3, 'v2-tag-layout');
  await shot(mark('pose:moonsault') + .1, 'v2-tag-moonsault-pose');
  await shot(mark('moonsault') + .1, 'v2-tag-moonsault');
  await sheet([-.6, 0, .25, .5, .75, 1.0, 1.35, 1.9].map(d => mark('tag') + d), 'v2-sheet-tag', 4, 480, 270,
    ['reaching', 'the slap', 'over the rope', 'partner in', 'outgoing out', 'landing', 'apron swap', 'new legal wrestler']);
  await shot(mark('tag') + .02, 'v2-tag-slap');
  await shot(mark('tag', 1) + 1.0, 'v2-tag-second');
  await shot(mark('clothesline') + .1, 'v2-tag-brace');
  await shot(mark('fin-lift') - .5, 'v2-tag-finisher-held');
  await shot(mark('fin-lift') + .1, 'v2-tag-finisher-impact');
  await shot(mark('pin') + 3.6, 'v2-tag-end');
}
if (want('pack')) {
  await open('scene=packs&motion=full&render=3d');
  await shot(1.0, 'v2-packs-wheel');
  await shot(3.6, 'v2-packs-spinning');
  await shot(mark('tear-standard') - .5, 'v2-packs-chosen');
  await shot(mark('tear-standard') + .35, 'v2-packs-tear-standard');
  await shot(mark('reveal-standard') + .8, 'v2-packs-standard');
  await shot(mark('tear-prism') + .5, 'v2-packs-tear-rare');
  await shot(mark('tear-prism') + 1.05, 'v2-packs-rare-burst');
  await shot(mark('reveal-prism') + .9, 'v2-packs-rare');
  await sheet([2.5, 4.5, mark('tear-standard') - 1.0, mark('tear-standard') + .1, mark('tear-standard') + .5, mark('tear-standard') + 1.0, mark('reveal-standard') + .5, mark('reveal-standard') + 2.6],
    'v2-sheet-packs-standard', 4, 480, 270, ['spinning', 'slowing', 'comes forward', 'tear', 'rising', 'wrapper drops', 'revealed', 'catches the light']);
  await sheet([16, mark('tear-prism') - 1.0, mark('tear-prism') + .1, mark('tear-prism') + .6, mark('tear-prism') + 1.0, mark('reveal-prism'), mark('reveal-prism') + 1.0, mark('reveal-prism') + 2.6],
    'v2-sheet-packs-rare', 4, 480, 270, ['slowing', 'comes forward', 'tear', 'rising', 'rare burst', 'revealed', 'foil sweep', 'turning']);
}
if (want('card')) {
  await open('scene=card&who=dot-dynamo&rarity=standard');
  await shot(1.15, 'v2-card-front');
  await shot(7.3, 'v2-card-back');
  await open('scene=card&who=dot-dynamo&rarity=prism');
  await shot(1.5, 'v2-card-front-prism');
  await open('scene=card&who=rosa-valdera&rarity=standard');
  await shot(3.9, 'v2-card-front-contender');
  await open('scene=compare');
  await shot(1.35, 'v2-rarities');
  await shot(4.5, 'v2-rarities-turned');
  // The flat card sheet (every face drawn at full size).
  await page.goto(`http://127.0.0.1:${port}/prototypes/turnbuckle-main-event/cards.html?big&who=dot-dynamo,polite-yeti,rosa-valdera,dayo-adeyemi`);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  await page.screenshot({path:join(out, 'v2-card-sheet.jpg'), type:'jpeg', quality:85, fullPage:true});
}
if (want('reduced')) {
  await open('scene=bout&motion=reduce&render=3d');
  await shot(mark('climb:crossbody') + .45, 'v2-reduced-top-rope');
  await shot(mark('crossbody') + .3, 'v2-reduced-crossbody');
  await shot(mark('fin-rocket') + .3, 'v2-reduced-finisher');
  await shot(mark('rolloff'), 'v2-reduced-rolloff');
  await open('scene=packs&motion=reduce&render=3d');
  await shot(mark('reveal-prism') + .5, 'v2-reduced-packs');
}
if (want('flat')) {
  await open('scene=bout&motion=full&render=2d');
  await shot(2.4, 'v2-flat-intro');
  await shot(mark('pose:crossbody'), 'v2-flat-top-rope');
  await shot(mark('crossbody') + .1, 'v2-flat-crossbody');
  await shot(mark('fin-rocket') + .1, 'v2-flat-finisher');
  await open('scene=tag&motion=full&render=2d');
  await shot(mark('start:punch') - .3, 'v2-flat-tag-layout');
  await open('scene=packs&motion=full&render=2d');
  await shot(mark('reveal-prism') + .9, 'v2-flat-packs-rare');
}
if (fps) {
  // Frames actually painted during five seconds of live play. Headless Chromium renders WebGL in software
  // (SwiftShader) on the CPU, so this is a rough floor for this machine, not a Fire TV figure.
  for (const query of ['scene=bout&render=3d', 'scene=tag&render=3d', 'scene=packs&render=3d', 'scene=bout&render=3d&quality=low', 'scene=bout&render=2d']) {
    await open(query + '&motion=full');
    const result = await page.evaluate(() => new Promise(done => {
      window.__tt.play();
      let n = 0; const start = performance.now();
      const tick = now => { n++; if (now - start < 5000) requestAnimationFrame(tick); else done(n / ((now - start) / 1000)); };
      requestAnimationFrame(tick);
    }));
    console.log('fps', query, result.toFixed(1), '(animation-frame callbacks per second; quality=low caps painting at 30)');
  }
}
console.log(errors.length ? 'Console errors:\n' + errors.join('\n') : 'No console errors');
await browser.close();
server.close();
