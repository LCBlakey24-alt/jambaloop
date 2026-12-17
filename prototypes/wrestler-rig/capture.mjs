// Wrestler rig prototype: screenshots, frame strips and frame-time measurements (Playwright's own Chromium).
//   node prototypes/wrestler-rig/capture.mjs shots   → docs/wrestler-rig-2026-12-17/*.jpg
//   node prototypes/wrestler-rig/capture.mjs perf    → prints frame times, writes frame-times.json
// Playwright is not a project dependency; this uses a copy already installed on the machine (NODE_PATH).
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../docs/wrestler-rig-2026-12-17');
const port = 8131;
const base = `http://localhost:${port}/prototypes/wrestler-rig/`;
const mode = process.argv[2] || 'shots';

const server = spawn(process.execPath, [path.join(here, 'serve.mjs')], {env:{...process.env, PORT:String(port)}, stdio:['ignore', 'pipe', 'inherit']});
await new Promise(resolve => server.stdout.once('data', resolve));
const browser = await chromium.launch();

async function open(query, {width = 1280, height = 720} = {}) {
  const page = await browser.newPage({viewport:{width, height}, deviceScaleFactor:1});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '?' + query, {waitUntil:'networkidle'});
  await page.waitForTimeout(400);
  return {page, errors};
}

try {
  if (mode === 'shots') {
    mkdirSync(out, {recursive:true});
    const frames = [
      ['hero-body-slam', 'move=bodyslam&t=1.6'],
      ['dropkick-impact', 'move=dropkick&atk=nightjar&t=1.03'],
      ['pixel-filter-dropkick', 'move=dropkick&atk=nightjar&t=1.08&pixel=1'],
      ['pixel-filter-suplex', 'move=suplex&t=1.6&pixel=1'],
      ['skeleton-suplex', 'move=suplex&t=1.9&bones=1'],
      ['lariat-ropes', 'move=clothesline&t=.95&bones=1'],
      ['pin-count', 'move=pin&t=2.8'],
      ['victory', 'move=victory&t=2.35'],
      ['reduced-motion-still', 'move=bodyslam&t=1.7&motion=reduce'],
      ['parts-sheet', 'scene=parts'],
    ];
    for (const [name, query] of frames) {
      const {page, errors} = await open(`dpr=1&clean&${query}`);
      await page.locator('#ring').screenshot({path:path.join(out, name + '.jpg'), type:'jpeg', quality:84});
      if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
      await page.close();
      console.log('wrote', name);
    }
    // The page with its controls, as the owner would open it.
    {
      const {page} = await open('dpr=1', {width:1280, height:980});
      await page.screenshot({path:path.join(out, 'page-with-controls.jpg'), type:'jpeg', quality:80});
      await page.close();
    }
    // Frame strips: each move as nine frames, evenly spaced.
    const {page} = await open('dpr=1&clean');
    const strips = [['walkin', 'goliath'], ['idle', 'goliath'], ['punch', 'goliath'], ['kick', 'nightjar'], ['clothesline', 'goliath'],
      ['dropkick', 'nightjar'], ['bodyslam', 'goliath'], ['suplex', 'goliath'], ['pin', 'goliath'], ['victory', 'goliath']];
    for (const [move, atk] of strips) {
      const data = await page.evaluate(([move, atk]) => {
        const duration = {idle:1.4, walkin:2.6, punch:1.7, kick:1.8, clothesline:3.6, dropkick:3.5, bodyslam:4.6, suplex:5.4, pin:5.2, victory:3.2}[move];
        const times = Array.from({length:9}, (_, i) => +(duration * i / 8).toFixed(2));
        return window.rig.strip(move, times, atk, {cols:3, tileW:400, quality:.74});
      }, [move, atk]);
      writeFileSync(path.join(out, `strip-${move}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
      console.log('wrote strip', move);
    }
    await page.close();
  } else {
    // Frame time: Chromium with the CPU slowed 4x, a rough stand-in for a Fire TV Stick (not a real one).
    // flush=1 reads a pixel back each frame, so "draw" includes rasterising the canvas, not only issuing commands.
    const runs = [
      {label:'1280×720, baked parts, no throttle', query:'dpr=1&clean&flush=1', throttle:1},
      {label:'1280×720, baked parts, CPU 4x slower', query:'dpr=1&clean&flush=1', throttle:4},
      {label:'1280×720, live paths (no baking), CPU 4x slower', query:'dpr=1&clean&flush=1&baked=0', throttle:4},
      {label:'1280×720, pixel filter, CPU 4x slower', query:'dpr=1&clean&flush=1&pixel=1', throttle:4},
      {label:'1920×1080, baked parts, CPU 4x slower', query:'dpr=1&clean&flush=1', throttle:4, width:1920, height:1080},
    ];
    const results = [];
    for (const run of runs) {
      const {page, errors} = await open(run.query, {width:run.width || 1280, height:run.height || 720});
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {rate:run.throttle});
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.rigResetStats());
      await page.waitForTimeout(12000);
      const s = await page.evaluate(() => window.rigStats());
      if (errors.length) throw new Error(errors.join('; '));
      const row = {label:run.label, frames:s.frames, drawAvgMs:+s.drawAvg.toFixed(2), drawP95Ms:+s.drawP95.toFixed(2), drawMaxMs:+s.drawMax.toFixed(2),
        fps:+(1000 / s.gapAvg).toFixed(1), frameGapP95Ms:+s.gapP95.toFixed(1), canvas:`${s.width}×${s.height}`};
      results.push(row);
      console.log(JSON.stringify(row));
      await page.close();
    }
    mkdirSync(out, {recursive:true});
    writeFileSync(path.join(out, 'frame-times.json'), JSON.stringify({measured:new Date().toISOString().slice(0, 10),
      note:'Headless Chromium (Playwright, software rendering, no GPU), CDP Emulation.setCPUThrottlingRate. Draw includes rasterising (flush=1). A rough proxy only: not a Fire TV Stick. 12 s of the full-match loop per row.',
      results}, null, 2) + '\n');
  }
} finally {
  await browser.close();
  server.kill();
}
