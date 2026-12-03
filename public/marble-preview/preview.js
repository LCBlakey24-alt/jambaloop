import {boostGates, createHeat, gateRadius, hazards, inGate, jumpWindowMs, marbles, planOpponents, practiceFieldIds, sectors, standings, useBoost, useJump} from './heat.js';
import {mountFlatCourse} from './flat-course.js';
import {prepareMarbleScreen} from './screen.js';

prepareMarbleScreen();

const $ = selector => document.querySelector(selector);
const map = $('#map');
const flatCourse = mountFlatCourse(map);
const world = $('#world');
const grid = $('#grid');
const picker = $('#ball-picker');
const status = $('#race-status');
const cue = $('#cue');
const finish = $('#finish');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const phoneCamera = matchMedia('(max-width:680px), (pointer:coarse) and (max-height:550px)');
const pageSize = 4;
let skinPage = 0;
const ordinal = ['first', 'second', 'third', 'fourth'];
const positions = new Map();
let playerId = marbles[0].id;
let racers;
let phase = 'ready';
let elapsed = 0;
let since = null;
let frame;
let lastPaint = -Infinity;
let lastGrid = -Infinity;
let receiptUntil = 0;
let lastHazardId;
let lastBumpTime = -Infinity;
let course;
let generation = 0;

function label(element, text) {
  if (element.textContent !== text) element.textContent = text;
}
const timeText = ms => (ms / 1000).toFixed(2) + ' s';
function clockText(ms) {
  const tenths = Math.floor(ms / 100);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2,'0') + '.' + tenths % 10;
}
if (['http:', 'https:'].includes(location.protocol)) $('#room-link').hidden = false;
else $('#home-link').removeAttribute('href');

for (const gate of boostGates) {
  const stripe = document.createElement('b');
  stripe.style.left = (gate - gateRadius) * 100 + '%';
  stripe.style.width = gateRadius * 200 + '%';
  $('.gates').append(stripe);
}
for (const hazard of hazards) {
  const stripe = document.createElement('s');
  stripe.style.left = hazard.at * 100 + '%';
  $('.gates').append(stripe);
}

for (const marble of marbles) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.ball = marble.id;
  button.style.setProperty('--paint', marble.color);
  button.innerHTML = '<span class="ball" aria-hidden="true"></span><span></span>';
  button.dataset.pattern = marble.pattern;
  button.firstElementChild.textContent = marble.mark;
  button.lastElementChild.textContent = marble.name;
  picker.append(button);

  const row = document.createElement('li');
  row.style.setProperty('--paint',marble.color);
  row.innerHTML = '<b class="number"></b><strong></strong><small></small>';
  row.querySelector('strong').textContent = marble.name;
  positions.set(marble.id,{button,row,rank:row.firstElementChild,result:row.lastElementChild});
}

function restoreMap() {
  const previous = course;
  course = undefined;
  previous?.dispose();
  map.hidden = false;
}
async function chooseRenderer() {
  const version = ++generation;
  const view = phoneCamera.matches ? 'pov' : 'tv';
  world.dataset.view = view;
  restoreMap();
  if (motion.matches) return;
  try {
    const {mountCourse} = await import('./course.js');
    if (version !== generation) return;
    const next = await mountCourse(world,{view,marbleId:playerId});
    if (version !== generation) return next.dispose();
    course = next;
    next.draw(standings(racers, elapsed),playerId);
    map.hidden = true;
  } catch {
    if (version === generation) restoreMap();
  }
}

function setPhase(next) {
  phase = next;
  document.body.dataset.phase = phase;
  $('#start').hidden = picker.hidden = $('#picker-pages').hidden = phase !== 'ready';
  $('#charge-note').hidden = phase === 'ready';
  $('#controls').hidden = phase !== 'racing';
  $('#rematch').hidden = phase !== 'finished';
  label($('#standings-title'),phase === 'ready' ? 'Starting grid' : phase === 'racing' ? 'Race positions' : 'Finish order');
}
function showSkinPage(index) {
  const total = Math.ceil(marbles.length / pageSize);
  skinPage = (index + total) % total;
  marbles.forEach((marble, i) => { positions.get(marble.id).button.hidden = Math.floor(i / pageSize) !== skinPage; });
  label($('#skin-page'), (skinPage + 1) + ' / ' + total);
}
function prepareField(id) {
  racers = createHeat(Math.random, practiceFieldIds(id));
  const active = new Set(racers.map(racer => racer.id));
  for (const [key,view] of positions) {
    if (!active.has(key)) view.row.remove();
  }
  lastGrid = -Infinity;
}
function selectMarble(id) {
  playerId = id;
  world.dataset.marbleId = id;
  const mine = marbles.find(marble => marble.id === id);
  document.documentElement.style.setProperty('--selected',mine.color);
  for (const [key, {button,row}] of positions) {
    button.setAttribute('aria-pressed',String(key === id));
    row.dataset.player = String(key === id);
  }
}
function showCue(kind, message) {
  if (cue.dataset.kind !== kind) cue.dataset.kind = kind;
  label(cue.querySelector('span'),message);
}
function receipt(message, duration = 2300) {
  receiptUntil = elapsed + duration;
  label(status,message);
}

function control(button, word, left, canAct) {
  const disabled = !canAct || left === 0;
  if (button.disabled !== disabled) button.disabled = disabled;
  const text = String(left);
  if (button.dataset.remaining !== text || !button.hasAttribute('aria-label')) {
    button.dataset.remaining = text;
    button.setAttribute('aria-label', word + ', ' + left + ' remaining');
    label(button.querySelector('b'),text);
  }
}

function coaching(player) {
  const hazard = player.nextHazard;
  if (player.finished) return showCue('finish','Across the line');
  if (hazard && hazard.etaMs >= jumpWindowMs.min && hazard.etaMs <= jumpWindowMs.max && player.canJump) {
    return showCue('jump','Jump now · ' + hazard.name);
  }
  if (hazard && hazard.etaMs >= 0 && hazard.etaMs <= 3300) {
    return showCue('approach', hazard.name + (player.jumpsLeft ? ' ahead' : ' · no jumps left'));
  }
  if (inGate(player.progress) && player.canBoost) return showCue('gate','Gold gate · boost now');
  showCue('sector', 'Ahead · ' + (hazard?.name ?? 'finish line'));
}

function present() {
  const rows = standings(racers,elapsed);
  const player = rows.find(row => row.id === playerId);
  if (course) {
    try { course.draw(rows,playerId); } catch { restoreMap(); }
  }
  if (!map.hidden) flatCourse.draw(rows,playerId,elapsed);
  $('#needle').style.left = player.progress * 100 + '%';
  label($('#clock'),clockText(phase === 'finished' || rows.every(row => row.finished) ? rows.at(-1).finish : elapsed));
  label($('#sector-name'),phase === 'ready' ? 'Starting grid' : player.finished ? 'Finish line' : player.sector?.name ?? sectors[0].name);
  if (phase === 'racing') {
    const completed = rows.filter(row => row.finished);
    if (completed.length && finish.hidden) {
      const names = completed.filter(row => row.finish === completed[0].finish).map(row => row.name);
      finish.textContent = names.length === 1 ? `${names[0]} wins · ${timeText(completed[0].finish)}` : `${names.join(' & ')} tie for first · ${timeText(completed[0].finish)}`;
      finish.hidden = false;
    }
    coaching(player);
    const bump = player.lastCollision;
    if (bump?.type === 'marble' && bump.impulse >= .15 && bump.timeMs > lastBumpTime && elapsed-bump.timeMs < 600) {
      lastBumpTime = bump.timeMs;
      if (elapsed >= receiptUntil) {
        const rival = rows.find(row => row.id === bump.otherId);
        if (rival) receipt(player.name + ' bumped ' + rival.name + '.',1500);
      }
    }
    if (player.lastHazard && player.lastHazard.id !== lastHazardId) {
      lastHazardId = player.lastHazard.id;
      status.dataset.lastOutcome = player.lastHazard.outcome;
      status.dataset.lastHazard = lastHazardId;
      const {outcome,name} = player.lastHazard;
      const messages = {cleared:`${player.name} cleared ${name}!`, avoided:`${player.name} skirted ${name}.`, hit:`${player.name} hit ${name} and lost speed.`};
      receipt(messages[outcome] ?? `${player.name} passed ${name}.`,3100);
    }
    if (completed.length === rows.length) {
      setPhase('finished');
      since = null;
      const place = rows.filter(row => row.finish < player.finish).length;
      const shared = rows.some(row => row.id !== player.id && row.finish === player.finish);
      label($('#driver-title'),player.name + ' · ' + ordinal[place] + ' place');
      label(status,player.name + (shared ? ' shares ' : ' takes ') + ordinal[place] + ' place in ' + timeText(player.finish) + '.');
      label($('#charge-note'),'Chequered flag');
      $('#rematch').focus({preventScroll:true});
    } else if (elapsed >= receiptUntil) {
      label(status, player.finished ? player.name + ' has finished. The remaining marbles are still racing.' : 'Gold gates amplify a boost. Save jumps for the obstacles ahead.');
    }
  }
  control($('#boost'),'Boost',player.boostsLeft,phase === 'racing' && player.canBoost);
  control($('#jump'),'Jump',player.jumpsLeft,phase === 'racing' && player.canJump);
  if (phase !== 'racing' || elapsed - lastGrid >= 160) {
    lastGrid = elapsed;
    rows.forEach((row,index) => {
      const view = positions.get(row.id);
      if (grid.children[index] !== view.row) grid.insertBefore(view.row,grid.children[index] ?? null);
      const place = row.finished ? rows.filter(other => other.finished && other.finish < row.finish).length + 1 : index + 1;
      view.row.classList.toggle('heat-winner', Boolean(row.finished && place === 1));
      label(view.rank,String(place));
      label(view.result, row.finished ? timeText(row.finish) : phase === 'ready' ? row.id === playerId ? 'You' : 'CPU' : Math.floor(row.progress*100) + '%');
    });
  }
}

function tick(now) {
  if (phase !== 'racing' || document.hidden) return;
  if (since !== null) elapsed += Math.max(0, now - since);
  since = now;
  if (now - lastPaint >= (motion.matches ? 100 : 1000/30)) {
    lastPaint = now;
    present();
  }
  if (phase === 'racing') frame = requestAnimationFrame(tick);
}
function drive(action) {
  if (phase !== 'racing' || document.hidden) return;
  const time = performance.now();
  if (since !== null) elapsed += Math.max(0,time - since);
  since = time;
  const racer = racers.find(entry => entry.id === playerId);
  const row = standings(racers,elapsed).find(entry => entry.id === playerId);
  const okay = action === 'boost' ? useBoost(racer,elapsed) : useJump(racer,elapsed);
  if (!okay) return;
  if (action === 'boost') receipt(inGate(row.progress) ? racer.name + ' caught a gate boost!' : racer.name + ' boosted!');
  else receipt(racer.name + ' jumps!');
  present();
}
function startingGrid() {
  prepareField(playerId);
  showSkinPage(Math.floor(marbles.findIndex(marble => marble.id === playerId) / pageSize));
  elapsed = 0; since = null; receiptUntil = 0; lastGrid = -Infinity; lastHazardId = undefined; lastBumpTime = -Infinity;
  delete status.dataset.lastHazard;
  delete status.dataset.lastOutcome;
  setPhase('ready');
  selectMarble(playerId);
  finish.hidden = true;
  finish.textContent = '';
  label($('#driver-title'),'Choose your marble');
  label(status,'Three boosts, three jumps. Boost on gold gates. Jump just before obstacles.');
  showCue('ready','Choose your marble');
  present();
}
picker.addEventListener('click',event => {
  const choice = event.target.closest('button[data-ball]');
  if (!choice || phase !== 'ready') return;
  const id = Number(choice.dataset.ball);
  if (id === playerId) return;
  prepareField(id);
  selectMarble(id);
  present();
});
$('#skin-prev').addEventListener('click',() => showSkinPage(skinPage - 1));
$('#skin-next').addEventListener('click',() => showSkinPage(skinPage + 1));
$('#start').addEventListener('click',() => {
  if (phase !== 'ready') return;
  planOpponents(racers,Math.random,[playerId]);
  setPhase('racing');
  const mine = racers.find(row => row.id === playerId);
  label($('#driver-title'),'You race ' + mine.name);
  label($('#charge-note'),'3 rivals');
  elapsed = 0; since = performance.now(); lastPaint = lastGrid = -Infinity;
  receipt('Race on! Watch for the first gold gate.',2000);
  present();
  $('#boost').focus({preventScroll:true});
  frame = requestAnimationFrame(tick);
});
$('#boost').addEventListener('click',() => drive('boost'));
$('#jump').addEventListener('click',() => drive('jump'));
$('#rematch').addEventListener('click',() => { startingGrid(); positions.get(playerId).button.focus({preventScroll:true}); });
for (const preference of [phoneCamera,motion]) {
  preference.addEventListener('change',() => { chooseRenderer(); present(); });
}
world.addEventListener('marble-context-lost',() => { generation++; restoreMap(); present(); });
document.addEventListener('visibilitychange',() => {
  if (phase !== 'racing') return;
  if (document.hidden) {
    cancelAnimationFrame(frame);
    if (since !== null) elapsed += Math.max(0,performance.now() - since);
    since = null;
  } else {
    since = performance.now();
    frame = requestAnimationFrame(tick);
  }
});
window.addEventListener('pagehide',() => { generation++; cancelAnimationFrame(frame); restoreMap(); });
window.addEventListener('pageshow',event => {
  if (!event.persisted) return;
  chooseRenderer();
  if (phase === 'racing') { cancelAnimationFrame(frame); since = performance.now(); frame = requestAnimationFrame(tick); }
});
startingGrid();
chooseRenderer();
