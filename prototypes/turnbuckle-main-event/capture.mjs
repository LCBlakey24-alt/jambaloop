// Captures the Main Event look test at key moments, 1280×720, for review.
// Run from the repository root:  node prototypes/turnbuckle-main-event/capture.mjs [--frames] [--fps]
// Needs Playwright with Chromium (not a project dependency: link a global install into node_modules, or set
// PLAYWRIGHT_CHROMIUM to a Chromium binary). Serves the repository root itself on a port from 34400 to 34499.
import http from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const out = join(here, 'screenshots');
const frames = process.argv.includes('--frames');
const fps = process.argv.includes('--fps');
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.json':'application/json'};

const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = resolve(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, {'content-type':types[extname(file)] || 'application/octet-stream'}).end(body); }
  catch { res.writeHead(404).end('not found'); }
});
const port = await new Promise((ok, fail) => {
  let p = 34400 + Math.floor(Math.random() * 90);
  server.on('error', error => (error.code === 'EADDRINUSE' && p < 34499 ? server.listen(++p, '127.0.0.1') : fail(error)));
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

async function open(query) {
  await page.goto(`http://127.0.0.1:${port}/prototypes/turnbuckle-main-event/index.html?clean&${query}`);
  const mode = await page.evaluate(() => window.__tt.ready);
  await page.waitForTimeout(300);
  return mode;
}
async function shot(T, name) {
  await page.evaluate(t => window.__tt.seek(t), T);
  await page.waitForTimeout(120);
  await page.screenshot({path:join(out, `${name}.jpg`), type:'jpeg', quality:88});
}

const plan = {
  'cards=2&motion=full&render=3d': [[2.2, '01-intro'], [5.12, '02-strike-impact'], [7.1, '03-reversal'], [11.4, '04-grapple-lift'], [11.9, '05-grapple-slam'],
    [16.55, '06-rope-bounce'], [17.1, '07-high-flyer-midair'], [17.6, '08-high-flyer-impact'], [24.4, '09-knockout'], [26.75, '10-pin-count'], [31.4, '11-winner']],
  'cards=4&motion=full&render=3d': [[2.6, '20-four-way-intro'], [7.1, '21-four-way-flyer'], [10.66, '22-four-way-slam'], [13.4, '25-four-way-reversal'], [22.4, '23-four-way-knockout'], [25.5, '24-four-way-end']],
  'cards=2&motion=reduce&render=3d': [[5.5, '30-reduced-strike'], [12.0, '31-reduced-slam'], [25.0, '32-reduced-knockout']],
  'cards=2&motion=full&render=2d': [[2.6, '40-flat-intro'], [5.12, '41-flat-strike'], [11.9, '42-flat-slam'], [17.1, '43-flat-high-flyer'], [31.4, '44-flat-winner']],
  // The plain name card every wrestler without an illustration gets.
  'cards=4&motion=full&render=3d&art=plain': [[3.2, '45-plain-name-cards']],
};
for (const [query, moments] of Object.entries(plan)) {
  const mode = await open(query);
  const info = await page.evaluate(() => window.__tt.info());
  console.log(query, '→', mode, info ? JSON.stringify(info) : '', 'duration', await page.evaluate(() => window.__tt.S.duration.toFixed(2)));
  for (const [T, name] of moments) await shot(T, name);
}
if (frames) {
  // Twelve frames through the grapple (0.1 s apart), laid out as one contact sheet for judging the motion.
  await open('cards=2&motion=full&render=3d');
  const shots = [];
  for (let i = 0; i < 12; i++) {
    await page.evaluate(t => window.__tt.seek(t), 10.9 + i * .1);
    await page.waitForTimeout(80);
    shots.push((await page.screenshot({type:'jpeg', quality:80})).toString('base64'));
  }
  const sheet = await browser.newPage({viewport:{width:1280, height:540}});
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,320px);background:#000">${shots.map(b => `<img width="320" height="180" src="data:image/jpeg;base64,${b}">`).join('')}</body>`);
  await sheet.waitForTimeout(200);
  await sheet.screenshot({path:join(out, '50-slam-frames-sheet.jpg'), type:'jpeg', quality:85});
}
if (fps) {
  // Frames actually painted during five seconds of live play. Headless Chromium renders WebGL in software
  // (SwiftShader) on the CPU, so this is a rough floor for this machine, not a Fire TV figure.
  for (const query of ['cards=2&motion=full&render=3d', 'cards=4&motion=full&render=3d', 'cards=2&motion=full&render=3d&quality=low', 'cards=2&motion=full&render=2d']) {
    await open(query);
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
