// Mount the real Marble Race course on its own test page and count what one
// TV frame and one phone driver frame cost the GPU. WebGL draw calls are
// counted at the context, so the numbers do not depend on course.js internals.
// It also saves deviceScaleFactor 1 screenshots for the art review.
// Several courses (7 December 2026): every course is measured against the same
// budget, in both views. Pass course ids to measure only those.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || 'browser-screenshots/marble-course';
const { marbleRaceCapacity } = await import('../public/marble-preview/layout.js');
const fieldSize = Number(process.env.MARBLE_FIELD_SIZE) || marbleRaceCapacity;
const measureOnly = process.argv.includes('--measure');
// Budgets for one rendered frame (6 December 2026 gravity course). The shadow
// map is drawn once at mount and is excluded from the per-frame count.
const budget = {tv:{calls:150, triangles:240000}, pov:{calls:150, triangles:240000}, bytes:600000};
await mkdir(output, {recursive:true});

const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>html,body{margin:0;height:100%;background:#000}#world{position:fixed;inset:0}#world canvas{display:block;width:100%;height:100%}</style><div id="world"></div>
<script>
  window.__gl = {calls:0, triangles:0, bytes:0};
  for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    const wrap = (name, count) => { const real = proto[name]; if (!real) return;
      proto[name] = function (...args) { window.__gl.calls++; window.__gl.triangles += count(args); return real.apply(this, args); }; };
    const tris = (mode, n, k = 1) => mode === 4 ? Math.floor(n / 3) * k : 0;
    wrap('drawArrays', a => tris(a[0], a[2]));
    wrap('drawElements', a => tris(a[0], a[1]));
    wrap('drawArraysInstanced', a => tris(a[0], a[2], a[3]));
    wrap('drawElementsInstanced', a => tris(a[0], a[1], a[4]));
  }
</script>`;

async function frame(browser, course, view, width, height) {
  const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:1});
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror', error => errors.push(error.message));
  await tab.route('**/marble-preview/__budget.html', route => route.fulfill({contentType:'text/html', body:page}));
  await tab.goto(new URL('/marble-preview/__budget.html', site).href);
  const result = await tab.evaluate(async ([view, courseId, count]) => {
    // A change of focus rebuilds the TV labels. It must not dispose a shared
    // core and force every other racer to upload the same buffers again.
    const {SphereGeometry} = await import('/vendor/three.module.js');
    const disposeSphere = SphereGeometry.prototype.dispose;
    window.__coreReleases = 0;
    SphereGeometry.prototype.dispose = function () {
      if (this.parameters.radius === .185) window.__coreReleases++;
      return disposeSphere.call(this);
    };
    const heat = await import('/marble-preview/heat.js');
    const {mountCourse} = await import('/marble-preview/course.js');
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const world = heat.createHeatWorld(random, heat.marbles.slice(0,count).map(marble=>marble.id), courseId);
    const rows = heat.standings(world.racers, 9000);
    const element = document.querySelector('#world');
    const course = await mountCourse(element, {view, marbleId:rows[3].id, course:courseId});
    if (element.querySelector('canvas').dataset.course !== courseId) throw new Error('mounted the wrong course');
    // Let the mount's own first paint and shadow pass finish, then count
    // exactly one forced frame.
    await new Promise(resolve => setTimeout(resolve, 400));
    course.draw(rows, rows[3].id);
    window.__gl.calls = 0; window.__gl.triangles = 0;
    course.draw(rows.map(row => ({...row})), rows[4].id);
    // Unique files: every model asks for the shared colormap separately.
    const files = new Map(performance.getEntriesByType('resource').filter(entry => entry.name.includes('/marble-preview/assets/'))
      .map(entry => [entry.name, entry.decodedBodySize]));
    const shell = [...files.keys()].some(url => new URL(url).pathname.endsWith('/marble-center-butterfly-low.glb'));
    if (shell !== (view === 'pov')) throw new Error('Only the driver camera needs the marble shell: ' + view);
    const bytes = [...files.values()].reduce((sum, size) => sum + size, 0);
    const counted = {calls:window.__gl.calls, triangles:window.__gl.triangles, bytes};
    window.__course = course;
    if (view === 'tv') {
      // The same TV frame with no marbles: what the course itself costs.
      await new Promise(resolve => setTimeout(resolve, 60));
      window.__gl.calls = 0; window.__gl.triangles = 0;
      course.draw([], 0);
      counted.scenery = {calls:window.__gl.calls, triangles:window.__gl.triangles};
      course.draw(rows, rows[3].id);
    }
    return counted;
  }, [view, course, fieldSize]);
  await tab.waitForTimeout(150);
  await tab.screenshot({path:join(output, `${course}-${view}-${width}x${height}.png`)});
  if (course === 'cascade' && view === 'pov') {
    // Seed 34 puts Onyx against an orange guardrail. The camera-mounted
    // rolling marble must cover it, even when the rail is nearer the eye.
    const orangePixels = await tab.evaluate(async () => {
      const heat = await import('/marble-preview/heat.js');
      const world = heat.createHeatWorld(heat.seededRandom(34),heat.marbles.map(m=>m.id),'cascade');
      const rows = heat.standings(world.racers,17900);
      window.__course.draw(rows,0);
      window.__course.draw(rows,8);
      const canvas = document.querySelector('#world canvas');
      // A small patch inside the right side of the hood, in 390 × 844 CSS pixels.
      const probe = document.createElement('canvas').getContext('2d');
      const sx = canvas.width/390, sy = canvas.height/844;
      probe.drawImage(canvas,292*sx,681*sy,16*sx,24*sy,0,0,16,24);
      const pixels = probe.getImageData(0,0,16,24).data;
      let warm = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > pixels[i+2]+40) warm++;
      if (!pixels.some((v,i) => i%4 !== 3 && v > 10)) throw new Error('empty POV frame');
      return warm;
    });
    assert.equal(orangePixels,0,'a foreground rail must not cut through the Onyx hood');
  }
  assert.equal(await tab.evaluate(() => window.__coreReleases), 0, 'reselection keeps the core alive');
  await tab.evaluate(() => window.__course.dispose());
  assert.equal(await tab.evaluate(() => window.__coreReleases), 1, 'one sphere released for the entire field');
  assert.equal(await tab.locator('#world canvas').count(), 0, 'dispose removes the canvas');
  assert.deepEqual(errors, [], `${view} page errors`);
  await context.close();
  return result;
}

const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const {courseIds} = await import('../public/marble-preview/courses.js');
const chosen = process.argv.slice(2).filter(id => courseIds.includes(id));
try {
  const reports = {};
  for (const course of chosen.length ? chosen : courseIds) {
    const tv = await frame(browser, course, 'tv', 1280, 720);
    const pov = await frame(browser, course, 'pov', 390, 844);
    const report = reports[course] = {tv, pov, assetBytes:Math.max(tv.bytes, pov.bytes)};
    console.log(course, JSON.stringify(report));
    if (!measureOnly) {
      for (const view of ['tv','pov']) {
        assert.ok(report[view].calls > 20, `${course} ${view} drew the course`);
        assert.ok(report[view].calls <= budget[view].calls, `${course} ${view} draw calls ${report[view].calls} > ${budget[view].calls}`);
        assert.ok(report[view].triangles <= budget[view].triangles, `${course} ${view} triangles ${report[view].triangles} > ${budget[view].triangles}`);
      }
      assert.ok(report.assetBytes <= budget.bytes, `${course} assets ${report.assetBytes} bytes > ${budget.bytes}`);
    }
  }
  await writeFile(join(output, 'budget.json'), JSON.stringify(reports, null, 2));
  console.log('Marble course budget passed');
} finally {
  await browser.close();
}
