// Marble Race broadcast camera (quality pass, 16 December 2026). Mount the real
// course on its own page, feed it whole seeded heats frame by frame as a TV
// would, and check every frame:
//  - the marble the camera must keep (the leader, or this screen's own marble
//    while it races) is inside the picture and above the reserved caption band;
//  - no two nameplates overlap, and every nameplate is inside the picture;
//  - a screen with its own marble always shows that marble's YOU plate.
// The heat itself is untouched: the page only reads standings() at set times.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR;
const step = Number(process.env.MARBLE_STEP_MS || 200);
const reserve = .22;
if (output) await mkdir(output, {recursive:true});
const page = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000}#world{position:fixed;inset:0}#world canvas{display:block;width:100%;height:100%}</style><div id="world"></div>`;
// A single first paint after the empty lobby protects the large starting grid
// without adding another full simulated race to the browser budget.
const runs = [
  {course:'switchback', field:24, size:[1280,720], grid:true},
  {course:'switchback', field:12, size:[1280,720]},
  {course:'switchback', field:2, size:[1280,720]},
  {course:'whirlpool', field:6, size:[1920,1080]},
  {course:'cascade', field:12, size:[1280,720]},
  // A phone that has a marble watches the whole-race view with its marble picked out.
  {course:'switchback', field:12, size:[390,844], mine:7},
];
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  for (const run of runs) {
    const [width, height] = run.size;
    const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:1});
    const tab = await context.newPage();
    const errors = [];
    tab.on('pageerror', error => errors.push(error.message));
    await tab.route('**/marble-preview/__broadcast.html', route => route.fulfill({contentType:'text/html', body:page}));
    await tab.goto(new URL('/marble-preview/__broadcast.html', site).href);
    const end = await tab.evaluate(async ({course, field, mine, reserve, grid}) => {
      const heat = await import('/marble-preview/heat.js');
      const {mountCourse} = await import('/marble-preview/course.js');
      const ids = Array.from({length:field}, (_, i) => i);
      window.__world = heat.createHeatWorld(heat.seededRandom(20261216), ids, course);
      window.__heat = heat;
      window.__course = await mountCourse(document.querySelector('#world'), {view:'tv', course, marbleId:mine, reserve});
      if (grid) return 0;
      const probe = heat.createHeatWorld(heat.seededRandom(20261216), ids, course);
      let t = 0;
      // To the end of the heat: the last finish, or the cut-off after the winner (17 December 2026).
      while (t < 150000 && (heat.standings(probe.racers, t), heat.heatClock(probe.racers).endMs === null)) t += 500;
      return t;
    }, {course:run.course, field:run.field, mine:run.mine, grid:run.grid, reserve});
    let frames = 0, plates = 0;
    for (let t = 0; t <= (run.grid ? 0 : end + 1000); t += step) {
      const result = await tab.evaluate(([t, mine]) => {
        const rows = window.__heat.standings(window.__world.racers, t);
        window.__course.draw(rows, mine);
        return {shot:window.__course.inspect(), rows:rows.map(({id, progress, finished}) => ({id, progress, finished}))};
      }, [t, run.mine]);
      const {shot, rows} = result;
      const label = `${run.course} ${run.field} ${width}×${height} at ${t} ms`;
      assert.equal(shot.view, 'tv', label);
      if (run.grid) {
        assert.equal(shot.marbles.length, run.field, label);
        assert.equal(shot.labels.length, run.field, label + ': one readable label per starter');
        assert.ok(shot.labels.every(l => l.bottom <= height*(1-reserve)), label + ': clear of caption area');
        for (const {x, y, diameter} of shot.marbles) {
          assert.ok(diameter >= 24, label + ': the first frame must already show full-size marbles');
          const r = diameter / 2;
          assert.ok(shot.labels.every(l => x + r < l.left || x - r > l.right), label + ': no names over the pack');
          assert.ok(x >= r && x <= width-r && y >= r && y <= height*(1-reserve)-r, label + ': the starting field fits');
        }
      }
      const required = shot.marbles.find(m => m.id === shot.required);
      assert.ok(required, label + ': a marble to follow');
      assert.ok(required.x >= 0 && required.x <= width && required.y >= 0 && required.y <= height * (1 - reserve) + 2,
        `${label}: the followed marble ${shot.required} is in the clear part of the picture ${JSON.stringify(required)}`);
      if (run.mine !== undefined && rows.some(row => row.id === run.mine && !row.finished)) {
        assert.equal(shot.required, run.mine, label + ': a screen with a racing marble follows it');
        assert.ok(shot.labels.some(l => l.id === run.mine), label + ': YOU plate shown');
      }
      if (rows.some(row => !row.finished)) assert.ok(shot.labels.some(l => l.id === shot.required), label + ': the followed marble is named');
      for (const plate of shot.labels) {
        assert.ok(plate.left >= -1 && plate.right <= width + 1 && plate.top >= -1 && plate.bottom <= height + 1, `${label}: plate ${plate.id} inside ${JSON.stringify(plate)}`);
      }
      for (let i = 0; i < shot.labels.length; i++) for (let j = i + 1; j < shot.labels.length; j++) {
        const a = shot.labels[i], b = shot.labels[j];
        const overlap = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        assert.ok(!overlap, `${label}: plates ${a.id} and ${b.id} overlap ${JSON.stringify([a, b])}`);
      }
      frames++; plates += shot.labels.length;
      // Paint as a live screen does (it draws at most 30 times a second).
      await tab.waitForTimeout(36);
    }
    // The review picture is not a check: every assertion above has already run. A software-drawn 3D page can
    // take longer than the default 30 s to hand over a frame, so allow more time and carry on without the
    // picture if it still does not arrive.
    if (output) await tab.screenshot({path:join(output, `broadcast-${run.course}-${run.field}-${width}.png`), timeout:90000})
      .catch(error => console.log(`note: no review picture for ${run.course} ${run.field} ${width}: ${String(error.message).split('\n')[0]}`));
    await tab.evaluate(() => window.__course.dispose());
    assert.deepEqual(errors, [], 'page errors');
    console.log(`${run.course}, ${run.field} marbles, ${width}×${height}${run.mine !== undefined ? ', own marble' : ''}: ${frames} frames, ${(plates / frames).toFixed(1)} plates a frame, followed marble always in the picture, no overlapping plates.`);
    await context.close();
  }
  console.log('Marble broadcast camera passed');
} finally {
  await browser.close();
}
