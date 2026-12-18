// Wrestler rig prototype: the Canvas 2D renderer. Every body part, the ring and the effects are drawn in code here:
// no image files, no fonts to download, no third-party art. The look follows the existing portraits
// (public/slam-deck-art.js): thick ink outline, flat colours, one soft shade.
// Each part is drawn once per frame in its bone's own frame: v across the bone (+v is the front of the body when
// the bone points up), u along the bone from its joint. The renderer never changes a bone's length; squash is a
// whole-body draw scale about the contact point, applied here and nowhere else.
import {BONE_IDS, hash, HOME_X} from './rig.js';

export const INK = '#22172e';
const rad = d => d * Math.PI / 180;

// ---------- colour helpers ----------
const cache = new Map();
export function shade(hex, k) {
  const key = hex + k;
  if (cache.has(key)) return cache.get(key);
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  const out = `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  cache.set(key, out);
  return out;
}
function palette(look, back) {
  const key = look.id + (back ? ':b' : ':f');
  if (cache.has(key)) return cache.get(key);
  const k = back ? .74 : 1;
  const p = {};
  for (const [name, value] of Object.entries(look)) if (typeof value === 'string' && value.startsWith('#')) p[name] = shade(value, k);
  cache.set(key, p);
  return p;
}

// ---------- shape helpers (local v,u units) ----------
function capsule(ctx, u0, u1, w0, w1) {
  const r0 = w0 / 2, r1 = w1 / 2;
  ctx.beginPath();
  ctx.moveTo(-r0, u0);
  ctx.lineTo(-r1, u1);
  ctx.arc(0, u1, r1, Math.PI, 0, true);
  ctx.lineTo(r0, u0);
  ctx.arc(0, u0, r0, 0, Math.PI, true);
  ctx.closePath();
}
function roundRect(ctx, v0, u0, v1, u1, r) {
  ctx.beginPath();
  ctx.moveTo(v0 + r, u0); ctx.lineTo(v1 - r, u0); ctx.quadraticCurveTo(v1, u0, v1, u0 + r);
  ctx.lineTo(v1, u1 - r); ctx.quadraticCurveTo(v1, u1, v1 - r, u1);
  ctx.lineTo(v0 + r, u1); ctx.quadraticCurveTo(v0, u1, v0, u1 - r);
  ctx.lineTo(v0, u0 + r); ctx.quadraticCurveTo(v0, u0, v0 + r, u0);
  ctx.closePath();
}
function paint(ctx, fill, lw, shadeSide = true) {
  ctx.fillStyle = fill; ctx.fill();
  if (shadeSide) {
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(25,10,45,.2)'; ctx.fillRect(-200, -200, 192, 600);
    ctx.restore();
  }
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
}
const dot = (ctx, v, u, r, fill) => { ctx.beginPath(); ctx.arc(v, u, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };

// ---------- the parts ----------
// Each takes (ctx, L, look, colours, g, lw) where L is the bone length, g the girth and lw the outline width.
const PARTS = {
  thigh(ctx, L, look, c, g, lw) {
    capsule(ctx, 0, L, 25 * g, 19 * g); paint(ctx, c.tights, lw);
    if (c.stripe) { ctx.beginPath(); ctx.moveTo(5 * g, 4); ctx.lineTo(4 * g, L - 4); ctx.lineWidth = 3.4 * g; ctx.strokeStyle = c.stripe; ctx.stroke(); }
  },
  shin(ctx, L, look, c, g, lw) {
    capsule(ctx, 0, L, 18 * g, 15 * g); paint(ctx, c.tights, lw);
    capsule(ctx, L * .42, L + 1, 18.5 * g, 16 * g); paint(ctx, c.boots, lw);
    roundRect(ctx, -9.6 * g, L * .42 - 3, 9.6 * g, L * .42 + 4, 3); paint(ctx, c.bootTop, lw * .8, false);
    dot(ctx, 0, 1, 9.5 * g, INK); dot(ctx, 0, 1, 9.5 * g - lw * .6, c.trim);
  },
  foot(ctx, L, look, c, g, lw) {
    roundRect(ctx, -7 * g, -6, 7.5 * g, L + 5, 6 * g); paint(ctx, c.boots, lw, false);
    ctx.beginPath(); ctx.moveTo(5.4 * g, -3); ctx.lineTo(5.4 * g, L + 2); ctx.lineWidth = 2.6 * g; ctx.strokeStyle = c.bootTop; ctx.stroke();
  },
  pelvis(ctx, L, look, c, g, lw) {
    roundRect(ctx, -17 * g, -11, 17 * g, L + 4, 8 * g); paint(ctx, c.tights, lw);
    roundRect(ctx, -17.5 * g, L - 1, 17.5 * g, L + 5, 3); paint(ctx, c.trim, lw * .8, false);
  },
  spine(ctx, L, look, c, g, lw) {
    const torso = () => {
      ctx.beginPath();
      ctx.moveTo(-15 * g, -2);
      ctx.quadraticCurveTo(-21 * g, L * .55, -19 * g, L);
      ctx.quadraticCurveTo(0, L + 7, 19 * g, L);
      ctx.quadraticCurveTo(25 * g, L * .62, 15 * g, -2);
      ctx.closePath();
    };
    torso(); paint(ctx, c.skin, lw);
    if (look.mask === 'goliath') {
      // One-strap sequinned singlet.
      ctx.save(); torso(); ctx.clip();
      ctx.beginPath(); ctx.moveTo(-30, -4); ctx.lineTo(30, -4); ctx.lineTo(30, L * .62); ctx.lineTo(8 * g, L * .7); ctx.lineTo(-6 * g, L + 6); ctx.lineTo(-30, L + 6); ctx.closePath();
      ctx.fillStyle = c.top; ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke();
      for (let i = 0; i < 12; i++) dot(ctx, (hash(i * 3 + 1) - .5) * 30 * g, hash(i * 7 + 2) * L * .6, 1.5, c.sequin);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-14 * g, L * .2); ctx.quadraticCurveTo(0, L * .26, 14 * g, L * .2); ctx.lineWidth = 3.2 * g; ctx.strokeStyle = c.trim; ctx.stroke();
    } else {
      // Full suit with a collar and two neon chevrons.
      ctx.save(); torso(); ctx.clip();
      ctx.fillStyle = c.top; ctx.fillRect(-40, -6, 80, L + 14);
      ctx.strokeStyle = c.stripe; ctx.lineWidth = 3.6 * g;
      for (const k of [.35, .58]) { ctx.beginPath(); ctx.moveTo(-22 * g, L * k - 6); ctx.lineTo(4 * g, L * k + 4); ctx.lineTo(24 * g, L * k - 8); ctx.stroke(); }
      ctx.restore();
      torso(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
      roundRect(ctx, -12 * g, L - 3, 12 * g, L + 4, 3); paint(ctx, c.trim, lw * .8, false);
    }
    ctx.beginPath(); ctx.moveTo(18 * g, L * .7); ctx.quadraticCurveTo(10 * g, L * .6, 4 * g, L * .66); ctx.lineWidth = lw * .7; ctx.strokeStyle = INK; ctx.stroke();
  },
  head(ctx, L, look, c, g, lw) {
    const gh = Math.sqrt(g), r = 15.5 * gh, cu = L * .6;
    capsule(ctx, -2, L * .42, 13 * g, 12 * g); paint(ctx, c.skin, lw, false);
    if (look.mask === 'nightjar') {
      // Crest: three feathers sweeping back off the top of the mask.
      for (const [a, len] of [[-30, 22], [-58, 25], [-86, 20]]) {
        ctx.save(); ctx.translate(-2, cu + r * .55); ctx.rotate(rad(a));
        ctx.beginPath(); ctx.ellipse(0, len / 2, 4.6 * gh, len / 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = c.crest; ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = c.trim; ctx.stroke(); ctx.restore();
      }
    }
    ctx.beginPath(); ctx.arc(1, cu, r, 0, Math.PI * 2); paint(ctx, c.skin, lw);
    dot(ctx, -4, cu - 1, 4.2 * gh, INK); dot(ctx, -4, cu - 1, 4.2 * gh - lw * .55, c.skin); // ear
    if (look.mask === 'goliath') {
      ctx.beginPath(); // swept-back hair
      ctx.moveTo(-r + 1, cu - 4); ctx.quadraticCurveTo(-r - 6, cu + r * 1.1, 6, cu + r + 6);
      ctx.quadraticCurveTo(r + 6, cu + r + 3, r + 5, cu + r * .55);
      ctx.quadraticCurveTo(r * .2, cu + r * .62, -r * .2, cu + r * .3);
      ctx.quadraticCurveTo(-r * .5, cu + 2, -r + 1, cu - 4); ctx.closePath();
      paint(ctx, c.hair, lw, false);
      ctx.beginPath(); ctx.moveTo(3, cu + r * .95); ctx.quadraticCurveTo(r * .7, cu + r * 1.05, r + 2, cu + r * .7); ctx.lineWidth = 2; ctx.strokeStyle = '#5a5a5a'; ctx.stroke();
      // Gold star mask round the eye.
      ctx.beginPath();
      const ev = 8.5 * gh, eu = cu + 3.5;
      for (let i = 0; i < 8; i++) { const rr = i % 2 ? 4.2 * gh : 8.6 * gh, a = i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](ev + rr * Math.cos(a), eu + rr * Math.sin(a)); }
      ctx.closePath(); paint(ctx, c.trim, lw * .8, false);
      dot(ctx, ev + 1.2, eu, 2.3 * gh, INK);
      // Grin.
      ctx.beginPath(); ctx.moveTo(5, cu - 7 * gh); ctx.quadraticCurveTo(11 * gh, cu - 13 * gh, r + 1, cu - 6 * gh); ctx.lineTo(r - 1, cu - 4.5 * gh); ctx.closePath();
      paint(ctx, '#ffffff', lw * .7, false);
    } else {
      // Indigo mask over the top half, white eye, yellow beak.
      ctx.save(); ctx.beginPath(); ctx.arc(1, cu, r, 0, Math.PI * 2); ctx.clip();
      ctx.beginPath(); ctx.moveTo(-r - 2, cu - 1); ctx.quadraticCurveTo(r * .3, cu - 7 * gh, r + 3, cu - 3 * gh);
      ctx.lineTo(r + 3, cu + r + 3); ctx.lineTo(-r - 2, cu + r + 3); ctx.closePath();
      ctx.fillStyle = c.top; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = c.trim; ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.arc(1, cu, r, 0, Math.PI * 2); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(8 * gh, cu + 3, 5.4 * gh, 4.4 * gh, 0, 0, Math.PI * 2); paint(ctx, '#ffffff', lw * .6, false);
      dot(ctx, 9.6 * gh, cu + 3, 2.3 * gh, INK);
      ctx.beginPath(); ctx.moveTo(r - 2, cu + 1); ctx.lineTo(r + 8 * gh, cu - 3); ctx.lineTo(r - 3, cu - 6 * gh); ctx.closePath(); paint(ctx, c.beak, lw * .7, false);
      ctx.beginPath(); ctx.moveTo(6, cu - 9 * gh); ctx.quadraticCurveTo(10 * gh, cu - 12 * gh, r - 2, cu - 8 * gh); ctx.lineWidth = lw * .7; ctx.strokeStyle = INK; ctx.stroke();
    }
  },
  uArm(ctx, L, look, c, g, lw) {
    capsule(ctx, 0, L, 17 * g, 14 * g); paint(ctx, c.skin, lw);
    if (c.sleeve) { capsule(ctx, -2, L * .45, 18 * g, 16 * g); paint(ctx, c.sleeve, lw); }
    else { roundRect(ctx, -7.6 * g, L * .55, 7.6 * g, L * .55 + 5, 2); paint(ctx, c.trim, lw * .7, false); }
  },
  fArm(ctx, L, look, c, g, lw) {
    capsule(ctx, 0, L, 14 * g, 11.5 * g); paint(ctx, c.skin, lw);
    roundRect(ctx, -6.4 * g, L * .7, 6.4 * g, L + 1, 2.5); paint(ctx, c.wrist, lw * .8, false);
  },
  hand(ctx, L, look, c, g, lw) {
    ctx.beginPath(); ctx.arc(0, 5, 8.6 * g, 0, Math.PI * 2); paint(ctx, c.skin, lw, false);
    ctx.beginPath(); ctx.moveTo(3 * g, 1); ctx.lineTo(3 * g, 9); ctx.lineWidth = lw * .6; ctx.strokeStyle = INK; ctx.stroke();
  },
};
const PART_OF = {pelvis:'pelvis', spine:'spine', head:'head', uArmF:'uArm', uArmB:'uArm', fArmF:'fArm', fArmB:'fArm', handF:'hand', handB:'hand',
  thighF:'thigh', thighB:'thigh', shinF:'shin', shinB:'shin', footF:'foot', footB:'foot'};
export const DRAW_ORDER = ['uArmB', 'fArmB', 'handB', 'thighB', 'shinB', 'footB', 'thighF', 'shinF', 'footF', 'pelvis', 'spine', 'head', 'uArmF', 'fArmF', 'handF'];

// ---------- view ----------
/** World (rig units, y up) to canvas pixels. */
export function makeView(width, height, {shakeX = 0, shakeY = 0} = {}) {
  const k = width / 960;
  const S = 1.5 * k;
  return {S, k, ox:width / 2 + shakeX * k, oy:height * .86 + shakeY * k, width, height};
}
export const toCanvas = (view, x, y) => [view.ox + x * view.S, view.oy - y * view.S];

/** Set the transform for a bone frame, optionally inside a squash matrix. */
function boneTransform(ctx, view, squash, x0, y0, a, facing) {
  const eux = Math.sin(rad(a)), euy = -Math.cos(rad(a));
  const evx = facing * -euy, evy = facing * eux;
  const S = view.S;
  ctx.setTransform(squash[0], 0, 0, squash[1], squash[2], squash[3]);
  ctx.transform(evx * S, evy * S, eux * S, euy * S, view.ox + x0 * S, view.oy - y0 * S);
}

/** Draw one solved body. opts: {capeAngle, pixel, bake (false draws every path live, for comparison)} */
export function drawBody(ctx, view, solved, {capeAngle = 180, pixel = false, bake = true} = {}) {
  const {body:look, bones, facing, pose} = solved;
  const g = look.girth, lw = pixel ? 4.2 : 3.2;
  // Squash about the lowest point of the body (a draw effect only).
  let low = Infinity, cx = 0;
  for (const id of BONE_IDS) { const b = bones[id]; if (b.y1 < low) { low = b.y1; cx = b.x1; } if (b.y0 < low) { low = b.y0; cx = b.x0; } }
  const sq = pose.sq || 0, sx = 1 + sq, sy = 1 - sq;
  const [pcx, pcy] = toCanvas(view, bones.pelvis.x0, Math.max(0, low));
  const squash = [sx, sy, pcx * (1 - sx), pcy * (1 - sy)];
  const front = palette(look, false), back = palette(look, true);
  // Soft blob shadow on the mat.
  const shadowW = 46 * look.scale * g * Math.max(.4, 1 - Math.max(0, bones.pelvis.y0 - 90) / 260);
  const [shx, shy] = toCanvas(view, (bones.footF.x1 + bones.footB.x1 + bones.pelvis.x0) / 3, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(20,8,40,.28)'; ctx.beginPath(); ctx.ellipse(shx, shy + 3 * view.k, shadowW * view.S, 7 * view.S, 0, 0, Math.PI * 2); ctx.fill();
  const live = !bake;
  const place = (part, L, isBack, x0, y0, a) => {
    boneTransform(ctx, view, squash, x0, y0, a, facing);
    if (live) PARTS[part](ctx, L, look, isBack ? back : front, g, lw);
    else { const sp = sprite(look, part, L, isBack, view.S, lw); ctx.drawImage(sp.canvas, sp.v0, sp.u0, sp.w, sp.h); }
  };
  if (look.cape) { const [cx0, cy0] = capeAnchor(solved); place('cape', 92 * look.scale, true, cx0, cy0, capeAngle); }
  for (const id of DRAW_ORDER) {
    const b = bones[id];
    place(PART_OF[id], b.len, id.endsWith('B'), b.x0, b.y0, b.a);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function capeShape(ctx, len, look, c, g, lw) {
  ctx.beginPath();
  ctx.moveTo(-10, -4); ctx.lineTo(18, -4);
  ctx.quadraticCurveTo(30, len * .5, 40, len);
  for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(36 - i * 11 + 5, len + 7, 36 - (i + 1) * 11, len - (i % 2) * 3);
  ctx.quadraticCurveTo(-8, len * .5, -10, -4);
  ctx.closePath();
  ctx.fillStyle = c.cape; ctx.fill();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 18; i++) dot(ctx, -6 + hash(i * 5 + 3) * 44, hash(i * 11 + 1) * len, 1.6, c.sequin);
  ctx.restore();
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
}
PARTS.cape = capeShape;

function capeAnchor(solved) {
  const s = solved.bones.spine;
  return [s.x0 + (s.x1 - s.x0) * .9, s.y0 + (s.y1 - s.y0) * .9];
}

// ---------- baked parts ----------
// Drawing every part's paths every frame is the expensive bit on a slow CPU (measured: see the note). Baking draws
// each part once into its own small canvas at the current scale, then each frame only places those images with the
// bone's transform: the classic cut-out sprite rig, and the same idea as a texture atlas in three.js.
function partBounds(part, L, g) {
  const m = 6;
  const hw = {thigh:13 * g, shin:10.5 * g, pelvis:18.5 * g, spine:26 * g, uArm:10 * g, fArm:8 * g, hand:10 * g}[part];
  if (part === 'head') return [-36, -6, 36, L + 34];
  if (part === 'foot') return [-8 * g - m, -7 - m, 9 * g + m, L + 6 + m];
  if (part === 'cape') return [-14, -8, 50, L + 14];
  if (part === 'pelvis') return [-hw - m, -12 - m, hw + m, L + 6 + m];
  return [-hw - m, -hw - m, hw + m, L + hw + m];
}
const baked = new Map();
function sprite(look, part, L, back, ppu, lw) {
  const key = `${look.id}|${part}|${L.toFixed(3)}|${back ? 1 : 0}|${ppu.toFixed(4)}|${lw}`;
  let s = baked.get(key);
  if (s) return s;
  if (baked.size > 300) baked.clear(); // a resize or the pixel filter changes the scale: start again
  const [v0, u0, v1, u1] = partBounds(part, L, look.girth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil((v1 - v0) * ppu));
  canvas.height = Math.max(1, Math.ceil((u1 - u0) * ppu));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ppu, 0, 0, ppu, -v0 * ppu, -u0 * ppu);
  PARTS[part](ctx, L, look, palette(look, back), look.girth, lw);
  s = {canvas, v0, u0, w:canvas.width / ppu, h:canvas.height / ppu};
  baked.set(key, s);
  return s;
}
export const bakedCount = () => baked.size;

/** Skeleton overlay: bones as lines, joints as dots (for the feasibility screenshots). */
export function drawBones(ctx, view, solved) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.lineCap = 'round';
  for (const id of BONE_IDS) {
    const b = solved.bones[id];
    const [x0, y0] = toCanvas(view, b.x0, b.y0), [x1, y1] = toCanvas(view, b.x1, b.y1);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3 * view.k;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = id === 'pelvis' ? '#ff3b30' : '#00e0ff';
    ctx.beginPath(); ctx.arc(x0, y0, (id === 'pelvis' ? 5 : 3.5) * view.k, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- the ring (static parts cached by the caller) ----------
const RING = {backY:-26, frontY:22, postX:222, frontPostX:300, ropeH:[46, 88, 130]};
export function drawArena(ctx, width, height) {
  const k = width / 960;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#0d0624'); sky.addColorStop(.6, '#2a0f4f'); sky.addColorStop(1, '#3b1460');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 540);
  // Lights.
  for (const [x, c] of [[180, 'rgba(255,90,200,.16)'], [480, 'rgba(255,240,200,.22)'], [780, 'rgba(80,200,255,.16)']]) {
    const gr = ctx.createLinearGradient(x, 0, x, 420);
    gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(x + 160, 420); ctx.lineTo(x - 160, 420); ctx.closePath(); ctx.fill();
  }
  // Crowd: rows of heads, deterministic colours.
  for (let row = 0; row < 5; row++) {
    const y = 214 + row * 30;
    for (let i = 0; i < 44; i++) {
      const h = hash(row * 97 + i), x = i * 23 + (row % 2) * 11 + h * 6 - 8;
      ctx.fillStyle = `hsl(${260 + h * 60}, ${30 + h * 30}%, ${12 + row * 3 + h * 8}%)`;
      ctx.beginPath(); ctx.arc(x, y - h * 6, 10 + h * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 12, y + 4 - h * 6, 24, 30);
      if (hash(row * 31 + i * 7) > .93) { ctx.fillStyle = '#fff8b0'; ctx.fillRect(x - 2, y - 30, 4, 7); }
    }
  }
  const S = 1.5, ox = 480, oy = 540 * .86;
  const X = x => ox + x * S;
  // Mat (seen a little from above), apron below it.
  const back = oy + RING.backY * S, frontY = oy + RING.frontY * S;
  ctx.fillStyle = '#efe4c8';
  ctx.beginPath(); ctx.moveTo(X(-RING.postX), back); ctx.lineTo(X(RING.postX), back); ctx.lineTo(X(RING.frontPostX), frontY); ctx.lineTo(X(-RING.frontPostX), frontY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2f6bff'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(107,90,58,.08)';
  for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.ellipse(X((hash(i) - .5) * 500), back + 8 + hash(i + 4) * 40, 20 + hash(i + 2) * 30, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  const apron = ctx.createLinearGradient(0, frontY, 0, 540);
  apron.addColorStop(0, '#ff3b4f'); apron.addColorStop(1, '#8a0f2a');
  ctx.fillStyle = apron; ctx.fillRect(0, frontY, 960, 540 - frontY);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, frontY + 3, 960, 5);
  ctx.font = '400 22px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = '#1a1033'; ctx.strokeText('TURNBUCKLE TUSSLE', 480, frontY + 22);
  ctx.fillStyle = '#ffffff'; ctx.fillText('TURNBUCKLE TUSSLE', 480, frontY + 22);
  // Back posts and back ropes.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#c9ccd6'; ctx.fillRect(X(side * RING.postX) - 5, back - 150 * S, 10, 150 * S);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(X(side * RING.postX) - 5, back - 150 * S, 10, 150 * S);
  }
  RING.ropeH.forEach((h, i) => {
    ctx.strokeStyle = ['#ff3b30', '#ffffff', '#2f6bff'][i]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(X(-RING.postX), back - h * S); ctx.lineTo(X(RING.postX), back - h * S); ctx.stroke();
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Side ropes (drawn every frame: they bow when someone runs into them). push: {side, amount}. */
export function drawSideRopes(ctx, view, pushes = []) {
  const k = view.k, S = view.S;
  const back = view.oy + RING.backY * S, frontY = view.oy + RING.frontY * S + 120 * k;
  for (const side of [-1, 1]) {
    const push = pushes.filter(p => p.side === side).reduce((m, p) => Math.max(m, p.amount), 0);
    const bx = view.ox + side * RING.postX * S, fx = view.ox + side * (RING.frontPostX + 70) * S;
    RING.ropeH.forEach((h, i) => {
      const y0 = back - h * S, y1 = frontY - h * S * 1.25;
      const mx = (bx + fx) / 2 + side * push * S * (1 - i * .2), my = (y0 + y1) / 2;
      ctx.strokeStyle = ['#ff3b30', '#ffffff', '#2f6bff'][i]; ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.moveTo(bx, y0); ctx.quadraticCurveTo(mx, my, fx, y1); ctx.stroke();
    });
    // Turnbuckle pads on the back post.
    RING.ropeH.forEach((h, i) => {
      ctx.fillStyle = ['#ffd23f', '#ff3b30', '#2f6bff'][i];
      ctx.fillRect(bx - 8 * k, back - h * S - 7 * k, 16 * k, 14 * k);
      ctx.strokeStyle = INK; ctx.lineWidth = 2 * k; ctx.strokeRect(bx - 8 * k, back - h * S - 7 * k, 16 * k, 14 * k);
    });
  }
}

/** Where the side ropes cross the wrestlers' depth (world x), about 16% of the way from the back post to the front. */
export const ROPE_X = RING.postX + (RING.frontPostX + 70 - RING.postX) * .16;
export {HOME_X};

// ---------- effects ----------
export function drawImpact(ctx, view, [x, y], age, power, {reduced = false, dust = false} = {}) {
  const [cx, cy] = toCanvas(view, x, y);
  const k = view.k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (dust) {
    const a = reduced ? .5 : Math.max(0, 1 - age / .7);
    ctx.fillStyle = `rgba(240,228,200,${a * .8})`;
    for (let i = 0; i < 6; i++) {
      const s = (i - 2.5) / 2.5, spread = reduced ? 30 : 20 + age * 120;
      ctx.beginPath(); ctx.ellipse(cx + s * spread * k, view.oy - (6 + Math.abs(s) * 4) * k, (10 + (reduced ? 6 : age * 30)) * k, (6 + (reduced ? 3 : age * 12)) * k, 0, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const grow = reduced ? 1 : Math.min(1, age / .12);
  const fade = reduced ? 1 : Math.max(0, 1 - Math.max(0, age - .2) / .45);
  if (fade <= 0) return;
  const r = (22 + 26 * power) * k * (.5 + .5 * grow);
  ctx.globalAlpha = fade;
  for (const [rr, fill] of [[1, '#ffd23f'], [.62, '#ffffff']]) {
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10 + .2, rad2 = (i % 2 ? .45 : 1) * r * rr * (1 + hash(i) * .25);
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad2, cy + Math.sin(a) * rad2);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3 * k; ctx.strokeStyle = INK; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Draw one part on its own (the parts sheet): a bone of length len from (x0, y0) at visual angle a. */
export function drawPart(ctx, view, look, part, x0, y0, a, len, {facing = 1, back = false} = {}) {
  boneTransform(ctx, view, [1, 1, 0, 0], x0, y0, a, facing);
  PARTS[part](ctx, len, look, palette(look, back), look.girth, 3.2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
export const PART_TYPES = ['head', 'spine', 'pelvis', 'uArm', 'fArm', 'hand', 'thigh', 'shin', 'foot'];
