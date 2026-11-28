import {boostGates, createHeat, gateRadius, inGate, planOpponents, standings, useBoost} from './heat.js';

const $ = selector => document.querySelector(selector);
const action = $('#action');
const call = $('#call');
const map = $('#map');
const world = $('#world');
const grid = $('#grid');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let racers = createHeat();
let phase = 'ready';
let elapsed = 0;
let since = null;
let frame;
let lastPaint = -Infinity;
let lastGrid = -Infinity;
let inBoostGate = false;
let course;
let generation = 0;

const label = (element, text) => { if (element.textContent !== text) element.textContent = text; };
const positions = racers.map(racer => {
  const row = document.createElement('li');
  row.style.setProperty('--paint', racer.color);
  row.innerHTML = '<b class="number"></b><strong></strong><small></small>';
  row.querySelector('strong').textContent = racer.name;
  grid.append(row);
  const lane = document.createElement('div');
  lane.className = 'map-lane';
  lane.innerHTML = '<i></i>';
  lane.style.setProperty('--paint', racer.color);
  $('.map-lanes').append(lane);
  return {row, lane, number: row.firstElementChild, result: row.lastElementChild};
});
for (const gate of boostGates) {
  const stripe = document.createElement('b');
  stripe.style.left = (gate - gateRadius) * 100 + '%';
  stripe.style.width = gateRadius * 200 + '%';
  $('.gates').append(stripe);
}

function restoreMap() {
  const previous = course;
  course = undefined;
  previous?.dispose();
  map.hidden = false;
}

async function chooseRenderer() {
  const version = ++generation;
  restoreMap();
  if (motion.matches) return;
  try {
    const {mountCourse} = await import('./course.js');
    if (version !== generation) return;
    const next = await mountCourse(world);
    if (version !== generation) return next.dispose();
    course = next;
    next.draw(standings(racers, elapsed));
    map.hidden = true;
  } catch {
    if (version === generation) restoreMap();
  }
}

function present() {
  const rows = standings(racers, elapsed);
  const player = rows.find(row => row.id === 0);
  const reducedProgress = value => motion.matches ? Math.floor(value * 20) / 20 : value;
  if (course) {
    try { course.draw(rows); } catch { restoreMap(); }
  }
  if (!map.hidden) {
    for (const row of rows) positions[row.id].lane.style.setProperty('--travel', reducedProgress(row.progress) * 100 + '%');
  }
  $('#needle').style.left = reducedProgress(player.progress) * 100 + '%';
  const finished = phase === 'racing' && rows.every(r => r.progress === 1);
  if (finished) {
    phase = 'finished';
    since = null;
    const place = rows.filter(row => row.finish < player.finish).length + 1;
    const shared = rows.filter(row => row.finish === player.finish).length > 1;
    label($('#standings-title'), 'Finish order');
    label($('#driver-title'), place === 1 && !shared ? 'Lagoon wins!' : 'Across the line');
    label(call, 'Lagoon ' + (shared ? 'shares ' : 'takes ') + ['first','second','third','fourth'][place - 1] + ' place in ' + (player.finish / 1000).toFixed(2) + ' seconds.');
    label(action, 'Replay heat');
    action.removeAttribute('aria-disabled');
  }
  if (phase !== 'racing' || elapsed - lastGrid >= 160) {
    lastGrid = elapsed;
    rows.forEach((r, i) => {
      const {row, number, result} = positions[r.id];
      if (grid.children[i] !== row) grid.insertBefore(row, grid.children[i] ?? null);
      label(number, String(r.progress === 1 ? rows.filter(other => other.finish < r.finish).length + 1 : i + 1));
      label(result, r.progress === 1 ? (r.finish / 1000).toFixed(2) + ' s'
        : phase === 'ready' ? r.id === 0 ? 'You' : 'CPU' : Math.floor(r.progress * 100) + '%');
    });
  }
  if (phase === 'racing' && !racers[0].boost) {
    if (player.progress === 1) {
      label(action, 'Finished');
      action.setAttribute('aria-disabled', 'true');
      label(call, 'Lagoon has finished. Waiting for the field.');
    } else if (inGate(player.progress) !== inBoostGate) {
      inBoostGate = !inBoostGate;
      label(call, inBoostGate ? 'Gold gate open. Boost now!' : 'Watch the marker for the next gold gate.');
    }
  }
}

function tick(now) {
  if (phase !== 'racing' || document.hidden) return;
  if (since !== null) elapsed += now - since;
  since = now;
  if (now - lastPaint >= (motion.matches ? 100 : 1000 / 30)) {
    lastPaint = now;
    present();
  }
  if (phase === 'racing') frame = requestAnimationFrame(tick);
}

action.addEventListener('click', () => {
  if (action.getAttribute('aria-disabled') === 'true') return;
  if (phase === 'racing') {
    const now = performance.now();
    const time = elapsed + (since === null ? 0 : now - since);
    if (!useBoost(racers[0], time)) return;
    const hit = racers[0].boost.gain > 650;
    action.setAttribute('aria-disabled', 'true');
    label(action, 'Boost used');
    label(call, hit ? 'Gate boost! Lagoon picks up speed.' : 'Boost used. Watch Lagoon to the finish.');
    return;
  }
  racers = createHeat();
  planOpponents(racers);
  phase = 'racing';
  elapsed = 0;
  since = performance.now();
  lastGrid = lastPaint = -Infinity;
  inBoostGate = false;
  label($('#standings-title'), 'Race positions');
  label($('#driver-title'), 'You race Lagoon');
  label(action, 'Boost');
  label(call, 'One boost. Time it for a gold gate.');
  present();
  frame = requestAnimationFrame(tick);
});

motion.addEventListener('change', () => { chooseRenderer(); present(); });
world.addEventListener('marble-context-lost', () => { generation++; restoreMap(); present(); });
document.addEventListener('visibilitychange', () => {
  if (phase !== 'racing') return;
  if (document.hidden) {
    cancelAnimationFrame(frame);
    if (since !== null) elapsed += performance.now() - since;
    since = null;
  } else {
    since = performance.now();
    frame = requestAnimationFrame(tick);
  }
});
window.addEventListener('pagehide', () => { generation++; cancelAnimationFrame(frame); restoreMap(); });
window.addEventListener('pageshow', event => { if (event.persisted) chooseRenderer(); });
present();
chooseRenderer();
