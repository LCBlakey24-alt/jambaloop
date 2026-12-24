// Marble Race drawn flat (24 December 2026). The owner asked for every 3D view but bowling to go, so the race is a
// rolling road seen from above, drawn from the same rows the server sends every screen. These tests run whole seeded
// heats through the camera and the painter: the marble a screen follows stays in the picture, nothing is drawn that
// the physics does not have, and no 3D code or model is left on the Marble pages.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { courseIds, courseModel, createHeatWorld, marbles, seededRandom, standings } from '../public/marble-preview/heat.js';
import { drawRoad, frame, mountRoadView, tagLetters, tvClear, widestShot } from '../public/marble-preview/road-view.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const noCutoff = {cutoffAfterMs:null};
const ids = count => marbles.slice(0, count).map(marble => marble.id);
const measure = id => {
  const model = courseModel(id), length = model.profile.courseLength;
  return {model, length, widthAt:s => model.profile.roadProfile(Math.min(1, Math.max(0, s) / length)).width};
};
// The room's race panel on a 720p TV and on a 390px phone, as the browser checks measure them.
const tv = {along:902, across:420 * (1 - tvClear)}, phone = {along:364, across:240};

test('the big screen keeps the leader in the picture for a whole heat, on every course and field size', () => {
  for (const id of courseIds) for (const count of [4, 12, 24]) {
    const {length, widthAt} = measure(id);
    const world = createHeatWorld(seededRandom(count * 31 + id.length), ids(count), id, noCutoff);
    let frames = 0;
    for (let t = 0; t < 140000; t += 400) {
      const rows = standings(world.racers, t), racing = rows.filter(row => !row.finished);
      if (!racing.length) break;
      const shot = frame(rows, {length, ...tv, widthAt}), shown = tv.along / shot.scale;
      const lead = Math.max(...racing.map(row => row.stationMeters)), tail = Math.min(...racing.map(row => row.stationMeters));
      assert.ok(lead >= shot.from && lead <= shot.from + shown, `${id} ${count} at ${t}: the leader is in the picture`);
      // Road ahead of the leader, except where the course ends first.
      assert.ok(shot.from + shown - lead >= Math.min(3, length + 2.5 - lead) - 1e-6, `${id} ${count} at ${t}: there is road ahead of the leader`);
      // Never further back than widestShot, except where the road itself (the wide start hopper) needs the room.
      let widest = 0;
      for (let s = lead - 6; s <= lead + 6; s += .5) widest = Math.max(widest, widthAt(Math.min(length, Math.max(0, s))));
      const fits = tv.across * .9 / (widest + .8);
      assert.ok(shown <= widestShot + 1e-6 || Math.abs(shot.scale - fits) < 1e-6, `${id} ${count} at ${t}: never further back than ${widestShot} m`);
      assert.ok(shot.scale <= fits + 1e-6, `${id} ${count} at ${t}: the road and its walls fit across`);
      if (lead > 11) assert.ok(shown <= widestShot + 1e-6, `${id} ${count} at ${t}: past the start hopper the limit always holds`);
      // A pack that fits is shown whole.
      if (lead - tail + 4.4 <= widestShot) assert.ok(tail >= shot.from, `${id} ${count} at ${t}: the whole pack is in`);
      frames++;
    }
    assert.ok(frames > 60, `${id} ${count}: the heat ran (${frames} frames)`);
  }
});

test('a racing phone stays with its own marble, close up, with road ahead of it', () => {
  for (const id of courseIds) {
    const {length, widthAt} = measure(id);
    const world = createHeatWorld(seededRandom(77), ids(12), id, noCutoff), own = 5;
    for (let t = 0; t < 140000; t += 700) {
      const rows = standings(world.racers, t), mine = rows.find(row => row.id === own);
      if (mine.finished) break;
      const shot = frame(rows, {length, focus:own, ...phone, widthAt});
      assert.ok(Math.abs((mine.stationMeters - shot.from) * shot.scale - phone.along * .3) < 1e-6, `${id} at ${t}: the marble sits three tenths along`);
      assert.ok(phone.along / shot.scale >= 5.2 - 1e-6, `${id} at ${t}: at least 5.2 m of road is shown`);
      // Past the wide start hopper a marble is at least 13px across on a 390px phone.
      if (mine.stationMeters > 11) assert.ok(.34 * shot.scale >= 13, `${id} at ${t}: close enough to tell the marbles apart (${shot.scale.toFixed(1)} px a metre)`);
    }
  }
});

test('the camera leaves a finished leader for the marbles still racing, and copes with an empty grid', () => {
  const {length, widthAt} = measure('switchback');
  const rows = [{id:1, stationMeters:length, finished:true}, {id:2, stationMeters:40, finished:false}, {id:3, stationMeters:38, finished:false}];
  const shot = frame(rows, {length, ...tv, widthAt});
  assert.ok(shot.from < 40 && shot.from + tv.along / shot.scale > 40, 'the picture is on the race, not on the line');
  const done = frame(rows.map(row => ({...row, stationMeters:length, finished:true})), {length, ...tv, widthAt});
  assert.ok(done.from + tv.along / done.scale >= length, 'when all are in, the line is in the picture');
  const empty = frame([], {length, ...tv, widthAt});
  assert.ok(Number.isFinite(empty.scale) && Number.isFinite(empty.from));
  // A phone whose marble is not in the heat (a spectator) watches the leaders.
  assert.deepEqual(frame(rows, {length, focus:99, ...tv, widthAt}), shot);
});

// A canvas that records what is painted and in which colours.
function recorder() {
  const calls = [];
  const state = {fillStyle:'', strokeStyle:'', font:'', lineWidth:1, globalAlpha:1};
  const gradient = {addColorStop() {}};
  return {calls, ctx:new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'measureText') return text => ({width:String(text).length * 7});
      if (key === 'createRadialGradient') return () => gradient;
      return (...args) => { calls.push({op:key, args, fill:target.fillStyle, stroke:target.strokeStyle}); };
    },
    set(target, key, value) { target[key] = value; return true; },
  })};
}

test('the painter draws what the physics has: pegs, gates as the server says, spinners, the finish and the names', () => {
  for (const id of courseIds) {
    const model = courseModel(id), {length, widthAt} = measure(id);
    const world = createHeatWorld(seededRandom(9), ids(12), id, noCutoff);
    for (const down of [false, true]) for (const t of [0, 6000, 21000, 45000]) {
      const rows = standings(world.racers, t).map(row => ({...row, name:row.name ?? 'Marble ' + row.id}));
      const box = down ? {x:0, y:0, w:390, h:560} : {x:0, y:0, w:902, h:420};
      const shot = frame(rows, {length, along:down ? box.h : box.w, across:down ? box.w : box.h, widthAt});
      const {ctx, calls} = recorder();
      drawRoad(ctx, box, model, rows, shot, {clock:t, down});
      const arcs = calls.filter(call => call.op === 'arc');
      const inShot = rows.filter(row => row.stationMeters >= shot.from - 1 && row.stationMeters <= shot.from + (down ? box.h : box.w) / shot.scale + 1);
      assert.ok(arcs.length >= inShot.length, `${id} at ${t}: every marble in the stretch is drawn`);
      assert.equal(calls.filter(call => call.op === 'save').length, calls.filter(call => call.op === 'restore').length, 'the canvas is left as it was found');
    }
  }
  // Pegs sit where the layout puts them, to the picture's scale.
  const model = courseModel('switchback'), {length} = measure('switchback'), peg = model.layout.pegs[0];
  const shot = {scale:100, from:peg.at * length - 2}, {ctx, calls} = recorder();
  drawRoad(ctx, {x:0, y:0, w:900, h:400}, model, [], shot, {});
  const radius = (peg.r ?? model.layout.pegRadius) * 100;
  assert.ok(calls.some(call => call.op === 'arc' && Math.abs(call.args[0] - 200) < 1e-6 && Math.abs(call.args[1] - (200 + peg.x * 100)) < 1e-6 && Math.abs(call.args[2] - radius) < 1e-6),
    'the first peg is drawn at its own station, offset and size');
});

test('a gate is red only while the server says it is shut', () => {
  const model = courseModel('switchback'), gate = model.dynamics.clockGates[0], shot = {scale:80, from:gate.s - 4};
  const paint = block => {
    const {ctx, calls} = recorder();
    drawRoad(ctx, {x:0, y:0, w:900, h:400}, model, [{id:0, stationMeters:gate.s - 2, lateralMeters:0, color:'#fff', gates:[{id:gate.id, block}]}], shot, {});
    return calls.filter(call => call.op === 'stroke' && call.stroke === '#ff5d6c').length;
  };
  assert.equal(paint(null), 0, 'open: no red');
  assert.ok(paint('all') >= 1, 'shut: a red bar');
  assert.ok(paint(1) >= 1 && paint(-1) >= 1, 'half shut: a red bar on the shut side');
  assert.ok(paint('all') >= paint(1), 'the whole gate is at least as red as half of it');
});

test('a bend wears its kerbs on the wall the marbles are thrown at', () => {
  const model = courseModel('switchback'), {length, widthAt} = measure('switchback');
  const corkscrew = model.layout.sectors.find(sector => sector.name === 'Corkscrew'), next = model.layout.sectors.find(sector => sector.from > corkscrew.from);
  const start = corkscrew.from * length, end = next.from * length;
  // Where the physics really puts them: the middle of the field, over whole heats.
  let sum = 0, count = 0;
  for (const seed of [1, 2]) {
    const world = createHeatWorld(seededRandom(seed), ids(12), 'switchback', noCutoff);
    for (let t = 20000; t < 45000; t += 500) for (const row of standings(world.racers, t)) if (row.stationMeters > start + 4 && row.stationMeters < end - 1) { sum += row.lateralMeters; count++; }
  }
  assert.ok(count > 50 && Math.abs(sum / count) > .3, 'the corkscrew throws them to one side');
  const thrown = Math.sign(sum), {ctx, calls} = recorder(), scale = 60;
  drawRoad(ctx, {x:0, y:0, w:600, h:400}, model, [], {scale, from:start + 6}, {});
  const half = widthAt(start + 8) / 2 * scale, kerbs = calls.filter(call => call.op === 'fillRect' && call.fill === '#ff8a3c' && Math.abs(call.args[3] - .16 * scale) < 1e-6);
  assert.ok(kerbs.length >= 8, 'kerbs all along it');
  for (const {args:[, y,, h]} of kerbs) assert.ok(Math.abs(y + h / 2 - 200 - thrown * (half - .08 * scale)) < 2, 'against the outside wall');
  assert.ok(calls.some(call => call.op === 'stroke' && call.stroke === '#6d74da'), 'arrows are painted on the road');
  const straight = recorder();
  drawRoad(straight.ctx, {x:0, y:0, w:300, h:400}, model, [], {scale:60, from:8}, {});
  assert.ok(!straight.calls.some(call => call.op === 'stroke' && call.stroke === '#6d74da'), 'a straight has none');
});

test('names: the big screen names the first three and shortens a long one; a phone marks its own marble YOU', () => {
  const model = courseModel('switchback'), shot = {scale:70, from:0};
  const rows = [
    {id:1, name:'Persephone Wyndham-Hayes', stationMeters:8, lateralMeters:0, color:'#fff'},
    {id:2, name:'Nora', stationMeters:7, lateralMeters:.4, color:'#fff'},
    {id:3, name:'Rio', stationMeters:6, lateralMeters:-.4, color:'#fff'},
    {id:4, name:'Fourth', stationMeters:5, lateralMeters:0, color:'#fff'},
  ];
  const words = options => {
    const {ctx, calls} = recorder();
    drawRoad(ctx, {x:0, y:0, w:900, h:400}, model, rows, shot, options);
    return calls.filter(call => call.op === 'fillText').map(call => call.args[0]);
  };
  const big = words({tags:3});
  assert.ok(big.includes('Nora') && big.includes('Rio'));
  assert.ok(!big.includes('Fourth'), 'only the first three are named');
  const long = big.find(word => word.startsWith('Persephone'));
  assert.ok(long.length <= tagLetters && long.endsWith('…'), `a long name is shortened: ${long}`);
  const mine = words({own:4, tags:0});
  assert.ok(mine.includes('YOU') && !mine.includes('Nora'), 'a phone labels only its own marble');
});

// The smallest page the view needs: a container, a 2D canvas and a clock the test moves.
function page(t, width, height) {
  const {ctx, calls} = recorder();
  const canvas = {dataset:{}, style:{}, className:'', width:0, height:0, getContext:() => ctx, remove() {}};
  const container = {clientWidth:width, clientHeight:height, replaceChildren() {}};
  let now = 0;
  const fakes = {document:{createElement:() => canvas}, performance:{now:() => now}, matchMedia:() => ({matches:false}), devicePixelRatio:1, innerHeight:720};
  for (const [key, value] of Object.entries(fakes)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable:true, writable:true});
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key]);
  }
  return {container, canvas, calls, tick:ms => { now += ms; }};
}

test('the mounted view eases its camera, never jumps when the leader crosses the line, and swaps course and screen kind', t => {
  const {container, canvas, tick} = page(t, 902, 420);
  const view = mountRoadView(container, 'switchback', {markerScale:1.5, clear:tvClear});
  assert.equal(view.course, 'switchback');
  const rows = [{id:1, name:'A', stationMeters:30, lateralMeters:0, color:'#fff', finished:false}, {id:2, name:'B', stationMeters:27, lateralMeters:0, color:'#fff', finished:false}];
  view.draw(rows, null, 0);
  assert.equal(canvas.dataset.view, 'across');
  const first = Number(canvas.dataset.from);
  // The pack moves on a metre in a sixtieth of a second: the picture moves with it.
  tick(16);
  view.draw(rows.map(row => ({...row, stationMeters:row.stationMeters + 1})), null, 16);
  assert.ok(Math.abs(Number(canvas.dataset.from) - (first + 1)) < .2, 'the camera keeps its place beside a moving pack');
  // The leader finishes: the followed marble changes from 31 m to 28 m in one frame, and the picture must not jump.
  const before = Number(canvas.dataset.from);
  tick(16);
  view.draw([{...rows[0], stationMeters:161, finished:true}, {...rows[1], stationMeters:28}], null, 32);
  assert.ok(Math.abs(Number(canvas.dataset.from) - before) < .5, `no jump when the leader goes: ${before} to ${canvas.dataset.from}`);
  // A phone following its own marble runs the road down a tall picture.
  container.clientWidth = 390; container.clientHeight = 560;
  const tall = page(t, 390, 560), mine = mountRoadView(tall.container, 'cascade');
  mine.draw(rows, 2, 0);
  assert.equal(tall.canvas.dataset.view, 'down');
  assert.equal(tall.canvas.dataset.course, 'cascade');
  mine.setCourse('whirlpool');
  assert.equal(tall.canvas.dataset.course, 'whirlpool');
  mine.setMarkerScale(1.5);
  assert.equal(mine.course, 'whirlpool');
  view.dispose(); mine.dispose();
});

test('no 3D code, model or scene is left on the Marble Race pages', () => {
  for (const gone of ['course.js', 'camera-fit.js', 'assets']) assert.equal(existsSync(new URL('../public/marble-preview/' + gone, import.meta.url)), false, gone);
  for (const file of readdirSync(new URL('../public/marble-preview/', import.meta.url)).filter(name => /\.(js|html|css)$/.test(name))) {
    const source = read('public/marble-preview/' + file);
    assert.doesNotMatch(source, /vendor\/three|three-addons|from 'three'|getContext\(['"]webgl|\.glb\b|mountCourse\(|camera-fit/, file);
    assert.doesNotMatch(source, /id="world"|\$\('world'\)|#world\b/, file + ' has no 3D scene element');
  }
  const room = read('public/marble-preview/room-client.js'), practice = read('public/marble-preview/preview.js');
  assert.match(room, /mountRoadView\(\$\('flat-course'\), undefined, \{clear:tvClear\}\)/);
  assert.match(room, /mountFlatCourse\(\$\('mini-map'\)/, 'the plan of the whole course stays in the corner');
  assert.match(practice, /mountRoadView\(map, heatCourseId\)/);
  assert.doesNotMatch(room + practice, /import\(['"]\.\/(course|road-view|flat-course)/, 'the race picture is not loaded late');
  // The race clock is blended between samples, so a spinner's bar is drawn where it was when the marbles were there.
  assert.match(room, /flat\.draw\(rows, current\?\.own \?\? null, clock\)/);
  assert.match(room, /if \(current\?\.phase === 'racing' && !reduced\.matches && now - sampledAt < blendTime \+ settleMs\) frame = requestAnimationFrame\(paint\);/,
    'a race is painted on every frame, and left at its last frame when the samples stop');
});
