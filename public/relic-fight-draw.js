// Relic Riot fights: pictures drawn in code, and the flat 2D version of the arena.
// Built from the look test (prototypes/relic-riot-fights/faces.js and flat.js). A standee face is the character's
// existing Moonmoss portrait (public/card-table/<id>.webp, recorded in docs/BRANDING_ASSETS.md) inside an arched card
// with Relic Riot's gold frame. Every other picture here (floor, sparks, hearts, chains, clouds, lightning, dust,
// trellis) is drawn in code: no new files. The flat version draws the same frame with the same camera maths, and is
// used when the TV cannot draw 3D, loses its graphics context, is too slow, or asks for reduced motion.
import {STANDEE, cameraPose, makeProjector} from './relic-fight-motion.js';

const ART = '/card-table/';
export const CASTING = new Set(['lantern', 'brass', 'cloud', 'spore']);
const KNOWN = new Set(['lantern', 'brass', 'cloud', 'spore', 'wizard', 'kite', 'troll', 'slime', 'goblin', 'moth', 'golem', 'ghost']);
export const artUrl = (id, cast) => cast ? `${ART}hero-poses/${id}-cast.webp` : `${ART}${id}.webp`;
export const DECK_BACK = `${ART}moonmoss-deck-back.webp`;

export function loadImage(url) {
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url;
  });
}

function canvasOf(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

function archPath(g, inset, bottom) {
  const {w, r, px} = STANDEE;
  const W = w * px, cy = r * px;
  g.beginPath();
  g.moveTo(inset, bottom);
  g.lineTo(inset, cy);
  g.arc(W / 2, cy, r * px - inset, Math.PI, 0);
  g.lineTo(W - inset, bottom);
  g.closePath();
}

/** The same foil artwork is baked once per portrait for the 3D ring and the flat fallback.
 * Leave the silhouette and name plate where the projector expects them. */
export function drawFace(img, hero, fonts) {
  const {w, h, px} = STANDEE;
  return canvasOf(w * px, h * px, (g, W, H) => {
    const colour = /^#[0-9a-f]{6}$/i.test(hero?.colour ?? '') ? hero.colour : '#eecb85';
    const mid = W / 2;
    const foil = g.createLinearGradient(0, 40, W, H);
    ['#7e441e', '#ffc076', '#fff2b4', '#a8602b', '#ffd284', '#fff3b4', '#ad602c', '#ffda95'].forEach((c, i) => foil.addColorStop(i / 7, c));
    const rim = (inset, fill) => { archPath(g, inset, H - inset); g.fillStyle = fill; g.fill(); };
    g.fillStyle = '#351927'; g.fillRect(0, 0, W, H);
    rim(4, foil);
    rim(15, '#351927');
    rim(20, colour);

    // Keep a dark inner edge even for very pale characters.
    archPath(g, 27, 535); g.save(); g.clip();
    g.fillStyle = '#241f30'; g.fillRect(0, 0, W, H);
    if (img) {
      g.drawImage(img, (W - 512) / 2, 23, 512, 512);
      const v = g.createRadialGradient(mid, 276, 130, mid, 276, 300);
      v.addColorStop(0, 'rgba(27,23,39,0)'); v.addColorStop(1, 'rgba(27,23,39,.68)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = colour; g.globalAlpha = .35;
      g.beginPath(); g.arc(mid, 300, 150, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#f7f1e6'; g.font = `800 150px ${fonts.display}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((hero?.name ?? '?')[0], mid, 310);
    }
    g.restore();
    archPath(g, 27, 535); g.lineWidth = 5; g.strokeStyle = '#351927'; g.stroke();

    // A pair of engraved wings rises from the plate. The faceted four-point gem
    // repeats the Moonmoss deck back without lettering over the illustration.
    const plate = g.createLinearGradient(0, 534, 0, H);
    plate.addColorStop(0, '#46283e'); plate.addColorStop(.5, '#191526'); plate.addColorStop(1, '#282036');
    g.fillStyle = plate; g.fillRect(25, 534, W - 50, H - 560);
    g.lineWidth = 8; g.strokeStyle = '#351927'; g.strokeRect(25, 534, W - 50, H - 560);
    g.lineWidth = 4; g.strokeStyle = foil; g.strokeRect(25, 534, W - 50, H - 560);
    for (const side of [-1, 1]) {
      g.save(); g.translate(mid, 534); g.scale(side, 1);
      g.fillStyle = foil;
      g.beginPath(); g.moveTo(0, -21); g.lineTo(54, -10); g.lineTo(135, -10);
      g.quadraticCurveTo(213, -10, 238, -93); g.lineTo(238, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      g.strokeStyle = '#351927'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(190, -11); g.lineTo(225, -42); g.lineTo(225, -11); g.closePath();
      g.fillStyle = colour; g.fill();
      for (const y of [-10, 120]) {
        star(g, 230, y, 16, 9, 4); g.fillStyle = '#351927'; g.fill();
        star(g, 230, y, 10, 5, 4); g.fillStyle = '#fff0af'; g.fill();
      }
      g.restore();
    }
    star(g, mid, 529, 40, 19, 4); g.strokeStyle = '#351927'; g.lineWidth = 7; g.stroke();
    g.fillStyle = foil; g.fill();
    star(g, mid, 529, 24, 10, 4); g.lineWidth = 4; g.stroke(); g.fillStyle = colour; g.fill();
    star(g, mid, 529, 12, 5, 4); g.fillStyle = '#fffadb'; g.fill();

    g.textAlign = 'center'; g.textBaseline = 'middle';
    const name = hero?.name ?? '';
    // Screen audit (22 December 2026): the 28px title line under the name drew about 7px tall on a 720p TV, too small
    // to read and already on the seat plate above, so the plate now carries the name alone, as large as it fits.
    let size = 74;
    g.font = `800 ${size}px ${fonts.display}`;
    while (g.measureText(name).width > W - 70 && size > 30) g.font = `800 ${--size}px ${fonts.display}`;
    g.fillStyle = '#fff4df'; g.fillText(name, mid, 612);
  });
}

/** Draws every face the table needs (and the casting pose for the four that have one). */
export async function prepareArt(seats, fonts) {
  const faces = {}, castFaces = {};
  await Promise.all(seats.map(async seat => {
    if (faces[seat.heroId]) return;
    const known = KNOWN.has(seat.heroId);
    faces[seat.heroId] = drawFace(known ? await loadImage(artUrl(seat.heroId)) : null, seat.hero, fonts);
    if (known && CASTING.has(seat.heroId)) castFaces[seat.heroId] = drawFace(await loadImage(artUrl(seat.heroId, true)), seat.hero, fonts);
  }));
  const deckBack = await loadImage(DECK_BACK) ?? canvasOf(124, 168, g => { g.fillStyle = '#3a3044'; g.fillRect(0, 0, 124, 168); });
  return {faces, castFaces, deckBack, sprites:makeSprites()};
}

function star(g, cx, cy, R, r, n, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
}
const sprite = (size, draw) => canvasOf(size, size, (g, s) => draw(g, s));

/** The effect pictures, drawn once. White where they are tinted. */
export function makeSprites() {
  return {
    burst:sprite(256, (g, s) => {
      star(g, s / 2, s / 2, s * .48, s * .2, 9, .2); g.fillStyle = '#ffffff'; g.fill();
      g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke();
      star(g, s / 2, s / 2, s * .26, s * .12, 7, .5); g.fill();
    }),
    glow:sprite(128, (g, s) => {
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, s, s);
    }),
    heart:sprite(128, (g, s) => {
      g.translate(s / 2, s / 2 + 6);
      g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-60, 0, -40, -50, 0, -22); g.bezierCurveTo(40, -50, 60, 0, 0, 40); g.closePath();
      g.fillStyle = '#9fe3b4'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#17141f'; g.stroke();
    }),
    chain:sprite(256, (g, s) => {
      g.translate(s / 2, s / 2); g.lineWidth = 12; g.strokeStyle = '#d5b6e6';
      for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * Math.PI / 5); g.beginPath(); g.ellipse(0, -s * .36, 18, 30, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
    }),
    cloud:sprite(256, (g, s) => {
      g.fillStyle = '#5d5378';
      for (const [x, y, r] of [[.3, .58, .2], [.5, .45, .27], [.7, .58, .2], [.5, .63, .22]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#a69abb'; g.globalAlpha = .5;
      for (const [x, y, r] of [[.42, .4, .14], [.6, .43, .12]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); }
    }),
    zap:sprite(256, (g, s) => {
      g.beginPath(); g.moveTo(s * .55, 0); g.lineTo(s * .38, s * .45); g.lineTo(s * .52, s * .47); g.lineTo(s * .4, s); g.lineTo(s * .66, s * .4); g.lineTo(s * .52, s * .38); g.lineTo(s * .68, 0); g.closePath();
      g.shadowColor = '#b9c8ff'; g.shadowBlur = 18; g.fillStyle = '#f3f0ff'; g.fill();
    }),
    dust:sprite(128, (g, s) => {
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(214,196,170,.85)'); r.addColorStop(1, 'rgba(214,196,170,0)');
      g.fillStyle = r; g.fillRect(0, 0, s, s);
    }),
    // Bramble-8's iron trellis guard, a lattice with a few leaves.
    trellis:canvasOf(256, 320, g => {
      g.strokeStyle = '#6a7a62'; g.lineWidth = 12; g.lineCap = 'round';
      for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 320); g.lineTo(i * 48 + 260, 0); g.stroke(); g.beginPath(); g.moveTo(i * 48 + 260, 320); g.lineTo(i * 48, 0); g.stroke(); }
      g.strokeStyle = '#bfa06d'; g.lineWidth = 16; g.strokeRect(8, 8, 240, 304);
      g.fillStyle = '#8fcb8b';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + (i * 83) % 200, 40 + (i * 61) % 240, 16, 9, i, 0, Math.PI * 2); g.fill(); }
    }),
  };
}

/** The flat version: a 2D canvas drawing the same frame as the 3D arena, with the same camera. */
export function createFlat(canvas, art) {
  const g = canvas.getContext('2d');
  const tinted = new Map();
  const tint = (img, colour, key) => {
    const id = key + colour;
    if (tinted.has(id)) return tinted.get(id);
    const c = canvasOf(img.width, img.height, x => { x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, img.width, img.height); });
    tinted.set(id, c);
    return c;
  };
  const {sprites, faces, castFaces, deckBack} = art;
  function ellipse(project, r) {
    g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, p = project(Math.cos(a) * r, 0, Math.sin(a) * r * .62); if (p) g[i ? 'lineTo' : 'moveTo'](p.x, p.y); }
  }
  function background(project, W, H, radius) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#120f1d'); sky.addColorStop(.45, '#2a2140'); sky.addColorStop(1, '#1b1727');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    ellipse(project, radius); g.closePath(); g.fillStyle = '#41384c'; g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(238,203,133,.55)'; g.stroke();
    for (const r of [radius * .27, radius * .54]) { ellipse(project, r); g.strokeStyle = 'rgba(31,26,39,.8)'; g.lineWidth = 3; g.stroke(); }
  }
  function draw(img, p, size, alpha, add) {
    if (!p || alpha <= 0 || !img) return;
    g.save(); g.globalAlpha = Math.min(1, alpha); if (add) g.globalCompositeOperation = 'lighter';
    g.drawImage(img, p.x - size / 2, p.y - size / 2, size, size); g.restore();
  }
  function effect(e, project) {
    const p = project(...e.p);
    if (!p) return;
    const px = p.scale;
    switch (e.type) {
      case 'burst': draw(tint(sprites.burst, e.c ?? '#ffffff', 'b'), p, e.s * px, e.o); break;
      case 'glow': case 'bolt': draw(tint(sprites.glow, e.c ?? '#ffffff', 'g'), p, e.s * px * (e.type === 'bolt' ? 1.6 : 1), e.o, true); break;
      case 'heart': draw(sprites.heart, p, e.s * px, e.o); break;
      case 'dust': draw(sprites.dust, p, e.s * px, e.o); break;
      case 'cloud': draw(sprites.cloud, p, e.s * px, e.o); break;
      case 'chain': draw(sprites.chain, p, e.s * px, e.o); break;
      case 'zap': if (e.o > 0) { g.save(); g.globalAlpha = e.o; g.drawImage(sprites.zap, p.x - e.s * px * .22, p.y - e.s * px / 2, e.s * px * .45, e.s * px); g.restore(); } break;
      case 'ring': case 'bubble': {
        g.save(); g.globalAlpha = Math.max(0, Math.min(1, e.o)); g.beginPath();
        if (e.type === 'ring') g.ellipse(p.x, p.y, e.s * px, e.s * px * .38, 0, 0, Math.PI * 2);
        else g.arc(p.x, p.y, e.s * px, 0, Math.PI * 2);
        g.lineWidth = e.type === 'ring' ? 5 : 3; g.strokeStyle = e.c ?? '#c5e6f8'; g.stroke();
        if (e.type === 'bubble') { g.fillStyle = 'rgba(159,211,240,.18)'; g.fill(); }
        g.restore(); break;
      }
      case 'token': case 'shard': {
        g.save(); g.globalAlpha = Math.max(0, Math.min(1, e.o)); g.translate(p.x, p.y); g.rotate(e.rot ?? 0);
        const s = e.s * px; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, 0); g.lineTo(0, s); g.lineTo(-s * .7, 0); g.closePath();
        g.fillStyle = '#9fd3f0'; g.fill(); g.restore(); break;
      }
      case 'card': {
        g.save(); g.globalAlpha = Math.max(0, Math.min(1, e.o)); g.translate(p.x, p.y); g.rotate(e.rot ?? 0);
        const s = e.s * px; g.drawImage(deckBack, -s * .5, -s * .68, s, s * 1.36); g.restore(); break;
      }
      case 'wall': {
        const top = project(e.p[0], e.p[1] + 1.75, e.p[2]);
        if (!top) break;
        g.save(); g.globalAlpha = Math.max(0, Math.min(1, e.o)); const hgt = p.y - top.y, wid = hgt * .8;
        g.drawImage(sprites.trellis, p.x - wid / 2, top.y, wid, hgt); g.restore(); break;
      }
      default: break;
    }
  }
  return {
    kind:'flat',
    draw(F, scene, view) {
      const W = canvas.width, H = canvas.height;
      const project = makeProjector(cameraPose(view, F), W, H);
      background(project, W, H, Math.max(9.6, scene.rx + 4));
      const order = scene.seats.map(seat => ({seat, fig:F.figs[seat.id]})).sort((a, b) => a.fig.z - b.fig.z);
      for (const {seat, fig} of order) {
        const base = project(fig.x, 0, fig.z);
        const foot = project(fig.x, fig.y, fig.z);
        if (!base || !foot) continue;
        g.save(); g.globalAlpha = .45 * fig.alpha; g.fillStyle = '#000'; g.beginPath(); g.ellipse(base.x, base.y, .7 * base.scale, .22 * base.scale, 0, 0, Math.PI * 2); g.fill(); g.restore();
        const img = fig.cast && castFaces[seat.heroId] ? castFaces[seat.heroId] : faces[seat.heroId];
        const hgt = STANDEE.h * foot.scale * fig.squash, wid = STANDEE.w * foot.scale * (1 + (1 - fig.squash) * .6);
        g.save();
        g.translate(foot.x, foot.y);
        g.rotate(fig.lean * fig.leanDir.x * .9);
        g.scale(1, Math.max(.12, Math.cos(fig.lean * fig.leanDir.z)));
        g.globalAlpha = fig.alpha;
        g.beginPath(); g.moveTo(-wid / 2, 0); g.lineTo(-wid / 2, -hgt + wid / 2); g.arc(0, -hgt + wid / 2, wid / 2, Math.PI, 0); g.lineTo(wid / 2, 0); g.closePath();
        g.lineWidth = 5; g.strokeStyle = '#2a2233'; g.stroke(); g.clip();
        if (fig.grey > 0) g.filter = `grayscale(${fig.grey}) brightness(${1 - .4 * fig.grey})`;
        if (img) g.drawImage(img, -wid / 2, -hgt, wid, hgt);
        g.filter = 'none';
        if (fig.flash > 0) { g.globalAlpha = fig.flash * .6; g.fillStyle = '#ffffff'; g.fillRect(-wid / 2, -hgt, wid, hgt); }
        g.restore();
      }
      for (const e of F.effects) effect(e, project);
    },
    resize(width, height) { canvas.width = width; canvas.height = height; },
    info:() => ({renderer:'2d canvas'}),
    dispose() { tinted.clear(); },
  };
}
