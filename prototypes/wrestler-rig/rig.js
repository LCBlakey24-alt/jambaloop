// Wrestler rig prototype (17 December 2026): a cut-out ("paper doll") skeleton for Turnbuckle Tussle's Main Event.
// PROTOTYPE ONLY. Nothing in the game loads this file. Feasibility note: docs/WRESTLER_RIG_PROTOTYPE_2026-12-17.md.
//
// Pure module, no DOM: a bone hierarchy, a pose solver (forward kinematics, a ground solver that keeps the lowest
// part on the mat, and an "attach" step that drives one wrestler's root from a bone of the other for paired moves
// such as a body slam), eased keyframes, and the move library. Every result is a pure function of (move, time), so
// any frame can be drawn again exactly and the solver is the same on every device. Bones never change length:
// poses only rotate joints, and squash is a draw-time effect in the renderer, not part of the skeleton.
//
// Conventions. Rig units, y up, the mat at y = 0. Angles in degrees, measured clockwise from straight up, so for a
// wrestler facing right 0 is up, 90 points forward, 180 points down. Poses are authored for a wrestler facing their
// opponent; the solver mirrors them for the wrestler on the right. A pose's x is how far that wrestler has moved
// from their home spot towards the centre.

/** The skeleton. `at` is how far along the parent the joint sits (0 = parent's start, 1 = its end). */
export const BONES = Object.freeze([
  {id:'pelvis', parent:null, at:0, len:16, r:15},
  {id:'spine', parent:'pelvis', at:1, len:46, r:18},
  {id:'head', parent:'spine', at:1, len:32, r:14},
  {id:'uArmB', parent:'spine', at:.94, len:36, r:8},
  {id:'fArmB', parent:'uArmB', at:1, len:34, r:7},
  {id:'handB', parent:'fArmB', at:1, len:12, r:7},
  {id:'thighB', parent:'pelvis', at:0, len:44, r:11},
  {id:'shinB', parent:'thighB', at:1, len:44, r:9},
  {id:'footB', parent:'shinB', at:1, len:18, r:5},
  {id:'thighF', parent:'pelvis', at:0, len:44, r:11},
  {id:'shinF', parent:'thighF', at:1, len:44, r:9},
  {id:'footF', parent:'shinF', at:1, len:18, r:5},
  {id:'uArmF', parent:'spine', at:.94, len:36, r:8},
  {id:'fArmF', parent:'uArmF', at:1, len:34, r:7},
  {id:'handF', parent:'fArmF', at:1, len:12, r:7},
].map(Object.freeze));
export const BONE_IDS = Object.freeze(BONES.map(b => b.id));
const BONE = Object.fromEntries(BONES.map(b => [b.id, b]));
const JOINTS = BONE_IDS.filter(id => id !== 'pelvis');

/** Pose channels. Joint channels are relative to the parent bone; `rot` is the pelvis's own angle. */
export const STANCE = Object.freeze({
  x:0, y:0, rot:0, ground:1, z:0, sq:0, footLock:1,
  attachW:0, ax:0, ay:0, arot:0, abone:'spine',
  spine:8, head:-6,
  uArmF:150, fArmF:-135, handF:-10, uArmB:165, fArmB:-140, handB:-10,
  thighF:165, shinF:18, footF:-90, thighB:195, shinB:12, footB:-90,
});
const NUMERIC = Object.keys(STANCE).filter(k => typeof STANCE[k] === 'number');

// ---------- easing ----------
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const EASE = Object.freeze({
  linear:u => u,
  in:u => u * u * u,
  out:u => 1 - (1 - u) ** 3,
  inOut:u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2,
  sine:u => -(Math.cos(Math.PI * u) - 1) / 2,
  back:u => { const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  gravity:u => u * u,
  rise:u => 1 - (1 - u) * (1 - u),
  hold:u => u < 1 ? 0 : 1,
});
const lerp = (a, b, u) => a + (b - a) * u;
const lerpAngle = (a, b, u) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * u; };
const rad = d => d * Math.PI / 180;

// ---------- deterministic noise (no Math.random anywhere) ----------
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- wrestlers ----------
/** Build: `scale` multiplies every bone length; `girth` multiplies part widths (drawing and ground contact). */
export function makeBody(look) {
  const scale = look.build?.scale ?? 1, girth = look.build?.girth ?? 1;
  const lengths = Object.fromEntries(BONES.map(b => [b.id, b.len * scale]));
  const radii = Object.fromEntries(BONES.map(b => [b.id, b.r * scale * girth]));
  return Object.freeze({...look, scale, girth, lengths:Object.freeze(lengths), radii:Object.freeze(radii)});
}

// ---------- keyframes ----------
/**
 * A move definition lists keyframes per role ('atk' and 'def'). Each keyframe gives only the channels that change;
 * the rest carry forward from the keyframe before (the first one starts from STANCE or the move's `start` pose).
 * compileMove resolves every keyframe to a full pose once, so sampling is a plain blend of two full poses.
 */
export function compileMove(def) {
  const tracks = {};
  for (const role of ['atk', 'def']) {
    let pose = {...STANCE, ...(def.start?.[role] || {})};
    const keys = [];
    for (const k of def.tracks[role] || []) {
      pose = {...pose, ...k.p};
      keys.push(Object.freeze({t:k.t, e:k.e || 'inOut', pose:Object.freeze({...pose})}));
    }
    if (!keys.length || keys[0].t > 0) keys.unshift(Object.freeze({t:0, e:'linear', pose:Object.freeze({...STANCE, ...(def.start?.[role] || {})})}));
    tracks[role] = Object.freeze(keys);
  }
  const duration = def.duration;
  return Object.freeze({...def, duration, tracks:Object.freeze(tracks),
    events:Object.freeze((def.events || []).map(Object.freeze)), keys:Object.freeze(def.keys || [0, duration / 2, duration])});
}

export function sampleTrack(keys, t) {
  if (t <= keys[0].t) return keys[0].pose;
  for (let i = 1; i < keys.length; i++) {
    const k0 = keys[i - 1], k1 = keys[i];
    if (t <= k1.t) {
      const u = EASE[k1.e](clamp01((t - k0.t) / Math.max(1e-6, k1.t - k0.t)));
      const out = {};
      for (const c of NUMERIC) out[c] = lerp(k0.pose[c], k1.pose[c], u);
      out.abone = k0.pose.attachW > 0 ? k0.pose.abone : k1.pose.abone;
      return out;
    }
  }
  return keys[keys.length - 1].pose;
}

/** Blend two full poses (used between moves in a playlist). */
export function blendPose(a, b, u) {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const out = {};
  for (const c of NUMERIC) out[c] = lerp(a[c], b[c], u);
  out.abone = u < .5 ? a.abone : b.abone;
  return out;
}

// ---------- forward kinematics ----------
const dirOf = theta => [Math.sin(rad(theta)), Math.cos(rad(theta))];

/**
 * Solve one body from a root: the world position of the hip point and the pelvis's visual (already mirrored) angle.
 * Returns bones keyed by id: {x0, y0, x1, y1, a (visual angle), len, r}. Visual angles are already mirrored.
 */
function fk(body, pose, facing, rootX, rootY, rootA) {
  const out = {};
  const ownAbs = {};
  for (const b of BONES) {
    const len = body.lengths[b.id];
    let x0, y0, abs;
    if (!b.parent) { x0 = rootX; y0 = rootY; abs = rootA * facing; } // rootA is visual; own angle = visual × facing
    else {
      const p = out[b.parent];
      x0 = p.x0 + (p.x1 - p.x0) * b.at;
      y0 = p.y0 + (p.y1 - p.y0) * b.at;
      abs = ownAbs[b.parent] + pose[b.id];
      // Feet: footLock keeps a planted foot flat on the mat (own angle 90) whatever the knee does.
      if ((b.id === 'footF' || b.id === 'footB') && pose.footLock > 0) abs = lerp(abs, 90, pose.footLock);
    }
    ownAbs[b.id] = abs;
    const a = facing * abs;
    const [dx, dy] = dirOf(a);
    out[b.id] = {x0, y0, x1:x0 + dx * len, y1:y0 + dy * len, a, len, r:body.radii[b.id]};
  }
  return out;
}

/** The lowest point of a body (bone ends minus their radius), relative to its root. */
function lowestBelowRoot(body, pose, facing) {
  const bones = fk(body, pose, facing, 0, 0, pose.rot * facing);
  let low = Infinity;
  for (const id of BONE_IDS) {
    const b = bones[id];
    low = Math.min(low, b.y0 - b.r * .55, b.y1 - b.r * .55);
  }
  return low;
}

/** World point and frame of a solved bone, for attaching another body to it. */
function boneFrame(bone, facing, u, v) {
  const [dx, dy] = dirOf(bone.a);
  const vx = facing * dy, vy = -facing * dx; // the "front" side of the bone
  return [bone.x0 + dx * u + vx * v, bone.y0 + dy * u + vy * v];
}

/**
 * Solve a whole scene: both wrestlers' poses at one moment.
 * cast: {atk:{body, side}, def:{body, side}} where side is -1 (left, facing right) or +1 (right, facing left).
 * poses: {atk, def} full poses. Returns {atk:{bones, facing, pose}, def:{...}}.
 */
export const HOME_X = 78;
export function solvePair(cast, poses) {
  const solved = {};
  const order = poses.atk.attachW > 0 && poses.def.attachW <= 0 ? ['def', 'atk'] : ['atk', 'def'];
  for (const role of order) {
    const {body, side} = cast[role];
    const pose = poses[role];
    const facing = -side;
    const homeX = side * HOME_X;
    let rootX = homeX + facing * pose.x;
    let rootY = pose.y - (pose.ground > 0 ? lowestBelowRoot(body, pose, facing) * pose.ground : 0);
    let rootA = pose.rot * facing;
    if (pose.attachW > 0) {
      const other = solved[role === 'atk' ? 'def' : 'atk'];
      if (other) {
        const bone = other.bones[pose.abone];
        const s = other.body.scale;
        const [axp, ayp] = boneFrame(bone, other.facing, pose.ay * s, pose.ax * s);
        const attachedA = bone.a + other.facing * pose.arot;
        const w = pose.attachW;
        rootX = lerp(rootX, axp, w);
        rootY = lerp(rootY, ayp, w);
        rootA = lerpAngle(rootA, attachedA, w);
      }
    }
    const bones = fk(body, pose, facing, rootX, rootY, rootA);
    solved[role] = {role, body, facing, pose, bones};
  }
  return solved;
}

// ---------- move library ----------
// Reusable pieces (keyframe lists generated in code, still pure data once compiled).
const FISTS_UP = {uArmF:150, fArmF:-135, handF:-10, uArmB:165, fArmB:-140, handB:-10};
const LYING = {rot:-90, spine:-4, head:-8, thighF:178, shinF:6, thighB:182, shinB:10, footLock:0, footF:-80, footB:-80,
  uArmF:150, fArmF:-20, uArmB:200, fArmB:-10, ground:1, y:0};
const STAND = {...FISTS_UP, rot:0, spine:8, head:-6, thighF:165, shinF:18, thighB:195, shinB:12, footLock:1, footF:-90, footB:-90, ground:1, y:0, sq:0};

/** A walk or run cycle from x0 to x1 between t0 and t1 (steps = footfalls). Arms swing against the legs. */
function stride(t0, t1, x0, x1, steps, {run = false, back = false} = {}) {
  const keys = [];
  const swing = run ? 34 : 22, lean = run ? 14 : 4;
  for (let i = 1; i <= steps * 2; i++) {
    const t = t0 + (t1 - t0) * i / (steps * 2), x = x0 + (x1 - x0) * i / (steps * 2);
    const contact = i % 2 === 0, phase = (i / 2) % 2 < 1 ? 1 : -1;
    const legs = contact
      ? {thighF:180 - swing * phase, shinF:run ? 30 : 8, thighB:180 + swing * phase, shinB:run ? 40 : 14}
      : {thighF:180 + (run ? 20 : 4) * phase, shinF:run ? 85 : 35, thighB:180 - (run ? 20 : 4) * phase, shinB:run ? 20 : 6};
    keys.push({t, e:'sine', p:{x, ...legs, rot:back ? -lean : lean, spine:run ? 10 : 6, footLock:contact ? 1 : .4,
      uArmF:run ? 180 + 50 * phase : 180 + swing * phase, fArmF:run ? -90 : -25,
      uArmB:run ? 180 - 50 * phase : 180 - swing * phase, fArmB:run ? -90 : -25, y:contact ? 0 : run ? 10 : 3}});
  }
  return keys;
}

/** Get up from lying on the back: roll to sit, to a knee, to standing. */
function getUp(t0, x, d = 1) {
  return [
    {t:t0 + .3 * d, e:'out', p:{rot:-60, spine:55, head:10, thighF:175, shinF:40, thighB:185, shinB:60, uArmB:230, fArmB:-10, uArmF:160, fArmF:-30, footLock:0, x}},
    {t:t0 + .65 * d, e:'inOut', p:{rot:5, spine:30, head:0, thighF:90, shinF:95, thighB:196, shinB:72, footLock:.5, uArmF:150, fArmF:-60, uArmB:170, fArmB:-40}},
    {t:t0 + 1.05 * d, e:'out', p:{...STAND, x}},
  ];
}

/** Walk back to the home spot after a move (backwards steps, still facing the opponent). */
function walkHome(t0, t1, x0, steps = 2) {
  return [...stride(t0, t1 - .15, x0, 0, steps, {back:true}), {t:t1, e:'out', p:{...STAND, x:0}}];
}

/** Fall flat on the back from standing, with a small bounce and squash. */
function fallBack(t0, x0, x1, {air = 18, d = 1} = {}) {
  return [
    {t:t0 + .12 * d, e:'out', p:{rot:-35, spine:-14, head:-25, x:lerp(x0, x1, .4), y:air, thighF:150, shinF:10, thighB:170, shinB:20, footLock:0,
      uArmF:60, fArmF:-20, uArmB:40, fArmB:-20}},
    {t:t0 + .34 * d, e:'gravity', p:{...LYING, x:x1, y:0, sq:.18}},
    {t:t0 + .46 * d, e:'out', p:{y:6, sq:-.04, head:-14}},
    {t:t0 + .58 * d, e:'gravity', p:{y:0, sq:0, head:-8}},
  ];
}

const DEFS = [
  {
    id:'idle', name:'Idle', caption:'Sizing each other up', duration:1.4, loop:true, keys:[0], keyLabels:['Ready'],
    tracks:{
      atk:[{t:.7, e:'sine', p:{thighF:158, shinF:30, thighB:202, shinB:26, spine:12, head:-2, uArmF:145, fArmF:-128, uArmB:160, fArmB:-132}}, {t:1.4, e:'sine', p:{...STAND}}],
      def:[{t:.7, e:'sine', p:{thighF:158, shinF:30, thighB:202, shinB:26, spine:12, head:-2, uArmF:146, fArmF:-130, uArmB:162, fArmB:-130}}, {t:1.4, e:'sine', p:{...STAND}}],
    },
  },
  {
    id:'walkin', name:'Walk in', caption:'Here come the wrestlers', duration:2.6, keys:[1.4, 2.6], keyLabels:['Walking in', 'Ready'],
    start:{atk:{x:-380}, def:{x:-380}},
    tracks:{
      atk:[...stride(0, 2.2, -380, 0, 5), {t:2.6, e:'out', p:{...STAND, x:0}}],
      def:[...stride(0, 2.2, -380, 0, 5), {t:2.6, e:'out', p:{...STAND, x:0}}],
    },
  },
  {
    id:'punch', name:'Punch', caption:'Right hand!', duration:1.7, keys:[.42, .52, .95],
    tracks:{
      atk:[
        {t:.25, e:'inOut', p:{x:34, thighF:155, shinF:14, thighB:205}},
        {t:.42, e:'out', p:{uArmF:215, fArmF:-110, spine:-2, rot:-6, x:38, head:-10}},
        {t:.52, e:'in', p:{uArmF:88, fArmF:-4, handF:0, spine:22, rot:8, x:58, thighF:148, shinF:8, thighB:212, shinB:10, head:2}},
        {t:.75, e:'out', p:{uArmF:96, fArmF:-24, spine:16}},
        {t:1.15, e:'inOut', p:{...STAND, x:28}},
        {t:1.7, e:'inOut', p:{...STAND, x:0}},
      ],
      def:[
        {t:.52, e:'linear', p:{}},
        {t:.62, e:'out', p:{head:-38, spine:-18, rot:-12, x:-16, uArmF:120, fArmF:-50, uArmB:215, fArmB:-30, sq:.06}},
        {t:.95, e:'out', p:{x:-28, spine:-10, head:-18, rot:-6, sq:0}},
        {t:1.35, e:'inOut', p:{...STAND, x:-10}},
        {t:1.7, e:'inOut', p:{...STAND, x:0}},
      ],
    },
    events:[{t:.52, type:'impact', who:'atk', bone:'handF', word:'POW!', power:.7}],
  },
  {
    id:'kick', name:'Big Boot', caption:'Big boot to the middle!', duration:1.8, keys:[.32, .48, .9],
    tracks:{
      atk:[
        {t:.22, e:'inOut', p:{x:22, rot:-4}},
        {t:.36, e:'out', p:{thighF:95, shinF:105, footF:-60, footLock:0, uArmB:120, fArmB:-40, uArmF:220, fArmF:-60, spine:-6, rot:-8, x:30}},
        {t:.48, e:'in', p:{thighF:80, shinF:0, footF:-95, rot:-16, spine:-10, x:44, uArmB:110, uArmF:230}},
        {t:.72, e:'out', p:{thighF:88, shinF:6, rot:-12}},
        {t:1.1, e:'inOut', p:{...STAND, x:20}},
        {t:1.8, e:'inOut', p:{...STAND, x:0}},
      ],
      def:[
        {t:.48, e:'linear', p:{}},
        {t:.58, e:'out', p:{rot:18, spine:44, head:28, x:-22, uArmF:110, fArmF:-100, uArmB:120, fArmB:-100, thighF:175, thighB:200, shinF:24, shinB:22, sq:.1}},
        {t:1.0, e:'out', p:{x:-34, sq:0, spine:36}},
        {t:1.45, e:'inOut', p:{...STAND, x:-12}},
        {t:1.8, e:'inOut', p:{...STAND, x:0}},
      ],
    },
    events:[{t:.48, type:'impact', who:'atk', bone:'footF', word:'BAM!', power:.8}],
  },
  {
    id:'clothesline', name:'Running Lariat', caption:'Off the ropes… LARIAT!', duration:3.6, keys:[1.0, 1.62, 2.2],
    tracks:{
      atk:[
        ...stride(0, .75, 0, -150, 2, {run:true, back:true}),
        {t:.95, e:'out', p:{x:-172, rot:-22, spine:-12, head:-10, uArmF:130, fArmF:-20, uArmB:150, fArmB:-20, thighF:160, shinF:20, thighB:200, shinB:20, footLock:1, y:0}},
        ...stride(1.05, 1.55, -150, 60, 2, {run:true}),
        {t:1.62, e:'in', p:{x:96, uArmF:88, fArmF:0, handF:0, uArmB:220, fArmB:-30, rot:14, spine:10, y:0, thighF:150, shinF:20, thighB:215, shinB:30, footLock:.5}},
        {t:1.9, e:'out', p:{x:118, uArmF:100, rot:8}},
        {t:2.3, e:'inOut', p:{...STAND, x:104}},
        ...walkHome(2.5, 3.6, 104, 3),
      ],
      def:[
        {t:1.0, e:'inOut', p:{x:-4, ...FISTS_UP}},
        {t:1.62, e:'linear', p:{x:0}},
        {t:1.74, e:'out', p:{rot:-80, spine:-6, head:-30, y:46, x:-34, thighF:120, shinF:20, thighB:130, shinB:30, footLock:0, uArmF:40, fArmF:-10, uArmB:30, fArmB:-10, ground:1}},
        {t:1.98, e:'gravity', p:{...LYING, x:-60, sq:.2}},
        {t:2.1, e:'out', p:{y:5, sq:-.05}},
        {t:2.2, e:'gravity', p:{y:0, sq:0}},
        ...getUp(2.45, -40),
        {t:3.6, e:'inOut', p:{...STAND, x:0}},
      ],
    },
    events:[{t:.95, type:'ropes', who:'atk'}, {t:1.62, type:'impact', who:'atk', bone:'fArmF', word:'WHAM!', power:1}, {t:1.98, type:'impact', who:'def', bone:'spine', word:'', power:.6, dust:true}],
  },
  {
    id:'dropkick', name:'Dropkick', caption:'Up in the air… DROPKICK!', duration:3.5, keys:[.8, 1.0, 1.6],
    tracks:{
      atk:[
        ...stride(0, .5, 0, 26, 1, {run:true}),
        {t:.65, e:'out', p:{x:30, thighF:130, shinF:80, thighB:225, shinB:70, rot:10, spine:18, footLock:1, uArmF:210, fArmF:-40, uArmB:215, fArmB:-40, sq:.12, y:0}},
        {t:.82, e:'rise', p:{x:54, y:72, rot:-40, spine:-10, thighF:120, shinF:70, thighB:125, shinB:75, footLock:0, footF:-120, footB:-120, uArmF:20, fArmF:-20, uArmB:30, fArmB:-20, sq:-.06, ground:1}},
        {t:1.0, e:'out', p:{x:76, y:86, rot:-86, spine:-6, head:-4, thighF:176, shinF:0, thighB:184, shinB:0, footF:-95, footB:-95, uArmF:60, fArmF:-10, uArmB:70, fArmB:-10, sq:0}},
        {t:1.4, e:'gravity', p:{x:58, y:0, rot:-92, ...LYING, uArmF:120, uArmB:150, sq:.2}},
        {t:1.52, e:'out', p:{sq:0, y:4}},
        {t:1.62, e:'gravity', p:{y:0}},
        ...getUp(1.9, 40, .9),
        {t:3.5, e:'inOut', p:{...STAND, x:0}},
      ],
      def:[
        {t:.9, e:'inOut', p:{x:-6}},
        {t:1.0, e:'linear', p:{}},
        {t:1.14, e:'out', p:{rot:-26, spine:-24, head:-30, x:-44, uArmF:60, fArmF:-20, uArmB:40, fArmB:-20, thighF:150, thighB:200, sq:.08}},
        ...fallBack(1.2, -44, -78, {air:6}).map(k => ({...k, t:k.t + .05})),
        ...getUp(2.2, -60, .9),
        {t:3.5, e:'inOut', p:{...STAND, x:0}},
      ],
    },
    events:[{t:1.0, type:'impact', who:'atk', bone:'footF', word:'BAM!', power:1}, {t:1.4, type:'impact', who:'atk', bone:'spine', word:'', power:.4, dust:true}],
  },
  {
    id:'bodyslam', name:'Body Slam', caption:'Scoop… and SLAM!', duration:4.6, keys:[1.55, 2.1, 2.6],
    tracks:{
      atk:[
        {t:.4, e:'inOut', p:{x:40, rot:6, spine:34, head:10, thighF:140, shinF:50, thighB:210, shinB:40, uArmF:110, fArmF:-40, uArmB:105, fArmB:-50}},
        {t:.75, e:'out', p:{x:48, spine:42, uArmF:95, fArmF:-20, uArmB:85, fArmB:-30}},
        {t:1.2, e:'out', p:{x:44, rot:-4, spine:-8, head:-12, thighF:160, shinF:20, thighB:200, shinB:16, uArmF:15, fArmF:-15, uArmB:25, fArmB:-25, sq:-.04}},
        {t:1.55, e:'inOut', p:{rot:-8, spine:-14, uArmF:5, fArmF:-10, uArmB:15, fArmB:-15, sq:0}},
        {t:2.0, e:'in', p:{x:50, rot:14, spine:46, head:18, thighF:140, shinF:50, thighB:205, shinB:50, uArmF:120, fArmF:-10, uArmB:120, fArmB:-10}},
        {t:2.4, e:'out', p:{spine:30, head:4}},
        {t:3.1, e:'inOut', p:{...STAND, x:30}},
        {t:4.6, e:'inOut', p:{...STAND, x:0}},
      ],
      def:[
        {t:.6, e:'inOut', p:{x:-4}},
        {t:.75, e:'out', p:{spine:14, head:12, rot:6, uArmF:110, fArmF:-60, abone:'spine', ax:30, ay:22, arot:-54}},
        // Lifted: the defender's hips ride the attacker's chest, then swing over the shoulders. The attach blend ends
        // (attachW 1) before the angle gap reaches half a turn, so the blend never takes the long way round.
        {t:.95, e:'inOut', p:{attachW:1, ax:30, ay:26, arot:-110, ground:0, footLock:0, thighF:160, shinF:30, thighB:170, shinB:30}},
        {t:1.2, e:'out', p:{ax:28, ay:30, arot:-200, thighF:170, shinF:12, thighB:178, shinB:16, spine:-6, head:-14,
          uArmF:150, fArmF:-40, uArmB:190, fArmB:-20}},
        {t:1.55, e:'inOut', p:{ax:6, ay:56, arot:-255}},
        {t:2.0, e:'in', p:{ax:52, ay:24, arot:-330, x:50, rot:-90}}, // free channels pre-set to the landing spot
        {t:2.08, e:'gravity', p:{...LYING, attachW:0, x:50, sq:.22, ground:1}},
        {t:2.2, e:'out', p:{y:8, sq:-.05}},
        {t:2.32, e:'gravity', p:{y:0, sq:0}},
        ...getUp(2.75, 50),
        ...walkHome(3.85, 4.6, 50, 2),
      ],
    },
    events:[{t:2.08, type:'impact', who:'def', bone:'spine', word:'SLAM!', power:1.15, dust:true}],
  },
  {
    id:'suplex', name:'Suplex', caption:'Up… and over! SUPLEX!', duration:5.4, keys:[1.45, 2.24, 2.6], downAt:2.6,
    tracks:{
      atk:[
        {t:.4, e:'inOut', p:{x:44, spine:16, head:6, uArmF:95, fArmF:-70, uArmB:100, fArmB:-60}},
        {t:.7, e:'out', p:{x:50, spine:24, uArmF:80, fArmF:-95, uArmB:85, fArmB:-90}},
        {t:1.15, e:'out', p:{x:46, rot:-4, spine:-12, head:-18, uArmF:20, fArmF:-60, uArmB:30, fArmB:-60, thighF:160, shinF:22, thighB:198, shinB:20, sq:-.04}},
        {t:1.45, e:'inOut', p:{rot:-8, spine:-16, head:-20, sq:0}},
        {t:2.2, e:'in', p:{x:34, rot:-70, spine:-20, head:-30, thighF:120, shinF:70, thighB:130, shinB:80, footLock:0, uArmF:-10, fArmF:-40, uArmB:0, fArmB:-40}},
        {t:2.6, e:'out', p:{...LYING, x:28, rot:-88, thighF:130, shinF:60, thighB:140, shinB:70, uArmF:200, uArmB:210}},
        ...getUp(3.0, 26, .95),
        {t:5.4, e:'inOut', p:{...STAND, x:0}},
      ],
      def:[
        {t:.5, e:'inOut', p:{x:-2}},
        {t:.7, e:'out', p:{spine:30, head:30, rot:10, uArmF:100, fArmF:-50, uArmB:120, fArmB:-50, abone:'spine', ax:22, ay:26, arot:-36}},
        // Lifted upside down in front of the attacker's chest, then carried over as the attacker falls back.
        {t:.92, e:'inOut', p:{attachW:1, abone:'spine', ax:22, ay:30, arot:-70, ground:0, footLock:0}},
        {t:1.15, e:'out', p:{ax:20, ay:40, arot:-160, spine:8, head:10, footLock:0, thighF:176, shinF:6, thighB:182, shinB:8, ground:0,
          uArmF:150, fArmF:-30, uArmB:170, fArmB:-20}},
        {t:1.45, e:'inOut', p:{ax:6, ay:58, arot:-178}},
        {t:2.2, e:'in', p:{ax:-6, ay:62, arot:-210, spine:-4, x:208, rot:-90}}, // free channels pre-set to the landing spot
        {t:2.26, e:'gravity', p:{...LYING, attachW:0, x:208, rot:-90, sq:.2, ground:1, head:-14}},
        {t:2.38, e:'out', p:{y:7, sq:-.04}},
        {t:2.5, e:'gravity', p:{y:0, sq:0}},
        {t:2.6, e:'linear', p:{}},
        ...getUp(3.05, 208),
        {t:4.15, e:'linear', p:{z:-1}},
        ...walkHome(4.2, 5.4, 208, 4),
      ],
    },
    events:[{t:2.22, type:'impact', who:'def', bone:'spine', word:'THUD!', power:1.2, dust:true}],
  },
  {
    id:'pin', name:'Pin', caption:'Cover… 1… 2… 3!', duration:5.2, keys:[1.6, 3.45, 4.5], fromDown:.9,
    start:{def:{}},
    tracks:{
      atk:[
        {t:.9, e:'inOut', p:{x:10, spine:20}},
        {t:1.35, e:'inOut', p:{x:56, spine:40, head:20, thighF:130, shinF:90, thighB:200, shinB:90, rot:10, uArmF:120, fArmF:-20, uArmB:110, fArmB:-30}},
        {t:1.6, e:'out', p:{x:64, rot:12, spine:62, head:30, thighF:168, shinF:100, thighB:176, shinB:96, footLock:0, footF:-20, footB:-20,
          uArmF:96, fArmF:-6, uArmB:84, fArmB:-10, y:0, ground:1, sq:.08}},
        {t:1.8, e:'out', p:{sq:0}},
        {t:3.4, e:'linear', p:{}},
        {t:3.9, e:'out', p:{...STAND, x:30, rot:0}},
        {t:5.2, e:'inOut', p:{...STAND, x:20, uArmF:30, fArmF:-30, uArmB:40, fArmB:-30}},
      ],
      def:[
        {t:.15, e:'out', p:{spine:30, head:30, rot:8, uArmF:180, fArmF:-10, uArmB:190, fArmB:-10, thighF:175, shinF:40, thighB:190, shinB:40, sq:.04}},
        {t:.4, e:'in', p:{rot:-10, spine:10, thighF:100, shinF:120, thighB:120, shinB:120, footLock:0, sq:0}},
        {t:.9, e:'gravity', p:{...LYING, x:-30, sq:.12}},
        {t:1.05, e:'out', p:{sq:0}},
        {t:2.0, e:'linear', p:{}},
        {t:2.15, e:'out', p:{spine:6, head:-2, thighF:150, shinF:50}},
        {t:2.35, e:'in', p:{spine:-4, head:-8, thighF:178, shinF:6}},
        {t:2.95, e:'out', p:{spine:8, head:0, thighB:150, shinB:60}},
        {t:3.15, e:'in', p:{spine:-4, head:-8, thighB:182, shinB:10}},
        {t:5.2, e:'linear', p:{}},
      ],
    },
    events:[
      {t:1.62, type:'impact', who:'atk', bone:'spine', word:'', power:.35, dust:true},
      {t:2.0, type:'count', n:1}, {t:2.7, type:'count', n:2}, {t:3.4, type:'count', n:3}, {t:3.5, type:'bell'},
    ],
  },
  {
    id:'victory', name:'Victory', caption:'And the winner is…', duration:3.2, loop:false, keys:[.6, 1.6, 2.6],
    start:{def:{...LYING, x:-30}, atk:{...STAND, x:20, uArmF:30, fArmF:-30, uArmB:40, fArmB:-30}},
    tracks:{
      atk:[
        {t:.5, e:'back', p:{uArmF:-4, fArmF:-8, uArmB:6, fArmB:-8, head:-20, spine:-4, sq:-.05}},
        {t:.9, e:'inOut', p:{uArmF:20, fArmF:-70, sq:0}},
        {t:1.25, e:'back', p:{uArmF:-4, fArmF:-8}},
        {t:1.6, e:'inOut', p:{uArmF:20, fArmF:-70}},
        {t:1.95, e:'back', p:{uArmF:-4, fArmF:-8, thighF:160, shinF:30, y:0}},
        {t:2.3, e:'rise', p:{y:12, thighF:158, shinF:40, thighB:200, shinB:50, footLock:.5, sq:-.06}},
        {t:2.6, e:'gravity', p:{y:0, thighF:165, shinF:18, thighB:195, shinB:12, footLock:1, sq:.1}},
        {t:2.8, e:'out', p:{sq:0}},
        {t:3.2, e:'inOut', p:{}},
      ],
      def:[{t:3.2, e:'linear', p:{}}],
    },
    events:[{t:.5, type:'winner'}],
  },
];

export const MOVES = Object.freeze(Object.fromEntries(DEFS.map(d => [d.id, compileMove(d)])));
export const MOVE_IDS = Object.freeze(DEFS.map(d => d.id));

/** Poses for both roles in a move at time t (looping moves wrap). */
export function posesAt(move, t) {
  const tt = move.loop ? ((t % move.duration) + move.duration) % move.duration : Math.max(0, Math.min(move.duration, t));
  return {atk:sampleTrack(move.tracks.atk, tt), def:sampleTrack(move.tracks.def, tt)};
}

/** Solve a move at time t for a cast. Pure: the same inputs always give the same bones. */
export function solveMove(move, t, cast) {
  return solvePair(cast, posesAt(move, t));
}

/**
 * Screen effects for a moment: the latest impact's shake and flash, and which counts and calls are showing.
 * Pure function of (move, t); `contact` points are filled in by the caller from the solved bones.
 */
export function effectsAt(move, t, {reduced = false} = {}) {
  const fx = {shakeX:0, shakeY:0, flash:0, impacts:[], count:0, bell:false, winner:false, ropes:0};
  for (const [i, e] of move.events.entries()) {
    const age = t - e.t;
    if (age < 0) continue;
    if (e.type === 'impact' && age < .7) {
      const k = Math.max(0, 1 - age / .45);
      if (!reduced) {
        fx.shakeX += Math.sin(age * 90 + i) * 9 * e.power * k * k;
        fx.shakeY += Math.cos(age * 77 + i * 3) * 6 * e.power * k * k;
        fx.flash = Math.max(fx.flash, Math.max(0, 1 - age / .14) * .3 * Math.min(1, e.power)); // brief, soft, one per hit
      }
      fx.impacts.push({...e, age});
    }
    if (e.type === 'count') fx.count = Math.max(fx.count, e.n), fx.countAge = age;
    if (e.type === 'bell') fx.bell = age < 1.6;
    if (e.type === 'winner') fx.winner = true;
    if (e.type === 'ropes' && age < .6) fx.ropes = Math.max(0, 1 - age / .6);
  }
  if (fx.count && fx.countAge < .25 && !reduced) fx.shakeY += Math.sin(fx.countAge * 60) * 3 * (1 - fx.countAge / .25);
  return fx;
}

/** Where a bone's tip is (or a point along it), for impact bursts. */
export function bonePoint(solved, who, boneId, along = 1) {
  const b = solved[who].bones[boneId];
  return [b.x0 + (b.x1 - b.x0) * along, b.y0 + (b.y1 - b.y0) * along];
}

/** Every keyframe time in a move (for tests and stills). */
export function keyframeTimes(move) {
  const set = new Set([0, move.duration]);
  for (const role of ['atk', 'def']) for (const k of move.tracks[role]) set.add(k.t);
  return [...set].sort((a, b) => a - b);
}
