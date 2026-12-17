// Captures the Relic Riot fights look test at key moments, 1280 × 720 JPEGs, for review.
// Run from the repository root:  node prototypes/relic-riot-fights/capture.mjs [--only=<group>] [--fps] [--out=<folder>]
// Groups: moves, sheets, gallery, table, roster, reduced, flat. Needs Playwright with Chromium (not a project
// dependency: a global install, or PLAYWRIGHT_CHROMIUM pointing at a Chromium binary). Serves the repository root
// itself on a free port from 35200 to 35299 and stops the server when it is done.
import http from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const arg = name => (process.argv.find(a => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
const out = arg('out') ? resolve(arg('out')) : join(here, 'screenshots');
const only = arg('only');
const fps = process.argv.includes('--fps');
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.json':'application/json'};

const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = resolve(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, {'content-type':types[extname(file)] || 'application/octet-stream'}).end(body);
});
const port = await new Promise((ok, fail) => {
  let p = 35200 + Math.floor(Math.random() * 60);
  server.on('error', error => (error.code === 'EADDRINUSE' && p < 35299 ? server.listen(++p, '127.0.0.1') : fail(error)));
  server.listen(p, '127.0.0.1', () => ok(p));
});

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM || undefined,
  args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
await mkdir(out, {recursive:true});
const page = await browser.newPage({viewport:{width:1280, height:720}});
const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

let marks = {};
const measured = [];
async function open(query) {
  await page.goto(`http://127.0.0.1:${port}/prototypes/relic-riot-fights/index.html?clean&${query}`);
  const mode = await page.evaluate(() => window.__rr.ready);
  await page.waitForTimeout(250);
  marks = {};
  for (const [t, name] of await page.evaluate(() => window.__rr.S.marks.map(m => [m.t, m.name]))) marks[name] = t;
  const duration = await page.evaluate(() => (window.__rr.R ?? window.__rr.S).duration);
  console.log(query, '→', mode, 'duration', duration.toFixed(2));
  return {mode, duration};
}
const mark = name => { if (marks[name] === undefined) throw new Error(`no mark ${name}`); return marks[name]; };
async function frame(T) {
  await page.evaluate(t => window.__rr.seek(t), T);
  await page.waitForTimeout(90);
  return page.screenshot({type:'jpeg', quality:80});
}
const shot = async (T, name) => writeFile(join(out, `${name}.jpg`), await frame(T));
// Busiest moment of a scene: the most draw calls seen while stepping through it.
async function measure(label, times) {
  let best = null;
  for (const T of times) {
    await page.evaluate(t => window.__rr.seek(t), T);
    const info = await page.evaluate(() => window.__rr.info());
    if (info && (!best || info.calls > best.calls)) best = {...info, at:T};
  }
  best && measured.push({label, ...best});
}
async function sheet(times, name, labels, cols = 4, w = 480, h = 270) {
  const shots = [];
  for (const T of times) shots.push((await frame(T)).toString('base64'));
  const rows = Math.ceil(shots.length / cols);
  const p = await browser.newPage({viewport:{width:cols * w, height:rows * h}});
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);background:#000;font:700 15px system-ui">${shots.map((b, i) =>
    `<div style="position:relative;width:${w}px;height:${h}px"><img width="${w}" height="${h}" src="data:image/jpeg;base64,${b}"><span style="position:absolute;left:50%;top:4px;transform:translateX(-50%);padding:2px 9px;border-radius:9px;background:rgba(12,10,20,.85);color:#eecb85">${i + 1}. ${labels[i]}</span></div>`).join('')}</body>`);
  await p.waitForTimeout(150);
  await p.screenshot({path:join(out, `${name}.jpg`), type:'jpeg', quality:72});
  await p.close();
}
const want = name => !only || only.split(',').includes(name);
const MOVES = ['strike', 'jab', 'lunge', 'bolt', 'pierce', 'slam', 'dive', 'steal', 'pickpocket', 'vanish', 'chains', 'sides', 'shield', 'block', 'dodge', 'first-lap', 'knockout', 'support', 'guard-up', 'storm'];
const range = (a, b, n) => Array.from({length:n}, (_, i) => a + (b - a) * i / (n - 1));

if (want('moves')) {
  for (const move of MOVES) {
    await open(`move=${move}&motion=full&render=3d`);
    await shot(mark(`hit:${move}`) + (move === 'storm' ? .03 : .08), `move-${move}`);
    await measure(`move ${move}`, range(mark(`start:${move}`), mark(`end:${move}`), 12));
  }
}
if (want('sheets')) {
  const stages = {
    lunge:[['ready', 'start', .1], ['run-up', 'start', .4], ['crouch', 'start', .75], ['the leap', 'start', .93], ['impact', 'hit', .06], ['knock-back', 'hit', .35], ['heading home', 'hit', .9], ['after', 'end', -.05]],
    slam:[['ready', 'start', .05], ['crouch', 'start', .2], ['the leap', 'start', .55], ['top of the arc', 'start', .7], ['coming down', 'hit', -.12], ['slam', 'hit', .05], ['bounce back', 'hit', .75], ['after', 'end', -.05]],
    steal:[['ready', 'start', .05], ['sneaking over', 'start', .35], ['the grab', 'hit', -.1], ['shield lifts off', 'hit', .1], ['shield flies over', 'hit', .35], ['Snaggle has it', 'hit', .62], ['heading home', 'hit', .95], ['after', 'end', -.05]],
    knockout:[['ready', 'start', .1], ['run-up', 'start', .45], ['the leap', 'start', .93], ['impact', 'hit', .06], ['staggers', 'hit', .3], ['topples', 'hit', .55], ['down', 'hit', .9], ['knocked out', 'end', -.05]],
    dodge:[['ready', 'start', .05], ['hop over', 'start', .3], ['swing', 'hit', -.15], ['Whoops slips aside', 'hit', 0], ['the swing misses', 'hit', .15], ['fades back', 'hit', .45], ['heading home', 'hit', .8], ['after', 'end', -.05]],
    chains:[['ready', 'start', .05], ['glides over', 'start', .45], ['chains swirl', 'start', 1.0], ['shield shown', 'hit', -.45], ['shield breaks', 'hit', -.25], ['then the hit', 'hit', .06], ['recoil', 'hit', .3], ['after', 'end', -.05]],
    storm:[['the snack', 'start:storm-0', .2], ['clouds gather', 'start', .4], ['darker', 'start', .8], ['lightning', 'hit', .02], ['everyone hit', 'hit', .12], ['recoil', 'hit', .35], ['clearing', 'hit', .9], ['after', 'end', -.05]],
    bolt:[['ready', 'start', .05], ['step in', 'start', .3], ['wind-up', 'start', .55], ['cast', 'start', .7], ['spark in flight', 'start', .9], ['impact', 'hit', .06], ['draws a card', 'hit', .45], ['after', 'end', -.05]],
  };
  for (const [move, list] of Object.entries(stages)) {
    await open(`move=${move}&motion=full&render=3d`);
    const times = list.map(([, at, plus]) => mark(at.includes(':') ? at : `${at}:${move}`) + plus);
    await sheet(times, `sheet-${move}`, list.map(([text]) => text));
  }
}
if (want('gallery')) {
  await open('scene=gallery&motion=full&render=3d');
  await sheet(MOVES.slice(0, 12).map(m => mark(`hit:${m}`) + .08), 'gallery-sheet-1', MOVES.slice(0, 12), 4, 400, 225);
  await sheet(MOVES.slice(12).map(m => mark(`hit:${m}`) + .08), 'gallery-sheet-2', MOVES.slice(12), 4, 400, 225);
}
if (want('table')) {
  for (const n of [3, 5, 8]) {
    const {duration} = await open(`scene=table&players=${n}&motion=full&render=3d`);
    await shot(.5, `table-${n}-ready`);
    await shot(mark('hit:play1') + .1, `table-${n}-play1`);
    const ko = await page.evaluate(() => window.__rr.S.steps.findIndex(s => s.event.eliminatedIds?.length));
    if (ko >= 0) await shot(mark(`hit:play${ko + 1}`) + .7, `table-${n}-knockout`);
    await measure(`table ${n}`, range(0, duration, 40));
  }
}
if (want('roster')) {
  const {duration} = await open('scene=roster&motion=full&render=3d');
  await shot(1.0 + 4 * .85 + .25, 'roster');
  await measure('roster (12 standees)', range(0, duration, 10));
}
if (want('reduced')) {
  for (const move of ['lunge', 'steal', 'knockout']) {
    await open(`move=${move}&motion=reduce&render=3d`);
    const starts = await page.evaluate(() => window.__rr.R.stills.map(s => s.start));
    await sheet(starts.slice(-3).map(t => t + .1), `reduced-${move}`, ['Before', 'The hit', 'After'], 3, 480, 270);
  }
}
if (want('flat')) {
  for (const move of ['lunge', 'steal']) {
    await open(`move=${move}&motion=full&render=2d`);
    await shot(mark(`hit:${move}`) + .08, `flat-${move}`);
  }
  await open('scene=table&players=6&motion=full&render=2d');
  await shot(mark('hit:play2') + .1, 'flat-table-6');
}
if (fps) {
  for (const query of ['move=lunge&motion=full&render=3d', 'scene=table&players=8&motion=full&render=3d', 'scene=table&players=8&motion=full&render=3d&quality=low', 'scene=table&players=8&motion=full&render=2d']) {
    await open(query);
    await page.evaluate(() => window.__rr.play());
    const rate = await page.evaluate(() => new Promise(done => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 4000) requestAnimationFrame(f); else done(n / ((performance.now() - s) / 1000)); }; requestAnimationFrame(f); }));
    console.log('frames a second', query, rate.toFixed(1));
  }
}
for (const m of measured) console.log('measure', JSON.stringify(m));
if (errors.length) console.log('page messages:\n' + [...new Set(errors)].join('\n'));
await browser.close();
server.close();
