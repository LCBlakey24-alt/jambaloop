// The scenery of Pinfall Party's alleys: what the lanes are made of, the painted wall behind the pins, what stands
// beside the lanes, what drifts through the air, and the burst when somebody gets a strike. All original, all drawn
// here from simple shapes; the colours come from strike-alleys.js.
//
// Kept cheap on purpose, for a TV stick: everything beside the lanes is baked into two meshes (one lit, one glowing),
// and the drifting and bursting bits are one set of points each.
import * as THREE from '/vendor/three.module.js';

/** The same "random" numbers every time, so an alley looks the same on every visit. */
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ------------------------------------------------------------------------------------------------ the lane --
/** The lane's surface, seen from above: the far end is the top of the picture. `metres` runs from the foul line. */
export function laneSurface(ctx, w, h, {half, regular, end, headY, lane}) {
  const roll = dice(7), [r, g, b] = lane.base, tint = shade => `rgb(${r * shade | 0},${g * shade | 0},${b * shade | 0})`;
  const yAt = metres => h - metres / end * h, perMetre = w / (half * 2), wide = half > regular;
  const boards = Math.round(39 * half / regular);
  if (lane.kind === 'boards') {
    // Narrow maple boards, or the broad planks of a pier or an old house.
    const count = lane.wide ? Math.round(9 * half / regular) : boards;
    for (let i = 0; i < count; i++) {
      const shade = 0.86 + (i * 37 % 11) / 90 + (lane.wide ? roll() * 0.12 - 0.06 : 0);
      ctx.fillStyle = tint(shade); ctx.fillRect(i * w / count, 0, w / count + 1, h);
      ctx.fillStyle = lane.line; ctx.fillRect(i * w / count, 0, lane.wide ? 3 : 1, h);
      if (!lane.wide) continue;
      for (let y = roll() * 300; y < h; y += 420 + roll() * 380) { ctx.fillRect(i * w / count, y, w / count, 5); ctx.fillRect(i * w / count + 5, y + 14, 3, 3); ctx.fillRect((i + 1) * w / count - 7, y + 14, 3, 3); }
    }
  } else if (lane.kind === 'ice') {
    const sheet = ctx.createLinearGradient(0, 0, w, 0);
    sheet.addColorStop(0, tint(0.92)); sheet.addColorStop(0.35, tint(1.06)); sheet.addColorStop(0.65, tint(0.98)); sheet.addColorStop(1, tint(0.9));
    ctx.fillStyle = sheet; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = lane.line; ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = roll() * w, y = roll() * h; ctx.lineWidth = 0.8 + roll() * 1.6; ctx.globalAlpha = 0.25 + roll() * 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (roll() - 0.5) * 120, y - 120 - roll() * 200, x + (roll() - 0.5) * 220, y - 260 - roll() * 420); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else if (lane.kind === 'stone') {
    const across = Math.max(3, Math.round(3 * half / regular)), size = w / across, long = 0.62 * h / end;
    for (let row = 0, y = 0; y < h; row++, y += long) for (let i = -1; i <= across; i++) {
      const x = (i + (row % 2 ? 0.5 : 0)) * size;
      ctx.fillStyle = tint(0.84 + roll() * 0.26); ctx.fillRect(x, y, size, long);
      ctx.strokeStyle = lane.line; ctx.lineWidth = 5; ctx.strokeRect(x, y, size, long);
      if (roll() < 0.4) { ctx.fillStyle = 'rgba(86,128,58,.5)'; ctx.beginPath(); ctx.ellipse(x + roll() * size, y + 4, 10 + roll() * 22, 12 + roll() * 26, 0, 0, 7); ctx.fill(); }
    }
  } else if (lane.kind === 'wafer') {
    ctx.fillStyle = tint(1); ctx.fillRect(0, 0, w, h);
    const across = Math.max(6, Math.round(6 * half / regular)), size = w / across, long = h / Math.round(end * 3.4);
    for (let y = 0; y < h; y += long) for (let i = 0; i < across; i++) {
      ctx.fillStyle = tint(0.9); ctx.fillRect(i * size + 4, y + 6, size - 8, long - 12);
      ctx.fillStyle = tint(1.03); ctx.fillRect(i * size + 8, y + 14, size - 16, long - 28);
    }
    for (const side of [0, 1]) { ctx.fillStyle = '#ff9cc6'; ctx.fillRect(side ? w - w * 0.045 : 0, 0, w * 0.045, h); }
  } else if (lane.kind === 'plates') {
    const across = Math.max(2, Math.round(2 * half / regular)), size = w / across, long = h / Math.round(end / 1.05);
    for (let y = 0; y < h; y += long) for (let i = 0; i < across; i++) {
      ctx.fillStyle = tint(0.93 + roll() * 0.1); ctx.fillRect(i * size, y, size, long);
      ctx.strokeStyle = lane.line; ctx.lineWidth = 3; ctx.strokeRect(i * size, y, size, long);
      ctx.fillStyle = lane.line; for (const [px, py] of [[12, 16], [size - 12, 16], [12, long - 16], [size - 12, long - 16]]) { ctx.beginPath(); ctx.ellipse(i * size + px, y + py, 3, 6, 0, 0, 7); ctx.fill(); }
    }
  } else { // glow: a dark floor with a lit grid
    ctx.fillStyle = tint(1); ctx.fillRect(0, 0, w, h);
    const across = Math.max(6, Math.round(6 * half / regular));
    ctx.fillStyle = lane.line;
    for (let i = 0; i <= across; i++) ctx.fillRect(i * w / across - 1, 0, 2, h);
    for (let metres = 0; metres < end; metres += half * 2 / across) ctx.fillRect(0, yAt(metres), w, 5);
    const edge = ctx.createLinearGradient(0, 0, w, 0); edge.addColorStop(0, '#2fe6ff'); edge.addColorStop(0.05, '#2fe6ff00'); edge.addColorStop(0.95, '#ff3fb400'); edge.addColorStop(1, '#ff3fb4');
    ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
  }
  // The pin deck is lit, and the arrows, dots and foul line are where every lane has them.
  ctx.fillStyle = lane.deck; ctx.fillRect(0, 0, w, yAt(headY - 0.35));
  ctx.fillStyle = lane.mark;
  const reach = wide ? Math.floor(boards / 10) : 3, step = w / boards, k = h / 4096;
  for (let i = -reach; i <= reach; i++) {
    const x = w / 2 + i * 5 * step, y = yAt(4.6 + Math.abs(i * 5) * 0.06), wing = Math.min(9, perMetre * 0.036);
    ctx.beginPath(); ctx.moveTo(x, y - 46 * k); ctx.lineTo(x - wing, y + 14 * k); ctx.lineTo(x + wing, y + 14 * k); ctx.closePath(); ctx.fill();
  }
  for (const board of [-15, -10, -5, 5, 10, 15]) { ctx.beginPath(); ctx.arc(w / 2 + board * step, yAt(2.1), 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = lane.foul; ctx.fillRect(0, h - h / 410, w, h / 410);
}

// ------------------------------------------------------------------------------------------- painted walls --
// The wall is 44 m wide and 9.6 m high (from -1.6 to 8). M is the picture's scale, X and Y turn metres into it.
export const WALL = {w: 44, h: 9.6, top: 8};
const painter = (ctx, w, h) => {
  const M = w / WALL.w, X = x => w / 2 + x * M, Y = y => (WALL.top - y) * h / WALL.h;
  const sky = stops => { const g = ctx.createLinearGradient(0, 0, 0, Y(0.4)); stops.forEach(([at, colour]) => g.addColorStop(at, colour)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };
  const disc = (x, y, r, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(X(x), Y(y), r * M, 0, 7); ctx.fill(); };
  const poly = (points, colour) => { ctx.fillStyle = colour; ctx.beginPath(); points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); ctx.closePath(); ctx.fill(); };
  const box = (x, y, wide, high, colour) => { ctx.fillStyle = colour; ctx.fillRect(X(x), Y(y + high), wide * M, high * M); };
  /** A row of hills or a skyline of tree tops, from one side to the other. */
  const ridge = (colour, base, height, step, seed, round = false) => {
    const roll = dice(seed); ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = -WALL.w / 2 - step; x <= WALL.w / 2 + step; x += step) {
      const top = base + height * (0.35 + roll() * 0.65);
      if (round) ctx.quadraticCurveTo(X(x), Y(top + height * 0.5), X(x + step / 2), Y(base + height * 0.3));
      else { ctx.lineTo(X(x), Y(top)); ctx.lineTo(X(x + step / 2), Y(base + height * 0.15 * roll())); }
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  };
  const stars = (count, colours, seed, low = 1.6) => { const roll = dice(seed); for (let i = 0; i < count; i++) { ctx.globalAlpha = 0.3 + roll() * 0.7; ctx.fillStyle = colours[i % colours.length]; const x = roll() * w, y = roll() * Y(low), s = 0.7 + roll() * 1.5; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); if (i % 17 === 0) { ctx.fillRect(x - 6, y - 0.6, 12, 1.2); ctx.fillRect(x - 0.6, y - 6, 1.2, 12); } } ctx.globalAlpha = 1; };
  const cloud = (x, y, s, colour) => { ctx.fillStyle = colour; ctx.beginPath(); for (const [dx, dy, r] of [[-1.1, 0, 0.5], [-0.5, 0.25, 0.7], [0.3, 0.3, 0.8], [1, 0.05, 0.55]]) { ctx.moveTo(X(x + dx * s), Y(y + dy * s)); ctx.arc(X(x + dx * s), Y(y + dy * s), r * s * M, 0, 7); } ctx.fill(); ctx.fillRect(X(x - 1.1 * s), Y(y), 2.1 * s * M, 0.5 * s * M); };
  const glow = (x, y, r, colour) => { const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * M); g.addColorStop(0, colour); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(X(x - r), Y(y + r), 2 * r * M, 2 * r * M); };
  return {ctx, w, h, M, X, Y, sky, disc, poly, box, ridge, stars, cloud, glow};
};

const WALLS = {
  starlight({ctx, w, h, X, Y, sky, stars, disc, glow}) {
    sky([[0, '#140a24'], [0.6, '#482674'], [0.92, '#2b1650'], [1, '#10091f']]);
    stars(420, ['#fff4ea', '#5fe0ff', '#ff8a4c', '#fff4ea'], 3);
    glow(-6.2, 4.2, 3, 'rgba(95,224,255,.35)'); disc(-6.2, 4.2, 0.95, '#5fb8e8'); disc(-6.5, 4.45, 0.62, '#7fd0f4');
    ctx.save(); ctx.translate(X(-6.2), Y(4.2)); ctx.rotate(-0.35); ctx.strokeStyle = '#ffc666'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 80, 18, 0, 0.35, 2.8); ctx.stroke(); ctx.restore();
    for (const side of [-1, 1]) for (let line = 0; line < 3; line++) {
      ctx.strokeStyle = ctx.shadowColor = ['#ff8a4c', '#ffc666', '#5fe0ff'][line]; ctx.shadowBlur = 10; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X(0), Y(0.4 - line * 0.2)); ctx.lineTo(X(side * 5.4), Y(0.4 - line * 0.2)); ctx.lineTo(X(side * 8.8), Y(2.7 - line * 0.2)); ctx.lineTo(X(side * 22), Y(2.7 - line * 0.2)); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  },
  beach({ctx, w, X, Y, sky, disc, glow, cloud, ridge, M}) {
    sky([[0, '#4a3a86'], [0.32, '#a24b8c'], [0.62, '#f2726a'], [0.86, '#ffb25e'], [1, '#ffe0a0']]);
    glow(0, 2, 8, 'rgba(255,226,150,.75)'); disc(0, 2.05, 1.9, '#fff0b8'); disc(0, 2.05, 1.62, '#ffe27a');
    cloud(-7, 4.6, 0.9, '#f7a094'); cloud(6.4, 5.1, 1.1, '#e5808f'); cloud(10.5, 3.9, 0.8, '#fbb18e'); cloud(-12, 3.7, 1, '#f0958f');
    ridge('#7a3f78', 1.35, 0.7, 5.5, 5, true);
    const sea = ctx.createLinearGradient(0, Y(1.55), 0, Y(0)); sea.addColorStop(0, '#f7a86c'); sea.addColorStop(0.25, '#3f9fb4'); sea.addColorStop(1, '#17657f');
    ctx.fillStyle = sea; ctx.fillRect(0, Y(1.55), w, Y(-1.6) - Y(1.55));
    const roll = dice(11); ctx.fillStyle = '#fff3c4';
    for (let i = 0; i < 130; i++) { const y = 1.5 - roll() * 1.3, spread = 0.7 + (1.5 - y) * 1.6; ctx.globalAlpha = 0.3 + roll() * 0.5; ctx.fillRect(X((roll() - 0.5) * 2 * spread), Y(y), (0.2 + roll() * 0.7) * M, 2.4); }
    ctx.globalAlpha = 1; ctx.strokeStyle = '#4a2a5a'; ctx.lineWidth = 3;
    for (const [x, y, s] of [[-3.6, 4.3, 12], [-2.9, 4.7, 9], [3.4, 4.9, 11], [4.3, 4.5, 8]]) { ctx.beginPath(); ctx.moveTo(X(x) - s, Y(y) - s * 0.3); ctx.quadraticCurveTo(X(x) - s * 0.4, Y(y) - s * 0.6, X(x), Y(y)); ctx.quadraticCurveTo(X(x) + s * 0.4, Y(y) - s * 0.6, X(x) + s, Y(y) - s * 0.3); ctx.stroke(); }
  },
  frosty({ctx, w, h, X, Y, M, sky, stars, disc, glow, poly, box}) {
    sky([[0, '#081634'], [0.55, '#1c4778'], [1, '#6ea6cc']]); stars(240, ['#ffffff', '#cfe8ff'], 21, 2.4);
    for (const [colour, base, wave] of [['rgba(92,255,190,.34)', 5.2, 1.2], ['rgba(120,190,255,.3)', 6, 2.1]]) {
      const g = ctx.createLinearGradient(0, Y(base + 1.4), 0, Y(base - 1.2)); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, colour); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); for (let x = -22; x <= 22; x += 0.5) ctx.lineTo(X(x), Y(base + 1.3 + Math.sin(x * 0.32 + wave) * 0.7)); for (let x = 22; x >= -22; x -= 0.5) ctx.lineTo(X(x), Y(base - 1 + Math.sin(x * 0.32 + wave) * 0.7)); ctx.fill();
    }
    glow(6.6, 4.6, 2.4, 'rgba(255,255,230,.5)'); disc(6.6, 4.6, 0.72, '#fffbe6');
    const roll = dice(4);
    for (let i = 0; i < 13; i++) { const x = -21 + i * 3.4 + roll() * 1.4, high = 2.2 + roll() * 2, wide = 2.4 + roll() * 1.4; poly([[x - wide, 0.6], [x, high + 0.7], [x + wide, 0.6]], i % 2 ? '#35659a' : '#2c5688'); poly([[x - wide * 0.34, 0.6 + (high + 0.1) * 0.66], [x, high + 0.7], [x + wide * 0.34, 0.6 + (high + 0.1) * 0.66], [x + wide * 0.12, 0.6 + high * 0.56], [x - wide * 0.08, 0.6 + high * 0.68]], '#eef7ff'); }
    ctx.fillStyle = '#d5e8f5'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = -22; x <= 22; x += 1) ctx.lineTo(X(x), Y(1.35 + Math.sin(x * 0.55) * 0.22)); ctx.lineTo(w, h); ctx.fill();
    // A small village with its lights on.
    for (const [x, s] of [[-9.6, 1], [-7.9, 0.8], [-6.5, 1.1], [7.2, 0.9], [8.8, 1.15], [10.5, 0.85]]) { box(x - 0.55 * s, 1.35, 1.1 * s, 0.85 * s, '#6b3a3a'); poly([[x - 0.75 * s, 1.35 + 0.85 * s], [x, 1.35 + 1.55 * s], [x + 0.75 * s, 1.35 + 0.85 * s]], '#f6fbff'); for (const dx of [-0.28, 0.14]) { glow(x + (dx + 0.08) * s, 1.75 + 0.1 * s, 0.4, 'rgba(255,214,120,.8)'); box(x + dx * s, 1.62, 0.18 * s, 0.26 * s, '#ffe08a'); } }
  },
  temple({ctx, w, h, X, Y, M, sky, glow, ridge, box, poly, disc}) {
    sky([[0, '#0c1f2a'], [0.45, '#1f5a4c'], [0.8, '#7fae62'], [1, '#e2cf82']]); glow(0, 3, 9, 'rgba(255,230,140,.42)');
    ridge('#2f6a52', 1.9, 1.5, 3.2, 8, true);
    // A stepped pyramid with a lit doorway, and a waterfall each side.
    for (let step = 0; step < 6; step++) { const half = 5 - step * 0.72; box(-half, 1.1 + step * 0.62, half * 2, 0.66, step % 2 ? '#8d8a68' : '#7d7a5b'); box(-half, 1.1 + step * 0.62 + 0.56, half * 2, 0.1, '#b2ad84'); }
    box(-0.62, 1.1, 1.24, 4.1, '#99946e'); for (let i = 0; i < 20; i++) box(-0.62, 1.1 + i * 0.2, 1.24, 0.05, '#6d6a4c');
    box(-1.1, 4.8, 2.2, 1, '#8d8a68'); box(-1.3, 5.75, 2.6, 0.2, '#b2ad84'); glow(0, 5.2, 1.4, 'rgba(255,170,60,.9)'); box(-0.35, 4.85, 0.7, 0.72, '#ffc45c');
    for (const x of [-9.4, 9.4]) { box(x - 1.2, 1, 2.4, 3.9, '#3c5a44'); const g = ctx.createLinearGradient(0, Y(4.9), 0, Y(1)); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, '#8fd4d8'); ctx.fillStyle = g; ctx.fillRect(X(x - 0.55), Y(4.9), 1.1 * M, 3.9 * M); ctx.fillStyle = '#ffffff99'; for (let i = 0; i < 5; i++) ctx.fillRect(X(x - 0.45 + i * 0.2), Y(4.7 - i * 0.3), 4, 2.4 * M); disc(x, 1.1, 0.9, '#d8f4f2aa'); }
    ridge('#1d4a34', 0.9, 1, 1.9, 15, true); ridge('#12331f', 0.5, 0.8, 1.3, 31, true);
    const roll = dice(9); ctx.strokeStyle = '#1b4a2c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = -21 + i * 1.7, drop = 1 + roll() * 2.4; if (Math.abs(x) < 4) continue; ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.quadraticCurveTo(X(x + 0.4), Y(8 - drop / 2), X(x + 0.1), Y(8 - drop)); ctx.stroke(); }
  },
  sweets({ctx, X, Y, M, sky, cloud, ridge, disc, box, poly, glow}) {
    sky([[0, '#8fd0ff'], [0.5, '#ffc3e0'], [1, '#fff0d8']]);
    ctx.lineWidth = 0.34 * M; ['#ff6f8f', '#ffb14e', '#ffe45c', '#7fdc8a', '#6fc0ff'].forEach((colour, i) => { ctx.strokeStyle = colour; ctx.beginPath(); ctx.arc(X(0), Y(0.2), (6.4 - i * 0.34) * M, Math.PI, 0); ctx.stroke(); });
    cloud(-9, 5.2, 1.3, '#ffffff'); cloud(9.4, 4.8, 1.4, '#fff4fa'); cloud(-14.5, 4, 1.1, '#fff4fa'); cloud(15, 5.6, 1.2, '#ffffff'); cloud(-5.6, 1.9, 1, '#ffffff'); cloud(5.8, 1.9, 1, '#ffffff');
    ridge('#c98cf0', 1.6, 1.3, 4.6, 6, true); ridge('#7fdcc0', 1, 1.1, 3.8, 12, true);
    // Gingerbread houses with icing roofs.
    for (const [x, s] of [[-10.5, 1.3], [-7.6, 1], [7.8, 1.1], [11, 1.35]]) { box(x - 0.8 * s, 1, 1.6 * s, 1.25 * s, '#b86a35'); poly([[x - 1.05 * s, 1 + 1.25 * s], [x, 1 + 2.3 * s], [x + 1.05 * s, 1 + 1.25 * s]], '#fffaf4'); poly([[x - 0.75 * s, 1 + 1.32 * s], [x, 1 + 2.05 * s], [x + 0.75 * s, 1 + 1.32 * s]], '#ff8fbe'); box(x - 0.2 * s, 1, 0.4 * s, 0.7 * s, '#fff0a8'); for (const dx of [-0.55, 0.32]) box(x + dx * s, 1 + 0.62 * s, 0.26 * s, 0.3 * s, '#fff0a8'); for (let i = 0; i < 5; i++) disc(x + (i - 2) * 0.36 * s, 1 + 1.25 * s, 0.09 * s, ['#ff5fa2', '#6fc0ff', '#ffe45c'][i % 3]); }
    ridge('#ff9fc8', 0.6, 0.7, 2.6, 19, true);
  },
  spooky({ctx, X, Y, M, sky, stars, disc, glow, box, poly, ridge}) {
    sky([[0, '#0d0820'], [0.5, '#33206a'], [0.85, '#5c3a86'], [1, '#4a6a4e']]); stars(160, ['#ffffff', '#d9ccff'], 14, 3);
    glow(5.4, 4.3, 5, 'rgba(232,240,190,.45)'); disc(5.4, 4.3, 1.55, '#f2f0cc'); disc(5, 4.7, 0.3, '#dcd9ad'); disc(5.9, 3.9, 0.22, '#dcd9ad'); disc(5.7, 4.9, 0.16, '#dcd9ad');
    ridge('#2a1c4c', 1.2, 1.1, 3.4, 17, true);
    // The manor on its hill.
    ctx.fillStyle = '#150d28'; ctx.beginPath(); ctx.moveTo(X(-11), Y(0)); ctx.quadraticCurveTo(X(-4), Y(2.7), X(3), Y(0)); ctx.fill();
    const dark = '#150d28'; box(-6.6, 1.5, 5, 2, dark); poly([[-7, 3.5], [-4.1, 4.7], [-1.2, 3.5]], dark); for (const [x, high] of [[-7.2, 3.4], [-2, 3], [-4.6, 3.9]]) { box(x, 1.4, 1, high, dark); poly([[x - 0.25, 1.4 + high], [x + 0.5, 2.9 + high], [x + 1.25, 1.4 + high]], dark); }
    for (const [x, y] of [[-6.9, 3.9], [-6, 2.4], [-5.1, 2.4], [-3.4, 2.4], [-2.6, 2.4], [-1.7, 3.5], [-4.3, 4.2], [-6.9, 2.6], [-1.7, 2.2]]) { glow(x + 0.18, y + 0.25, 0.7, 'rgba(255,190,80,.75)'); box(x, y, 0.36, 0.5, '#ffcf6a'); }
    box(-4.4, 1.5, 0.6, 0.8, '#8dff6a88');
    ctx.fillStyle = '#0c0719'; for (const [x, y, s] of [[3.4, 5.2, 0.62], [6.6, 5.6, 0.5], [7.6, 3.2, 0.7], [1.6, 5.9, 0.42], [-9.6, 4.9, 0.6]]) { ctx.beginPath(); ctx.moveTo(X(x), Y(y - 0.18 * s)); ctx.quadraticCurveTo(X(x - 0.5 * s), Y(y - 0.45 * s), X(x - 1.2 * s), Y(y + 0.3 * s)); ctx.quadraticCurveTo(X(x - 0.6 * s), Y(y + 0.28 * s), X(x - 0.16 * s), Y(y + 0.3 * s)); ctx.lineTo(X(x), Y(y + 0.16 * s)); ctx.lineTo(X(x + 0.16 * s), Y(y + 0.3 * s)); ctx.quadraticCurveTo(X(x + 0.6 * s), Y(y + 0.28 * s), X(x + 1.2 * s), Y(y + 0.3 * s)); ctx.quadraticCurveTo(X(x + 0.5 * s), Y(y - 0.45 * s), X(x), Y(y - 0.18 * s)); ctx.fill(); }
    ridge('#1a1230', 0.7, 0.8, 1.6, 23, true); for (let i = 0; i < 5; i++) glow(-18 + i * 9, 1.1, 4, 'rgba(141,255,140,.16)');
  },
  moon({ctx, X, Y, M, sky, stars, disc, glow, ridge, box, poly}) {
    sky([[0, '#02030a'], [0.7, '#0a1226'], [1, '#16203a']]); stars(520, ['#ffffff', '#bcd8ff', '#ffe6c0'], 33, 1.4);
    // Home, a long way off.
    glow(-4.6, 4.1, 4.4, 'rgba(90,170,255,.5)'); disc(-4.6, 4.1, 1.75, '#2c7fd6'); ctx.save(); ctx.beginPath(); ctx.arc(X(-4.6), Y(4.1), 1.75 * M, 0, 7); ctx.clip();
    for (const [x, y, a, b2, colour] of [[-5.4, 4.7, 0.8, 0.5, '#49a860'], [-4, 3.6, 0.7, 0.9, '#49a860'], [-3.5, 4.9, 0.5, 0.35, '#5bb56a'], [-5.8, 3.5, 0.5, 0.3, '#49a860']]) { ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(X(x), Y(y), a * M, b2 * M, 0.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffffffcc'; for (const [x, y, a] of [[-5, 5.1, 0.9], [-4.2, 4.2, 1.1], [-5.1, 3.2, 0.8]]) { ctx.beginPath(); ctx.ellipse(X(x), Y(y), a * M, 0.13 * M, -0.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#020610a8'; ctx.beginPath(); ctx.arc(X(-3.7), Y(3.75), 2 * M, 0, 7); ctx.arc(X(-5), Y(4.4), 1.95 * M, 0, 7, true); ctx.fill('evenodd'); ctx.restore();
    disc(9, 5, 0.5, '#e8a06a'); ctx.strokeStyle = '#f2d2a4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(X(9), Y(5), 0.95 * M, 0.2 * M, -0.3, 0, 7); ctx.stroke(); disc(9, 5.08, 0.44, '#e8a06a');
    ridge('#565b6c', 1.2, 1.2, 4.4, 27, true); ridge('#747a8c', 0.8, 0.8, 3.1, 44, true);
    for (const [x, s] of [[8.4, 1.3], [10.8, 0.9], [-10.4, 1.1]]) { ctx.fillStyle = '#dfe6f2'; ctx.beginPath(); ctx.arc(X(x), Y(1.2), s * M, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#58b8ff'; for (const a of [-0.55, 0, 0.55]) ctx.fillRect(X(x + a * s) - 7, Y(1.2 + s * 0.45), 14, 11); }
  },
  city({ctx, w, h, X, Y, M, sky, stars, disc, glow, box}) {
    sky([[0, '#0c0424'], [0.45, '#4a1470'], [0.8, '#c22d8c'], [1, '#ff8a5c']]); stars(220, ['#ffffff', '#2fe6ff', '#ffb8ec'], 51, 3.4);
    glow(0, 2.6, 7, 'rgba(255,90,170,.6)'); const g = ctx.createLinearGradient(0, Y(5.4), 0, Y(0.4)); g.addColorStop(0, '#ffe95c'); g.addColorStop(0.5, '#ff7a5c'); g.addColorStop(1, '#ff3fb4');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(0), Y(2.7), 2.6 * M, 0, 7); ctx.fill(); ctx.fillStyle = '#7a1e80'; for (let i = 0; i < 7; i++) ctx.fillRect(X(-2.8), Y(2.9 - i * 0.36), 5.6 * M, (0.05 + i * 0.028) * M);
    const roll = dice(61);
    for (const [colour, low, tall, lit] of [['#3a1664', 1.6, 2.6, '#ff7ad0'], ['#1d0a40', 1.2, 2.2, '#2fe6ff']]) for (let x = -22; x < 22;) { const wide = 0.8 + roll() * 1.3, high = low + roll() * tall * Math.min(1, 0.35 + Math.abs(x) / 9); box(x, 0, wide + 0.02, high, colour); ctx.fillStyle = lit; for (let wy = 0.8; wy < high - 0.25; wy += 0.28) for (let wx = 0.14; wx < wide - 0.16; wx += 0.26) if (roll() < 0.42) { ctx.globalAlpha = 0.45 + roll() * 0.55; ctx.fillRect(X(x + wx), Y(wy + 0.12), 0.1 * M, 0.12 * M); } ctx.globalAlpha = 1; if (roll() < 0.3) box(x + wide / 2, high, 0.05, 0.6, colour); x += wide; }
  },
};

export function wallPicture(name) {
  return canvasTexture(2048, 448, (ctx, w, h) => WALLS[name](painter(ctx, w, h)));
}

// ------------------------------------------------------------------------------------- beside the lanes --
/** Collects simple shapes and bakes them, coloured, into one mesh for the lit ones and one for the glowing ones. */
function bits() {
  const lit = [], glowing = [], matrix = new THREE.Matrix4(), spin = new THREE.Quaternion(), euler = new THREE.Euler(), tint = new THREE.Color();
  const add = (geometry, colour, x, y, z, {scale = 1, turn = [0, 0, 0], glow = false} = {}) => {
    const size = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale);
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    part.applyMatrix4(matrix.compose(new THREE.Vector3(x, y, z), spin.setFromEuler(euler.set(...turn)), size));
    if (geometry.userData.flat !== false) part.computeVertexNormals();
    (glow ? glowing : lit).push([part, tint.set(colour).toArray()]);
  };
  const bake = (parts, material) => {
    const count = parts.reduce((sum, [part]) => sum + part.attributes.position.count, 0);
    if (!count) return undefined;
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), colour = new Float32Array(count * 3);
    let at = 0;
    for (const [part, rgb] of parts) {
      position.set(part.attributes.position.array, at * 3); normal.set(part.attributes.normal.array, at * 3);
      for (let i = 0; i < part.attributes.position.count; i++) colour.set(rgb, (at + i) * 3);
      at += part.attributes.position.count; part.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    for (const [name, array] of [['position', position], ['normal', normal], ['color', colour]]) geometry.setAttribute(name, new THREE.BufferAttribute(array, 3));
    return new THREE.Mesh(geometry, material);
  };
  return {add, meshes: () => [bake(lit, new THREE.MeshLambertMaterial({vertexColors: true})), bake(glowing, new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false}))].filter(Boolean)};
}

const cylinder = (top, bottom, high, sides = 8) => new THREE.CylinderGeometry(top, bottom, high, sides).translate(0, high / 2, 0);
const cone = (radius, high, sides = 8) => new THREE.ConeGeometry(radius, high, sides).translate(0, high / 2, 0);
const ball = (radius, sides = 10) => new THREE.SphereGeometry(radius, sides, Math.max(5, sides * 0.7 | 0));
const dome = (radius, sides = 12) => new THREE.SphereGeometry(radius, sides, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const block = (x, y, z) => new THREE.BoxGeometry(x, y, z).translate(0, y / 2, 0);

/** Places down both sides of the lanes, nearest the bowler first: fn(x, z, side, roll, index). */
function along(edge, end, {from = -2, step = 2.4, spread = 3.2, seed = 1, near = 0.5}, fn) {
  const roll = dice(seed);
  let index = 0;
  for (const side of [-1, 1]) for (let z = from; z > -end + 0.4; z -= step) fn(side * (edge + near + roll() * spread), z - roll() * step * 0.5, side, roll, index++);
}

const G = -0.25; // the ground beside the lanes, a little below them
const PROPS = {
  starlight({add}, {end}) {
    const lamp = cone(0.2, 0.26, 10), bulb = ball(0.08, 8), cord = cylinder(0.008, 0.008, 3, 4);
    for (const x of [-3.4, -1.7, 1.7, 3.4]) for (const z of [-7, -12, -17]) { add(cord, '#120a20', x, 2.55, z); add(lamp, (x > 0) === (Math.abs(x) > 2) ? '#ff8a4c' : '#5fe0ff', x, 2.3, z); add(bulb, '#fff2c8', x, 2.28, z, {glow: true}); }
    const facet = ball(0.42, 14), roll = dice(6); add(cord, '#120a20', 0, 4.2, -end + 2.2); add(facet, '#9fb6d8', 0, 3.8, -end + 2.2);
    for (let i = 0; i < 46; i++) { const a = roll() * 6.28, b = Math.acos(2 * roll() - 1); add(block(0.07, 0.07, 0.02), ['#ffffff', '#5fe0ff', '#ffc666', '#ff8a4c'][i % 4], Math.sin(b) * Math.cos(a) * 0.42, 3.8 + Math.cos(b) * 0.42, -end + 2.2 + Math.sin(b) * Math.sin(a) * 0.42, {turn: [0, a, 0], glow: true}); }
  },
  beach({add}, {edge, end}) {
    const trunk = cylinder(0.08, 0.12, 0.62, 7), leaf = cone(0.2, 1.35, 4), nut = ball(0.1, 7);
    along(edge, end, {step: 4.1, spread: 3.4, seed: 2, near: 0.7}, (x, z, side, roll, i) => {
      if (i % 3 === 2) { // a parasol and a lounger
        add(cylinder(0.025, 0.025, 1.7, 5), '#fff6dc', x, G, z); const dish = cone(0.95, 0.42, 10); add(dish, ['#ff6f6f', '#2bb3c9'][i % 2], x, G + 1.45, z); add(cone(0.5, 0.24, 10), '#fff6dc', x, G + 1.67, z);
        add(block(0.45, 0.08, 1.1), '#fff6dc', x + side * 0.8, G + 0.2, z); add(block(0.45, 0.6, 0.08), '#ff9c5c', x + side * 0.8, G + 0.2, z + 0.5, {turn: [0.5, 0, 0]}); return;
      }
      const lean = side * -0.09; let px = x, py = G; const tall = 5 + (roll() * 2 | 0);
      for (let part = 0; part < tall; part++) { add(trunk, part % 2 ? '#8a5a3a' : '#9c6843', px, py, z, {turn: [0, 0, lean * (1 + part * 0.35)], scale: [1 - part * 0.07, 1, 1 - part * 0.07]}); py += 0.55; px -= Math.sin(lean * (1 + part * 0.35)) * 0.6; }
      for (let k = 0; k < 8; k++) { const a = k * 0.785 + roll() * 0.3; add(leaf, k % 2 ? '#2f9a5c' : '#3fb56c', px + Math.cos(a) * 0.12, py, z + Math.sin(a) * 0.12, {turn: [Math.sin(a) * 1.95, 0, -Math.cos(a) * 1.95], scale: [1, 1, 0.32]}); }
      for (let k = 0; k < 3; k++) add(nut, '#6b4326', px + Math.cos(k * 2.1) * 0.14, py - 0.08, z + Math.sin(k * 2.1) * 0.14);
    });
    const shell = dome(0.12, 7); along(edge, end, {from: 1, step: 1.3, spread: 4, seed: 8, near: 0.2}, (x, z, side, roll, i) => add(shell, ['#ffffff', '#ff9c8a', '#ffd9b0'][i % 3], x, G, z, {scale: [1 + roll(), 0.7, 1]}));
  },
  frosty({add}, {edge, end}) {
    const LIGHTS = ['#ff4d5e', '#ffd84d', '#4dd2ff', '#6dff8a'];
    along(edge, end, {step: 2.5, spread: 3.6, seed: 5, near: 0.7}, (x, z, side, roll, i) => {
      if (i % 5 === 3) { // a snowman
        for (const [y, r] of [[0.32, 0.4], [0.9, 0.29], [1.32, 0.2]]) add(ball(r, 10), '#ffffff', x, G + y, z);
        add(cone(0.04, 0.24, 6), '#ff8a3c', x, G + 1.32, z + 0.18, {turn: [Math.PI / 2, 0, 0]}); add(cylinder(0.15, 0.15, 0.22, 8), '#1c2440', x, G + 1.48, z); add(cylinder(0.24, 0.24, 0.03, 10), '#1c2440', x, G + 1.47, z); add(cylinder(0.22, 0.22, 0.08, 9), '#d6293f', x, G + 1.1, z);
        for (const dx of [-0.07, 0.07]) add(ball(0.028, 5), '#1c2440', x + dx, G + 1.38, z + 0.18); return;
      }
      const s = 0.85 + roll() * 0.7; add(cylinder(0.09, 0.11, 0.4, 6), '#6b4a34', x, G, z, {scale: s});
      for (const [y, r, t] of [[0.3, 0.78, 0.95], [0.85, 0.6, 0.85], [1.35, 0.42, 0.75]]) { add(cone(r, t, 9), '#1f7a54', x, G + y * s, z, {scale: s}); add(cone(r * 0.62, t * 0.5, 9), '#f2faff', x, G + (y + t * 0.52) * s, z, {scale: s}); }
      for (let k = 0; k < 13; k++) { const a = k * 2.4, up = k / 13; add(ball(0.045, 5), LIGHTS[k % 4], x + Math.cos(a) * (0.72 - up * 0.56) * s, G + (0.42 + up * 1.45) * s, z + Math.sin(a) * (0.72 - up * 0.56) * s, {glow: true}); }
      add(ball(0.1, 6), '#ffe27a', x, G + 2.14 * s, z, {glow: true});
      if (i % 2) for (const [dx, c, d] of [[0.7, '#d6293f', '#ffe27a'], [-0.62, '#2f8fd6', '#ffffff']]) { const p = 0.3 + roll() * 0.14; add(block(p, p, p), c, x + dx * s, G, z + 0.55); add(block(p * 1.04, p * 1.04, 0.07), d, x + dx * s, G, z + 0.55); add(block(0.07, p * 1.04, p * 1.04), d, x + dx * s, G, z + 0.55); }
    });
    // Strings of lights over the lanes.
    for (const z of [-5.5, -10.5, -15.5]) { for (const side of [-1, 1]) { add(cylinder(0.05, 0.05, 3.5, 6), '#d6293f', side * (edge + 0.25), G, z); add(ball(0.1, 7), '#ffffff', side * (edge + 0.25), G + 3.5, z); } const wide = edge + 0.25; for (let k = 0; k <= 26; k++) { const t = k / 13 - 1; add(ball(0.055, 5), LIGHTS[k % 4], t * wide, G + 2.75 + t * t * 0.7, z, {glow: true}); } }
  },
  temple({add}, {edge, end}) {
    along(edge, end, {step: 3.7, spread: 0.3, seed: 3, near: 0.55}, (x, z, side, roll, i) => { // pillars with torches
      const parts = i % 3 === 1 ? 2 : 4; add(block(0.9, 0.25, 0.9), '#7d7a5b', x, G, z);
      for (let k = 0; k < parts; k++) add(cylinder(0.3, 0.33, 0.62, 8), k % 2 ? '#99946e' : '#8a8662', x + (k ? (roll() - 0.5) * 0.05 : 0), G + 0.25 + k * 0.62, z, {turn: [0, roll(), 0]});
      if (parts === 4) add(block(0.85, 0.22, 0.85), '#a8a27a', x, G + 2.73, z); add(cone(0.34, 0.2, 7), '#3f7a3a', x + 0.16, G + 0.25 + parts * 0.62, z, {turn: [0, 0, 0.3]});
      const tx = x - side * 0.42; add(cylinder(0.09, 0.04, 0.36, 6), '#4a3322', tx, G + 1.35, z); add(cone(0.12, 0.42, 6), '#ff8a24', tx, G + 1.68, z, {glow: true}); add(cone(0.065, 0.26, 6), '#ffe27a', tx, G + 1.7, z + 0.06, {glow: true});
    });
    along(edge, end, {from: 0.5, step: 1.15, spread: 4.4, seed: 12, near: 1.2}, (x, z, side, roll, i) => { // ferns and big leaves
      const s = 0.7 + roll() * 0.9; for (let k = 0; k < 6; k++) { const a = k * 1.05 + roll(); add(cone(0.16, 1.05, 4), ['#2f7a3c', '#3f9a4a', '#256a38'][(i + k) % 3], x + Math.cos(a) * 0.08, G, z + Math.sin(a) * 0.08, {turn: [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85], scale: [s, s, s * 0.4]}); }
      if (i % 7 === 0) add(ball(0.13, 7), '#ff6fa8', x, G + 0.75 * s, z);
    });
    for (const side of [-1, 1]) { const x = side * (edge + 1.9), z = -end + 3.6; // a carved stone head each side of the pins
      add(block(1.5, 1.9, 1.2), '#8a8662', x, G, z); add(block(1.75, 0.35, 1.35), '#a8a27a', x, G + 1.9, z); add(block(0.3, 0.75, 0.3), '#99946e', x, G + 0.75, z + 0.65); add(block(1.2, 0.16, 0.2), '#6d6a4c', x, G + 1.45, z + 0.62); add(block(0.8, 0.16, 0.2), '#4a4834', x, G + 0.42, z + 0.6);
      for (const dx of [-0.38, 0.38]) add(block(0.26, 0.18, 0.1), '#ffb03c', x + dx, G + 1.2, z + 0.6, {glow: true}); }
  },
  sweets({add}, {edge, end}) {
    const COL = ['#ff5fa2', '#6fc0ff', '#ffd84d', '#8ee07a', '#c98cf0'];
    along(edge, end, {step: 2.1, spread: 3.4, seed: 6, near: 0.7}, (x, z, side, roll, i) => {
      const colour = COL[i % 5], kind = i % 4;
      if (kind === 0 || kind === 2) { // a lollipop with a swirl
        const tall = 1.5 + roll() * 0.9, r = 0.5 + roll() * 0.18; add(cylinder(0.05, 0.05, tall, 6), '#ffffff', x, G, z); add(new THREE.CylinderGeometry(r, r, 0.14, 20), colour, x, G + tall + r * 0.8, z, {turn: [Math.PI / 2, 0, 0]});
        for (const [k, c] of [[0.76, '#ffffff'], [0.54, colour], [0.3, '#ffffff']]) add(new THREE.CylinderGeometry(r * k, r * k, 0.15 + (1 - k) * 0.03, 18), c, x + (0.76 - k) * 0.09, G + tall + r * 0.8, z, {turn: [Math.PI / 2, 0, 0]});
      } else if (kind === 1) { // a cupcake
        add(new THREE.CylinderGeometry(0.42, 0.3, 0.42, 12).translate(0, 0.21, 0), '#8a5230', x, G, z); for (const [y, r] of [[0.42, 0.46], [0.66, 0.35], [0.86, 0.22]]) add(dome(r, 12), i % 8 === 1 ? '#fff4fa' : '#ff9cc6', x, G + y, z, {scale: [1, 0.72, 1]}); add(ball(0.1, 8), '#e2344e', x, G + 1.05, z);
      } else { // a candy cane
        for (let k = 0; k < 7; k++) add(cylinder(0.08, 0.08, 0.24, 8), k % 2 ? '#ffffff' : '#e2344e', x, G + k * 0.23, z); for (let k = 0; k < 7; k++) { const a = Math.PI - k * 0.5; add(ball(0.085, 7), k % 2 ? '#e2344e' : '#ffffff', x + 0.24 + Math.cos(a) * 0.24, G + 1.66 + Math.sin(a) * 0.24, z); }
      }
    });
    along(edge, end, {from: 1, step: 0.95, spread: 4.4, seed: 16, near: 0.25}, (x, z, side, roll, i) => { const s = 0.16 + roll() * 0.2; add(dome(s, 9), COL[(i * 2) % 5], x, G, z, {scale: [1, 1.25, 1]}); });
  },
  spooky({add}, {edge, end}) {
    along(edge, end, {step: 2.2, spread: 3, seed: 7, near: 0.6}, (x, z, side, roll, i) => {
      if (i % 4 === 0) { // a bare tree
        add(cylinder(0.09, 0.2, 1.7, 6), '#3a2a3c', x, G, z); for (let k = 0; k < 7; k++) { const a = k * 0.9 + roll(), y = 1 + k * 0.12; add(cylinder(0.02, 0.06, 0.95, 5), '#3a2a3c', x, G + y, z, {turn: [Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95]}); }
      } else if (i % 4 === 2) { // a pumpkin with a lit face
        const s = 0.8 + roll() * 0.5; for (let k = 0; k < 6; k++) add(ball(0.24, 8), k % 2 ? '#ff8a2c' : '#f07818', x + Math.cos(k * 1.05) * 0.15 * s, G + 0.24 * s, z + Math.sin(k * 1.05) * 0.15 * s, {scale: [s, s * 0.95, s]}); add(cylinder(0.03, 0.05, 0.16, 5), '#4a7a34', x, G + 0.44 * s, z);
        const front = z + 0.38 * s; for (const dx of [-0.13, 0.13]) add(cone(0.075, 0.13, 3), '#ffe27a', x + dx * s, G + 0.27 * s, front, {scale: s, glow: true}); add(block(0.3, 0.06, 0.03), '#ffe27a', x, G + 0.13 * s, front, {scale: s, glow: true});
      } else { const high = 0.55 + roll() * 0.35, tilt = (roll() - 0.5) * 0.3; add(block(0.52, high, 0.14), '#77768a', x, G - 0.05, z, {turn: [0, 0, tilt]}); add(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 12), '#77768a', x - Math.sin(tilt) * high, G - 0.05 + high, z, {turn: [Math.PI / 2, 0, 0]}); add(block(0.26, 0.05, 0.02), '#4c4b5e', x, G + high * 0.62, z + 0.08, {turn: [0, 0, tilt]}); add(block(0.05, 0.26, 0.02), '#4c4b5e', x, G + high * 0.48, z + 0.08, {turn: [0, 0, tilt]}); }
    });
    for (const z of [-4.5, -9.5, -14.5]) for (const side of [-1, 1]) { const x = side * (edge + 0.22); add(cylinder(0.035, 0.05, 1.7, 6), '#120c1e', x, G, z); add(block(0.24, 0.3, 0.24), '#8dff6a', x, G + 1.7, z, {glow: true}); add(cone(0.24, 0.18, 4), '#120c1e', x, G + 2, z, {turn: [0, 0.785, 0]}); }
  },
  moon({add}, {edge, end}) {
    along(edge, end, {step: 1.9, spread: 4, seed: 9, near: 0.5}, (x, z, side, roll, i) => { const s = 0.2 + roll() * 0.42; add(new THREE.DodecahedronGeometry(s, 0), ['#9aa0b0', '#7f8596', '#b2b7c4'][i % 3], x, G + s * 0.4, z, {turn: [roll() * 3, roll() * 3, 0], scale: [1.2, 0.8, 1]}); if (i % 3 === 0) add(new THREE.TorusGeometry(0.62, 0.13, 5, 16), '#a7acba', x + side * 0.8, G, z + 0.7, {turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.6]}); });
    for (const [side, z, r] of [[-1, -8.5, 1.15], [1, -13, 1.35], [-1, -15.6, 0.95]]) { const x = side * (edge + 2.2); add(dome(r, 16), '#e6ecf6', x, G, z); add(new THREE.TorusGeometry(r, 0.08, 6, 20), '#58b8ff', x, G + 0.06, z, {turn: [Math.PI / 2, 0, 0], glow: true}); add(block(0.5, 0.75, 0.3), '#c2cad8', x, G, z + r * 0.92); add(block(0.3, 0.52, 0.04), '#ffcf7a', x, G + 0.08, z + r * 0.92 + 0.15, {glow: true}); for (const a of [-0.7, 0.7]) add(ball(0.13, 8), '#ffcf7a', x + Math.sin(a) * r * 0.86, G + r * 0.45, z + Math.cos(a) * r * 0.86, {glow: true}); }
    { const x = edge + 2, z = -7.2; // the rocket
      add(cylinder(0.42, 0.48, 1.9, 14), '#f4f7fc', x, G + 0.45, z); add(cone(0.42, 0.85, 14), '#ff7a2f', x, G + 2.35, z); add(cylinder(0.3, 0.44, 0.3, 12), '#3c465c', x, G + 0.2, z); add(ball(0.17, 10), '#58b8ff', x - 0.2, G + 1.8, z + 0.36, {glow: true}); for (let k = 0; k < 3; k++) add(block(0.08, 0.95, 0.6), '#ff7a2f', x + Math.cos(k * 2.1 + 0.5) * 0.55, G, z + Math.sin(k * 2.1 + 0.5) * 0.55, {turn: [0, -k * 2.1 + 1.07, 0]}); }
    { const x = -edge - 1.6, z = -4.6; add(cylinder(0.05, 0.09, 1.1, 6), '#c2cad8', x, G, z); add(new THREE.SphereGeometry(0.6, 14, 5, 0, Math.PI * 2, 0, 0.95), '#e6ecf6', x, G + 1.5, z, {turn: [2.5, 0, 0.3]}); add(ball(0.07, 6), '#ff4d5e', x, G + 1.55, z + 0.4, {glow: true}); }
  },
  city({add}, {edge, end, half}) {
    // Gates of light over the lane, turn about in pink and blue.
    [-4.6, -8.2, -11.8, -15.2].forEach((z, i) => { const colour = i % 2 ? '#2fe6ff' : '#ff3fb4', x = half + 0.29, high = 2.5 + half * 0.5; for (const side of [-1, 1]) add(block(0.05, high, 0.05), colour, side * x, 0, z, {glow: true}); add(block(x * 2 + 0.05, 0.05, 0.05), colour, 0, high, z, {glow: true}); });
    along(edge, end, {step: 2.6, spread: 2.4, seed: 10, near: 0.8}, (x, z, side, roll, i) => {
      const wide = 0.9 + roll() * 0.7, high = 1.2 + roll() * 2, colour = ['#ff3fb4', '#2fe6ff', '#ffe95c', '#a86bff'][i % 4]; add(block(wide, high, 0.9), '#1d1040', x, G, z); add(block(wide + 0.06, 0.06, 0.96), colour, x, G + high, z, {glow: true}); for (const dx of [-0.5, 0.5]) add(block(0.05, high, 0.05), colour, x + dx * wide, G, z + 0.46, {glow: true});
      for (let wy = 0.35; wy < high - 0.2; wy += 0.36) for (let k = 0; k < 3; k++) if (roll() < 0.6) add(block(0.17, 0.17, 0.02), roll() < 0.5 ? '#ffd27a' : colour, x + (k - 1) * wide * 0.3, G + wy, z + 0.46, {glow: true});
    });
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) add(block(0.04, 0.02, end + 2), k % 2 ? '#ff3fb4' : '#2fe6ff', side * (edge + 0.5 + k * 1.3), G, -end / 2 + 1, {glow: true});
  },
};

/** What stands beside the lanes. `edge` is where the lanes end, `end` how long they are, `half` half the main lane. */
export function sceneryMeshes(name, place) {
  const kit = bits();
  PROPS[name]?.(kit, place);
  return kit.meshes();
}

// --------------------------------------------------------------------------------------- things in the air --
let dot;
const softDot = () => dot ??= canvasTexture(64, 64, (ctx, w) => { const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#ffffffd8'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, w); });

/** Snow, fireflies or dust, drifting for ever inside a box round the lanes. */
export function drifting(drift, {compact, width, end}) {
  const count = compact ? Math.round(drift.count * 0.45) : drift.count, roll = dice(77);
  const base = Array.from({length: count}, () => [(roll() - 0.5) * width, roll() * 5, 2 - roll() * (end + 2), roll() * 6.28, 0.6 + roll() * 0.8]);
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', position);
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({map: softDot(), color: drift.colour, size: drift.size, transparent: true, depthWrite: false, opacity: 0.9, blending: drift.glow ? THREE.AdditiveBlending : THREE.NormalBlending}));
  points.frustumCulled = false;
  const update = seconds => {
    base.forEach(([x, y, z, phase, pace], i) => position.setXYZ(i, x + Math.sin(seconds * 0.7 * pace + phase) * drift.sway, (((y - seconds * drift.fall * pace) % 5) + 5) % 5, z + Math.cos(seconds * 0.4 * pace + phase) * drift.sway));
    position.needsUpdate = true;
  };
  update(0);
  return {points, update};
}

/** A shower of colour out of the pins: `go` starts it, `update` returns false once it has all landed. */
export function celebration(colours, compact, scale = 1) {
  const count = compact ? 60 : 170, roll = Math.random, FALL = 4.4, DRAG = 1.7, LIFE = 2.6;
  const material = new THREE.MeshBasicMaterial({side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: false});
  const paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05 * scale, 0.085 * scale), material, count), place = new THREE.Object3D(), tint = new THREE.Color();
  paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < count; i++) paper.setColorAt(i, tint.set(colours[i % colours.length]));
  paper.frustumCulled = false; paper.visible = false; paper.count = 0;
  let started = 0, pieces = [];
  return {
    paper,
    /** From the pins, up and out towards the bowler. */
    go(now, {x = 0, z, spread = 0.5, strength = 1}) {
      started = now; paper.visible = true; paper.count = Math.round(count * Math.min(1, strength));
      const either = () => (roll() - 0.5) * 2;
      pieces = Array.from({length: paper.count}, () => ({ x: x + either() * spread, y: 0.1 + roll() * 0.3, z: z + 0.2 + roll() * 0.5,
        vx: either() * 2.1 * scale, vy: (1.6 + roll() * 3.6) * scale, vz: (0.1 + roll() * 1.9) * scale, turn: roll() * 6.28, spin: either() * 9, tip: either() * 7 }));
    },
    update(now) {
      if (!paper.visible) return false;
      const t = (now - started) / 1000;
      if (t > LIFE) { paper.visible = false; return false; }
      // Paper slows as it flies, then flutters down.
      const flown = (1 - Math.exp(-DRAG * t)) / DRAG, fall = FALL * scale;
      pieces.forEach((piece, i) => {
        place.position.set(piece.x + piece.vx * flown + Math.sin(piece.turn + t * 5) * 0.03, Math.max(0.02, piece.y + (piece.vy + fall / DRAG) * flown - fall / DRAG * t), piece.z + piece.vz * flown);
        place.rotation.set(piece.turn + piece.tip * t, piece.turn, piece.spin * t);
        place.updateMatrix(); paper.setMatrixAt(i, place.matrix);
      });
      paper.instanceMatrix.needsUpdate = true;
      material.opacity = Math.min(1, (LIFE - t) / 0.6);
      return true;
    },
    stop() { paper.visible = false; },
  };
}
