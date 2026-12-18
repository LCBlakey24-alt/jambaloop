// Wrestler rig prototype: the page. Plays the move library on a loop or by buttons, with an optional pixel filter,
// a skeleton overlay, slow motion and reduced motion (key poses only). PROTOTYPE ONLY: not linked from the site.
import {MOVES, makeBody, solvePair, posesAt, blendPose, effectsAt, bonePoint} from './rig.js';
import {LOOKS} from './looks.js';
import {drawArena, drawBody, drawBones, drawSideRopes, drawImpact, drawPart, makeView, toCanvas, ROPE_X, PART_TYPES} from './draw.js';

const params = new URLSearchParams(location.search);
const BODIES = {goliath:makeBody(LOOKS['glitter-goliath']), nightjar:makeBody(LOOKS['neon-nightjar'])};
const SIDE = {goliath:-1, nightjar:1};
const OTHER = {goliath:'nightjar', nightjar:'goliath'};
const BLEND = .25;
const FLUSH = params.get('flush') === '1';
const BAKE = params.get('baked') !== '0'; // ?baked=0 draws every part's paths live each frame, for comparison
const FONT = '"Arial Black", Impact, "Segoe UI Black", sans-serif';

const FULL = [
  {m:'walkin', atk:'goliath'},
  {m:'idle', atk:'goliath', to:1.4},
  {m:'punch', atk:'goliath'},
  {m:'kick', atk:'nightjar'},
  {m:'idle', atk:'goliath', to:1.4},
  {m:'clothesline', atk:'goliath'},
  {m:'dropkick', atk:'nightjar'},
  {m:'bodyslam', atk:'goliath'},
  {m:'suplex', atk:'goliath', to:'down'},
  {m:'pin', atk:'goliath', from:'down'},
  {m:'victory', atk:'goliath'},
];

// ---------- state ----------
const state = {
  list:null, T:0, speed:1, playing:true, pixel:params.get('pixel') === '1', bones:params.get('bones') === '1',
  reduced:params.get('motion') === 'reduce' || (params.get('motion') !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches),
  attacker:params.get('atk') === 'nightjar' ? 'nightjar' : 'goliath', freeze:params.has('t') ? Number(params.get('t')) : null,
  lastPoses:null, fullLoop:true,
};

function buildList(items, fromPoses = null) {
  let start = 0;
  const segs = items.map(item => {
    const move = MOVES[item.m];
    const from = item.from === 'down' ? move.fromDown : item.from ?? 0;
    const to = item.to === 'down' ? move.downAt : item.to ?? (move.loop ? Infinity : move.duration);
    const seg = {...item, move, from, to, start, len:to - from};
    start += seg.len;
    return seg;
  });
  return {segs, total:start, fromPoses};
}

function posesById(seg, t) {
  const p = posesAt(seg.move, t);
  return {[seg.atk]:p.atk, [OTHER[seg.atk]]:p.def};
}

/** Everything about one moment of the playlist: pure function of (list, T). */
function momentAt(list, T) {
  let i = list.segs.findIndex(s => T < s.start + s.len);
  if (i < 0) i = list.segs.length - 1;
  const seg = list.segs[i];
  const t = Math.min(seg.to, seg.from + (T - seg.start));
  let byId = posesById(seg, t);
  const into = T - seg.start;
  const prev = i > 0 ? posesById(list.segs[i - 1], list.segs[i - 1].to) : list.fromPoses;
  if (prev && into < BLEND) {
    const u = into / BLEND, e = u * u * (3 - 2 * u);
    byId = {goliath:blendPose(prev.goliath, byId.goliath, e), nightjar:blendPose(prev.nightjar, byId.nightjar, e)};
  }
  return {seg, t, byId};
}

function solveMoment(seg, byId) {
  const atk = seg.atk, def = OTHER[atk];
  const cast = {atk:{body:BODIES[atk], side:SIDE[atk]}, def:{body:BODIES[def], side:SIDE[def]}};
  return solvePair(cast, {atk:byId[atk], def:byId[def]});
}

// Reduced motion: each move becomes its three key stills (Before, The hit, After), held without tweening.
const STILL_HOLD = 1.6, STILL_LABELS = ['Before', 'The hit', 'After'];
function stillAt(list, T) {
  const stills = [];
  for (const seg of list.segs) seg.move.keys.forEach((k, j) => { if (k >= seg.from && k <= seg.to) stills.push({seg, t:k, label:seg.move.keyLabels?.[j] || STILL_LABELS[j] || ''}); });
  const i = Math.min(stills.length - 1, Math.floor(T / STILL_HOLD));
  return {...stills[i], count:stills.length, total:stills.length * STILL_HOLD};
}

// ---------- canvas ----------
const display = document.getElementById('ring');
const dctx = display.getContext('2d');
const scene = document.createElement('canvas');
const sctx = scene.getContext('2d');
let arena = null, arenaKey = '';

function sizeCanvas() {
  const dpr = Number(params.get('dpr')) || Math.min(1.5, devicePixelRatio || 1);
  const w = Math.round(display.clientWidth * dpr) || 960;
  const h = Math.round(w * 9 / 16);
  if (display.width !== w || display.height !== h) { display.width = w; display.height = h; }
}

function sceneTarget() {
  if (!state.pixel) return {ctx:dctx, canvas:display};
  if (scene.width !== 320) { scene.width = 320; scene.height = 180; }
  return {ctx:sctx, canvas:scene};
}

function ensureArena(width, height) {
  const key = width + 'x' + height;
  if (arenaKey === key) return arena;
  arena = document.createElement('canvas'); arena.width = width; arena.height = height;
  drawArena(arena.getContext('2d'), width, height);
  arenaKey = key;
  return arena;
}

function capeAngleFor(list, T, solved, who) {
  const body = solved.goliath;
  if (!body) return 180;
  const dt = .07;
  const before = momentAt(list, Math.max(0, T - dt));
  const prev = solveMoment(before.seg, before.byId);
  const prevBody = prev[before.seg.atk === who ? 'atk' : 'def'];
  const now = body.bones.spine, was = prevBody.bones.spine;
  const vx = ((now.x1 - was.x1) / dt);
  const swing = Math.max(-75, Math.min(75, vx * .16));
  const lean = ((now.a + 180) % 360 + 360) % 360 - 180;
  return 180 + lean * .3 + swing;
}

// ---------- one frame ----------
function render(list, T) {
  sizeCanvas();
  const {ctx, canvas} = sceneTarget();
  let seg, t, byId, still = null;
  if (state.reduced) {
    still = stillAt(list, T);
    seg = still.seg; t = still.t; byId = posesById(seg, t);
  } else ({seg, t, byId} = momentAt(list, T));
  const solved = solveMoment(seg, byId);
  const fx = effectsAt(seg.move, t, {reduced:state.reduced});
  const view = makeView(canvas.width, canvas.height, {shakeX:fx.shakeX, shakeY:fx.shakeY});
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0624'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(ensureArena(canvas.width, canvas.height), Math.round(fx.shakeX * view.k), Math.round(fx.shakeY * view.k));
  // Ropes bow when a wrestler backs into them.
  const pushes = [];
  for (const role of ['atk', 'def']) {
    const b = solved[role].bones.spine;
    const reach = Math.abs(b.x0) + 30 - ROPE_X;
    if (reach > 0) pushes.push({side:Math.sign(b.x0), amount:Math.min(40, reach * 1.4 + fx.ropes * 10)});
  }
  drawSideRopes(ctx, view, pushes);
  const byWho = {[seg.atk]:solved.atk, [OTHER[seg.atk]]:solved.def};
  const order = [solved.def, solved.atk].sort((a, b) => (a.pose.z || 0) - (b.pose.z || 0));
  for (const body of order) {
    const capeAngle = body.body.cape ? (state.reduced ? 180 : capeAngleFor(list, T, byWho, body.role === 'atk' ? seg.atk : OTHER[seg.atk])) : 180;
    drawBody(ctx, view, body, {capeAngle, pixel:state.pixel, bake:BAKE});
  }
  if (state.bones) for (const body of order) drawBones(ctx, view, body);
  // Impacts: a burst where the blow landed (or dust where a body hit the mat).
  const words = [];
  for (const e of fx.impacts) {
    const at = solveMoment(seg, posesById(seg, e.t));
    const point = bonePoint(at, e.who, e.bone, e.dust ? .5 : 1);
    if (e.dust) point[1] = 0;
    if (state.reduced && Math.abs(t - e.t) > .08) continue;
    drawImpact(ctx, view, point, e.age, e.power, {reduced:state.reduced, dust:e.dust});
    if (e.word) words.push({word:e.word, point, age:e.age});
  }
  if (fx.flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${fx.flash})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  if (state.pixel) {
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.imageSmoothingEnabled = false;
    dctx.drawImage(scene, 0, 0, display.width, display.height);
  }
  overlay(seg, t, fx, words, still, makeView(display.width, display.height, {shakeX:fx.shakeX, shakeY:fx.shakeY}));
  return byId;
}

function textPop(ctx, text, x, y, size, fill, age = 1) {
  const pop = state.reduced ? 1 : age < .12 ? .6 + age / .12 * .55 : Math.max(1, 1.15 - (age - .12) * .6);
  ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = `400 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .2; ctx.strokeStyle = '#22172e'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0); ctx.restore();
}

function overlay(seg, t, fx, words, still, view) {
  const ctx = dctx, k = view.k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const atkLook = BODIES[seg.atk];
  // Caption.
  const caption = seg.move.id === 'idle' ? 'Sizing each other up' : seg.move.id === 'walkin' ? 'Here come the wrestlers' : `${atkLook.name.toUpperCase()} · ${seg.move.name}`;
  ctx.font = `400 ${22 * k}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(caption).width + 40 * k;
  ctx.fillStyle = 'rgba(13,6,36,.78)'; ctx.beginPath(); ctx.roundRect(480 * k - w / 2, 18 * k, w, 40 * k, 20 * k); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillText(caption, 480 * k, 39 * k);
  if (still) {
    ctx.font = `400 ${15 * k}px ${FONT}`; ctx.fillStyle = '#ffd23f';
    ctx.fillText(`Reduced motion · ${still.label}`, 480 * k, 72 * k);
  }
  // Name plates.
  for (const id of ['goliath', 'nightjar']) {
    const look = BODIES[id], left = SIDE[id] < 0;
    const x = left ? 20 * k : 940 * k - 230 * k, y = 470 * k;
    ctx.fillStyle = look.plate; ctx.beginPath(); ctx.roundRect(x, y, 230 * k, 52 * k, 10 * k); ctx.fill();
    ctx.lineWidth = 3 * k; ctx.strokeStyle = '#22172e'; ctx.stroke();
    ctx.fillStyle = look.accent; ctx.fillRect(x + 10 * k, y + 34 * k, 210 * k, 4 * k);
    ctx.textAlign = 'left'; ctx.font = `400 ${17 * k}px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 4 * k; ctx.strokeText(look.name.toUpperCase(), x + 12 * k, y + 18 * k); ctx.fillText(look.name.toUpperCase(), x + 12 * k, y + 18 * k);
    ctx.font = `600 ${12 * k}px system-ui, sans-serif`; ctx.fillStyle = '#ffffff'; ctx.fillText(look.style, x + 12 * k, y + 46 * k);
  }
  for (const {word, point, age} of words) {
    if (!state.reduced && age > .7) continue;
    const [x, y] = toCanvas(view, point[0], point[1] + 40);
    textPop(ctx, word, x, y, 40 * k, '#ffd23f', age);
  }
  if (fx.count && !(fx.count === 3 && fx.countAge > 1.6)) textPop(ctx, String(fx.count), 480 * k, 160 * k, 110 * k, fx.count === 3 ? '#ff3b30' : '#ffffff', fx.countAge);
  if (fx.bell) textPop(ctx, 'DING DING DING!', 480 * k, 250 * k, 34 * k, '#ffd23f', 1);
  if (fx.winner) textPop(ctx, `${atkLook.name.toUpperCase()} WINS!`, 480 * k, 110 * k, 46 * k, atkLook.accent, Math.min(1, t));
}

// ---------- parts sheet ----------
function renderParts() {
  sizeCanvas();
  const ctx = dctx, k = display.width / 960;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#efe8fb'; ctx.fillRect(0, 0, display.width, display.height);
  const BONE_FOR = {head:'head', spine:'spine', pelvis:'pelvis', uArm:'uArmF', fArm:'fArmF', hand:'handF', thigh:'thighF', shin:'shinF', foot:'footF'};
  ['goliath', 'nightjar'].forEach((id, row) => {
    const look = BODIES[id];
    const top = row * 262 * k;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#22172e'; ctx.font = `400 ${17 * k}px ${FONT}`;
    ctx.fillText(`${look.name.toUpperCase()}  ·  scale ${look.scale}  ·  girth ${look.girth}`, 16 * k, top + 28 * k);
    const parts = [...PART_TYPES, ...(look.cape ? ['cape'] : [])];
    parts.forEach((part, i) => {
      const up = ['head', 'spine', 'pelvis'].includes(part);
      const cellX = (52 + i * 88) * k;
      const pivotY = top + (up ? 196 : part === 'foot' ? 120 : 70) * k;
      const view = {S:1.25 * k, k, ox:cellX, oy:pivotY};
      const len = BONE_FOR[part] ? look.lengths[BONE_FOR[part]] : 92 * look.scale;
      drawPart(ctx, view, look, part, part === 'foot' ? -6 : 0, 0, up ? 0 : part === 'foot' ? 90 : 180, len);
      ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(cellX + (part === 'foot' ? -7.5 * k : 0), pivotY, 4.5 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22172e'; ctx.textAlign = 'center'; ctx.font = `600 ${13 * k}px system-ui, sans-serif`;
      ctx.fillText(part, cellX, top + 240 * k);
    });
  });
  ctx.fillStyle = '#7a1f3d'; ctx.font = `600 ${13 * k}px system-ui, sans-serif`; ctx.textAlign = 'left';
  ctx.fillText('Red dot = the joint each part turns about. Every part is drawn in code from the wrestler\'s colours; nothing is an image file.', 16 * k, 530 * k);
}

// ---------- loop and stats ----------
const stats = {draw:[], gap:[], last:0};
const push = (arr, v) => { arr.push(v); if (arr.length > 600) arr.shift(); };
const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
window.rigStats = () => ({frames:stats.draw.length, drawAvg:stats.draw.reduce((a, b) => a + b, 0) / Math.max(1, stats.draw.length),
  drawP95:pct(stats.draw, .95), drawMax:Math.max(0, ...stats.draw), gapAvg:stats.gap.reduce((a, b) => a + b, 0) / Math.max(1, stats.gap.length),
  gapP95:pct(stats.gap, .95), width:display.width, height:display.height, pixel:state.pixel});
window.rigResetStats = () => { stats.draw.length = 0; stats.gap.length = 0; stats.last = 0; };

const hud = document.getElementById('hud');
let lastHud = 0;
function frame(now) {
  if (stats.last) push(stats.gap, now - stats.last);
  const dt = stats.last ? Math.min(.1, (now - stats.last) / 1000) : 0;
  stats.last = now;
  if (state.playing && state.freeze === null) state.T += dt * state.speed;
  const list = state.list;
  const total = state.reduced ? stillAt(list, 0).total : list.total;
  if (state.T >= total) {
    if (state.fullLoop) state.T = 0;
    else { setList([{m:'idle', atk:state.attacker}], state.lastPoses); }
  }
  const t0 = performance.now();
  if (params.get('scene') === 'parts') renderParts();
  else state.lastPoses = render(state.list, state.freeze ?? state.T);
  // ?flush=1 reads one pixel back, which makes the browser finish drawing the canvas inside the timed part, so the
  // "draw" figure includes rasterising (otherwise that happens later and only shows as a lower frame rate).
  if (FLUSH) dctx.getImageData(0, 0, 1, 1);
  push(stats.draw, performance.now() - t0);
  if (hud && now - lastHud > 500) {
    lastHud = now;
    const s = window.rigStats();
    hud.textContent = `draw ${s.drawAvg.toFixed(2)} ms (p95 ${s.drawP95.toFixed(2)}) · ${s.gapAvg ? (1000 / s.gapAvg).toFixed(0) : '–'} fps · ${s.width}×${s.height}${state.pixel ? ' → 320×180 pixel' : ''}`;
  }
  requestAnimationFrame(frame);
}

function setList(items, fromPoses = null, loop = false) {
  state.list = buildList(items, fromPoses);
  state.T = 0;
  state.fullLoop = loop;
}

// ---------- controls ----------
const MOVE_BUTTONS = [['idle', 'Idle'], ['walkin', 'Walk in'], ['punch', 'Punch'], ['kick', 'Big boot'], ['clothesline', 'Running lariat'],
  ['dropkick', 'Dropkick'], ['bodyslam', 'Body slam'], ['suplex', 'Suplex'], ['pin', 'Pin 1-2-3'], ['victory', 'Victory']];
const bar = document.getElementById('moves');
const full = document.createElement('button'); full.textContent = 'Full match (loop)'; full.className = 'primary';
full.onclick = () => setList(FULL, state.lastPoses, true);
bar.append(full);
for (const [id, label] of MOVE_BUTTONS) {
  const b = document.createElement('button'); b.textContent = label;
  b.onclick = () => {
    const items = id === 'pin' ? [{m:'pin', atk:state.attacker}, {m:'victory', atk:state.attacker}] : [{m:id, atk:state.attacker}];
    setList(items, state.lastPoses, false);
  };
  bar.append(b);
}
const toggle = (id, key, after) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.checked = state[key];
  el.onchange = () => { state[key] = el.checked; state.T = 0; after?.(); };
};
toggle('pixel', 'pixel');
toggle('bones', 'bones');
toggle('reduced', 'reduced');
const atkSel = document.getElementById('attacker');
if (atkSel) { atkSel.value = state.attacker; atkSel.onchange = () => { state.attacker = atkSel.value; }; }
const slow = document.getElementById('slow');
if (slow) slow.onchange = () => { state.speed = slow.checked ? .25 : 1; };
if (params.has('clean')) document.body.classList.add('clean');

// Start: a single move from the URL, or the full match.
const startMove = params.get('move');
if (startMove && MOVES[startMove]) setList([{m:startMove, atk:state.attacker}], null, true);
else setList(FULL, null, true);

// Test hooks for the capture script: draw any frame exactly, and build frame strips.
window.rig = {
  moves:Object.keys(MOVES),
  frameAt(moveId, t, atk = 'goliath', opts = {}) {
    Object.assign(state, opts);
    const list = buildList([{m:moveId, atk}]);
    state.lastPoses = render(list, t);
  },
  strip(moveId, times, atk = 'goliath', {cols = 3, tileW = 384, pixel = false, quality = .86} = {}) {
    const keep = {pixel:state.pixel, reduced:state.reduced};
    state.pixel = pixel; state.reduced = false;
    const tileH = Math.round(tileW * 9 / 16), rows = Math.ceil(times.length / cols);
    const out = document.createElement('canvas'); out.width = tileW * cols; out.height = tileH * rows;
    const octx = out.getContext('2d');
    const prevW = display.style.width;
    display.style.width = tileW + 'px';
    times.forEach((t, i) => {
      const list = buildList([{m:moveId, atk}]);
      render(list, t);
      octx.imageSmoothingEnabled = !pixel;
      octx.drawImage(display, (i % cols) * tileW, Math.floor(i / cols) * tileH, tileW, tileH);
      octx.fillStyle = 'rgba(13,6,36,.8)'; octx.fillRect((i % cols) * tileW + 6, Math.floor(i / cols) * tileH + tileH - 26, 64, 20);
      octx.fillStyle = '#fff'; octx.font = '600 13px system-ui, sans-serif'; octx.fillText(`t ${t.toFixed(2)} s`, (i % cols) * tileW + 12, Math.floor(i / cols) * tileH + tileH - 11);
    });
    display.style.width = prevW;
    Object.assign(state, keep);
    return out.toDataURL('image/jpeg', quality);
  },
  pause() { state.playing = false; },
  play() { state.playing = true; },
};
requestAnimationFrame(frame);
