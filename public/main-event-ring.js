// Turnbuckle Tussle · Main Event: the 3D ring on the TV (stage 2, 17 December 2026). Ported from the look test's
// ring3d.js (prototypes/turnbuckle-main-event on claude/turnbuckle-main-event). Purely presentational: it draws the
// stage from main-event-show.js at whatever clock time it is given. Low-poly, unlit card faces for TV readability, a
// foil sheen layer on each card, two lights, no real-time shadows (soft blob shadows instead), pixel ratio capped at
// 1.5 (1 on the low-quality setting). three.js is the server's own /vendor copy. No CDN, no model or image files.
// Stage 2 change: one renderer for the whole match. setStage() swaps in the next update's stage (cards, impacts,
// dust) and disposes the last one, so the arena, the textures and the WebGL context are made once.
import * as THREE_MODULE from '/vendor/three.module.js';
import TT from './main-event-show.js';
const THREE = THREE_MODULE;

const TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function canvasTexture(width, height, draw, {repeat} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) { texture.wrapS = THREE.RepeatWrapping; texture.repeat.set(repeat, 1); }
  return texture;
}
const CALL = '"Show Wheel", "Arial Black", Impact, sans-serif';
const NAME = '"Show Potato", "Arial Black", sans-serif';

function starPath(ctx, cx, cy, r, points, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / points, rr = i % 2 ? r * inner : r;
    ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
}

// ---------- Original textures, drawn in code ----------
function matTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const base = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * .72);
    base.addColorStop(0, '#fbf5e6'); base.addColorStop(1, '#e6d8b8');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .06; ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 6) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // Scuffs from earlier bouts.
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = .04 + hash(i) * .05; ctx.fillStyle = '#5b4a2e';
      ctx.beginPath(); ctx.ellipse(120 + hash(i + 3) * 780, 120 + hash(i + 9) * 780, 20 + hash(i + 5) * 60, 6 + hash(i + 7) * 14, hash(i) * 3, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Blue border band with a gold pinstripe.
    ctx.lineWidth = 64; ctx.strokeStyle = '#2f6bff'; ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(70, 70, w - 140, h - 140);
    ctx.lineWidth = 4; ctx.strokeStyle = '#1a1033'; ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.font = `400 34px ${CALL}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [x, y, r] of [[w / 2, 34, 0], [w / 2, h - 34, Math.PI], [34, h / 2, -Math.PI / 2], [w - 34, h / 2, Math.PI / 2]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillText('TURNBUCKLE TUSSLE', 0, 2); ctx.restore();
    }
    // Centre logo, faint so the cards stay the brightest thing in the ring.
    ctx.globalAlpha = .22;
    starPath(ctx, w / 2, h / 2, 250, 5, .5); ctx.fillStyle = '#ff3b30'; ctx.fill();
    ctx.lineWidth = 14; ctx.strokeStyle = '#1a1033'; ctx.stroke();
    ctx.globalAlpha = .3; ctx.fillStyle = '#1a1033'; ctx.font = `400 120px ${CALL}`; ctx.fillText('TT', w / 2, h / 2 + 18);
    ctx.globalAlpha = 1;
  });
}

function apronTexture() {
  return canvasTexture(2048, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ff3b4f'); g.addColorStop(1, '#8a0f2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, 10, w, 10); ctx.fillRect(0, h - 22, w, 8);
    ctx.fillStyle = '#1a1033'; ctx.fillRect(0, 0, w, 10);
    ctx.font = `400 92px ${CALL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 12; ctx.strokeStyle = '#1a1033';
    ctx.strokeText('TURNBUCKLE TUSSLE', w * .36, h / 2 + 8); ctx.fillStyle = '#fff'; ctx.fillText('TURNBUCKLE TUSSLE', w * .36, h / 2 + 8);
    starPath(ctx, w * .78, h / 2 + 4, 60, 5, .48); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
    ctx.font = `400 54px ${NAME}`; ctx.fillStyle = '#ffd23f'; ctx.fillText('MAIN EVENT', w * .9, h / 2 + 8);
  });
}

function crowdTexture() {
  return canvasTexture(2048, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05020f'); g.addColorStop(.45, '#1a0b3d'); g.addColorStop(1, '#2a1260');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const tones = ['#3b2370', '#47297f', '#2f1b5e', '#5a2f86', '#3a1f5f'];
    for (let row = 0; row < 9; row++) {
      const y = 170 + row * 38, size = 9 + row * 1.6, step = size * 2.3;
      for (let x = (row % 2) * step / 2; x < w + step; x += step) {
        const n = row * 1000 + x;
        const jitter = (hash(n) - .5) * 10;
        ctx.fillStyle = tones[Math.floor(hash(n + 1) * tones.length)];
        ctx.globalAlpha = .55 + row * .05;
        ctx.beginPath(); ctx.ellipse(x + jitter, y + size * 1.6, size * 1.05, size * .9, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(x + jitter, y + (hash(n + 2) - .5) * 4, size * .62, 0, TAU); ctx.fill();
        if (hash(n + 3) > .93) { // a raised hand or a phone light
          ctx.fillStyle = hash(n + 4) > .5 ? '#fff6c4' : '#9fe3ff'; ctx.globalAlpha = .9;
          ctx.beginPath(); ctx.arc(x + jitter + size * .8, y - size * .9, 2.2, 0, TAU); ctx.fill();
        }
        if (row >= 3 && hash(n + 5) > .985) { // a home-made sign, only in the nearer rows
          const colours = ['#ff4fa3', '#ffd23f', '#ff3b30'];
          ctx.globalAlpha = .85; ctx.fillStyle = colours[Math.floor(hash(n + 6) * colours.length)];
          ctx.fillRect(x + jitter - size * 1.6, y - size * 2.2, size * 3.2, size * 1.6);
        }
      }
    }
    ctx.globalAlpha = 1;
    // A rail of light along the front of the stands.
    const rail = ctx.createLinearGradient(0, h - 40, 0, h);
    rail.addColorStop(0, 'rgba(255,79,163,0)'); rail.addColorStop(1, 'rgba(255,79,163,.55)');
    ctx.fillStyle = rail; ctx.fillRect(0, h - 40, w, 40);
  }, {repeat:3});
}

function screenTexture() {
  return canvasTexture(1024, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2a0f6b'); g.addColorStop(1, '#6b1453');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = .18; ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(w / 2 + 900 * Math.cos(a), h / 2 + 900 * Math.sin(a)); ctx.lineTo(w / 2 + 900 * Math.cos(a + .18), h / 2 + 900 * Math.sin(a + .18)); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 10; ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 46px ${NAME}`; ctx.fillStyle = '#ffd23f'; ctx.fillText('TURNBUCKLE TUSSLE', w / 2, 92);
    ctx.font = `400 110px ${CALL}`; ctx.lineWidth = 12; ctx.strokeStyle = '#1a1033';
    ctx.strokeText('MAIN EVENT', w / 2, 200); ctx.fillStyle = '#fff'; ctx.fillText('MAIN EVENT', w / 2, 200);
  });
}

function floorTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0b0520'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(120,60,220,.55)'); g.addColorStop(.5, 'rgba(255,79,163,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function radialTexture(stops) {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// An alpha map (three.js reads its green channel): dark at the lamp, bright where the beam meets the ring.
function beamTexture() {
  return canvasTexture(16, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#000'); g.addColorStop(.15, '#222'); g.addColorStop(.65, '#777'); g.addColorStop(1, '#fff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// Impact bursts are 256 px (they are never more than about a quarter of the screen) and shared by word and colour.
function burstTexture(word, colour) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.scale(.5, .5);
    starPath(ctx, 256, 256, 236, 14, .62); ctx.fillStyle = colour; ctx.fill();
    ctx.lineWidth = 14; ctx.strokeStyle = '#1a1033'; ctx.lineJoin = 'round'; ctx.stroke();
    starPath(ctx, 256, 256, 176, 12, .7); ctx.fillStyle = '#fff6c4'; ctx.fill();
    const size = word.length > 7 ? 64 : word.length > 6 ? 76 : 110;
    ctx.font = `400 ${size}px ${CALL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(256, 262); ctx.rotate(-.12);
    ctx.lineWidth = 18; ctx.strokeStyle = '#1a1033'; ctx.strokeText(word, 0, 0, 408);
    ctx.fillStyle = colour; ctx.fillText(word, 0, 0, 408);
    ctx.restore();
  });
}

// The moving band of light for the foil layer: black is invisible (additive), the band is the sheen.
function sheenTexture(kind) {
  return canvasTexture(512, 8, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    const stops = kind === 'prism'
      ? [[.30, '#000'], [.36, '#ff4fd8'], [.42, '#ffe066'], [.48, '#ffffff'], [.54, '#6dffb0'], [.60, '#4cc9f0'], [.66, '#9d6bff'], [.72, '#000']]
      : kind === 'foil' ? [[.34, '#000'], [.44, '#fff2c0'], [.5, '#ffffff'], [.56, '#fff2c0'], [.66, '#000']]
      : [[.38, '#000'], [.47, '#cfd6e6'], [.5, '#ffffff'], [.53, '#cfd6e6'], [.62, '#000']];
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// ---------- The cards ----------
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function faceGeometry(shape, w, h, flip) {
  const g = new THREE.ShapeGeometry(shape, 6);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  uv.needsUpdate = true;
  if (flip) g.rotateY(Math.PI);
  return g;
}

export function createRing(canvas, firstStage, {textures, reduced, quality, onLost}) {
  let S = firstStage;
  const renderer = new THREE.WebGLRenderer({canvas, antialias:quality !== 'low', alpha:false, powerPreference:'high-performance'});
  const gl = renderer.getContext();
  if (!gl || gl.isContextLost()) { renderer.dispose(); throw new Error('WebGL is unavailable'); }
  renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(1280, 720, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x0d0624, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d0624, 18, 44);
  const camera = new THREE.PerspectiveCamera(34, 1280 / 720, .1, 80);
  const HOME = {pos:new THREE.Vector3(), look:new THREE.Vector3()};
  const setHome = mode => { const home = TT.cameraHome(mode); HOME.pos.set(...home.pos); HOME.look.set(...home.look); };

  const hemi = new THREE.HemisphereLight(0xd6dcff, 0x3a1a5a, 1.25); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0dd, 1.5); key.position.set(4, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7ac0, .6); rim.position.set(-5, 5, -7); scene.add(rim);

  const disposables = [];
  const keep = thing => { disposables.push(thing); return thing; };

  // Floor and stands.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshLambertMaterial({map:keep(floorTexture())}));
  const dimmable = []; // unlit backdrop materials that the "lights down" moment darkens
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.82; scene.add(floor);
  const crowd = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 10, 48, 1, true),
    new THREE.MeshBasicMaterial({map:keep(crowdTexture()), side:THREE.BackSide, fog:false}));
  crowd.position.y = 3.6; scene.add(crowd); dimmable.push(crowd.material);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.62), new THREE.MeshBasicMaterial({map:keep(screenTexture()), fog:false}));
  screen.position.set(0, 7.4, -15.5); scene.add(screen); dimmable.push(screen.material);

  // The ring: apron box with the mat on top.
  const RING = 3.1, apron = keep(apronTexture()), mat = keep(matTexture());
  const apronMat = new THREE.MeshLambertMaterial({map:apron});
  // The apron reaches past the ropes so tag partners can stand on it, outside the ropes.
  const ring = new THREE.Mesh(new THREE.BoxGeometry(RING * 2 + 1.0, .82, RING * 2 + 1.0),
    [apronMat, apronMat, new THREE.MeshLambertMaterial({map:mat}), apronMat, apronMat, apronMat]);
  ring.position.y = -.41; scene.add(ring);

  // Corner posts, turnbuckle pads and ropes.
  const postMat = new THREE.MeshLambertMaterial({color:0x3b3f58});
  const capMat = new THREE.MeshLambertMaterial({color:0xffd23f, emissive:0x332200});
  const ROPE_Y = [.5, .95, 1.4];
  const corners = [[-RING, -RING, 0xff3b30], [RING, -RING, 0x2f6bff], [-RING, RING, 0xf4f1ff], [RING, RING, 0xf4f1ff]];
  const padGeo = new THREE.BoxGeometry(.26, .22, .26);
  // Posts, caps and pads are instanced: three draw calls for all twenty pieces, which keeps a Fire TV within budget.
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .08, 2.55, 10), postMat, corners.length);
  const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 10, 8), capMat, corners.length);
  const pads = new THREE.InstancedMesh(padGeo, new THREE.MeshLambertMaterial({color:0xffffff}), corners.length * ROPE_Y.length);
  const place = new THREE.Object3D();
  const set = (mesh, index, x, y, z, turn = 0) => {
    place.position.set(x, y, z); place.rotation.set(0, turn, 0); place.updateMatrix(); mesh.setMatrixAt(index, place.matrix);
  };
  corners.forEach(([x, z, colour], corner) => {
    set(posts, corner, x, .45, z);
    set(caps, corner, x, 1.74, z);
    ROPE_Y.forEach((y, level) => {
      const index = corner * ROPE_Y.length + level;
      set(pads, index, x - Math.sign(x) * .08, y, z - Math.sign(z) * .08, Math.PI / 4);
      pads.setColorAt(index, new THREE.Color(colour));
    });
  });
  scene.add(posts, caps, pads);
  const ropeColours = [0x2f6bff, 0xf4f1ff, 0xff3b30];
  const ropes = []; // {mesh, side, base:Float32Array, level}
  // No front ropes: like a TV game camera, the near side is left open so the ropes never cross a card.
  const sides = [{name:'back', axis:'x', at:-RING}, {name:'left', axis:'z', at:-RING}, {name:'right', axis:'z', at:RING}];
  for (const side of sides) {
    ROPE_Y.forEach((y, level) => {
      const geo = new THREE.CylinderGeometry(.038, .038, RING * 2, 8, 40, true);
      const material = new THREE.MeshLambertMaterial({color:ropeColours[level], transparent:side.name === 'front', opacity:side.name === 'front' ? .55 : 1});
      const mesh = new THREE.Mesh(geo, material);
      if (side.axis === 'x') { mesh.rotation.z = Math.PI / 2; mesh.position.set(0, y, side.at); }
      else { mesh.rotation.x = Math.PI / 2; mesh.position.set(side.at, y, 0); }
      if (side.name === 'front') mesh.renderOrder = 3;
      scene.add(mesh);
      ropes.push({mesh, side:side.name, base:Float32Array.from(geo.attributes.position.array), level});
    });
  }

  // Lighting truss, beams of light and the winner's spotlight.
  const trussMat = new THREE.MeshBasicMaterial({color:0x14101f});
  // The truss sits above the camera's view on a TV; the low-quality setting (Fire TV) leaves it out.
  if (quality !== 'low') for (const [w, d, x, z] of [[8.2, .16, 0, -4], [8.2, .16, 0, 4], [.16, 8.2, -4, 0], [.16, 8.2, 4, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, .16, d), trussMat); bar.position.set(x, 9.4, z); scene.add(bar);
  }
  const beamTex = keep(beamTexture());
  const beams = [];
  const beamColours = [0xff4fa3, 0x4cc9f0, 0xffd23f, 0xb388ff];
  // All four beams land behind the cards, so they light the stage without washing out a card face.
  [[-4, -4, -2.6, -2.2], [4, -4, 2.6, -2.2], [-1.6, -4, -.6, -2.6], [1.6, -4, .6, -2.6]].forEach(([x, z, tx, tz], i) => {
    const group = new THREE.Group(); group.position.set(x, 9.3, z);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35, 10.2, 24, 1, true),
      new THREE.MeshBasicMaterial({color:beamColours[i], alphaMap:beamTex, transparent:true, opacity:.16, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false}));
    cone.position.y = -5.1; group.add(cone);
    const target = new THREE.Vector3(tx, 0, tz).sub(group.position).normalize();
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), target);
    scene.add(group); beams.push(cone);
  });
  const winBeam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 32, 1, true),
    new THREE.MeshBasicMaterial({color:0xfff2b0, alphaMap:beamTex, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false}));
  winBeam.position.set(0, 4.5, .9); scene.add(winBeam);
  const winPool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({map:keep(radialTexture([[0, 'rgba(255,240,170,.85)'], [1, 'rgba(255,240,170,0)']])), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending}));
  winPool.rotation.x = -Math.PI / 2; winPool.position.set(0, .015, .9); scene.add(winPool);

  // Camera flashes in the crowd.
  const flashTex = keep(radialTexture([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]));
  const crowdFlashes = [];
  for (let i = 0; i < 36; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
    const a = -Math.PI / 2 + (hash(i * 3) - .5) * 2.6;
    sprite.position.set(Math.cos(a) * 16.2, 1.2 + hash(i * 7) * 4.6, Math.sin(a) * 16.2);
    sprite.scale.setScalar(.5 + hash(i) * .4); sprite.visible = false; scene.add(sprite); crowdFlashes.push(sprite);
  }

  // Cards (and pack pieces): one shared geometry per size, textures from the boot code's canvases by key.
  const C = TT.CARD;
  const texCache = new Map();
  const toTexture = key => {
    if (texCache.has(key)) return texCache.get(key);
    const source = textures[key];
    if (!source) throw new Error(`missing texture ${key}`);
    const t = new THREE.CanvasTexture(source); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texCache.set(key, keep(t)); return t;
  };
  const maskTexture = key => { // grey levels: three.js reads the green channel of an alpha map
    const t = toTexture(key); t.colorSpace = THREE.NoColorSpace; return t;
  };
  const geoCache = new Map();
  const geometryFor = (w, h) => {
    const id = `${w.toFixed(3)}x${h.toFixed(3)}`;
    if (geoCache.has(id)) return geoCache.get(id);
    const shape = roundedRectShape(w, h, Math.min(w, h) * (h > w * 1.2 ? 62 / 768 : .02));
    const g = {front:faceGeometry(shape, w, h, false), back:faceGeometry(shape, w, h, true),
      edge:new THREE.ExtrudeGeometry(shape, {depth:C.d, bevelEnabled:false, curveSegments:6})};
    g.edge.translate(0, 0, -C.d / 2);
    geoCache.set(id, g); return g;
  };
  const sheenBase = {standard:keep(sheenTexture('standard')), foil:keep(sheenTexture('foil')), prism:keep(sheenTexture('prism'))};
  const SHEEN = {standard:.2, foil:.55, prism:.7};
  const sheenMaterial = (rarity, maskKey) => {
    const map = sheenBase[rarity].clone(); // shares the image, but has its own offset
    map.wrapS = THREE.RepeatWrapping; map.repeat.set(.55, 1); map.center.set(.5, .5); map.rotation = .62; map.needsUpdate = true;
    map.userData.perStage = true;
    return new THREE.MeshBasicMaterial({map, alphaMap:maskTexture(maskKey), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
      opacity:SHEEN[rarity] ?? .4, fog:false});
  };
  const shadowTex = keep(radialTexture([[0, 'rgba(0,0,0,.75)'], [.6, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]));
  const edgeMats = new Map();
  // ---------- Per-stage objects (one stage per update; the last one is disposed when the next arrives) ----------
  const burstCache = new Map();
  const burstFor = (word, colour) => {
    const id = `${word}|${colour}`;
    if (!burstCache.has(id)) burstCache.set(id, keep(burstTexture(word, colour)));
    return burstCache.get(id);
  };
  const ringTex = keep(radialTexture([[0, 'rgba(255,255,255,0)'], [.55, 'rgba(255,255,255,0)'], [.72, 'rgba(255,255,255,.9)'], [.85, 'rgba(255,255,255,0)']]));
  const glowTex = keep(radialTexture([[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,240,200,.6)'], [1, 'rgba(255,200,120,0)']]));
  const dustTex = keep(radialTexture([[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,246,220,.0)'], [.75, 'rgba(255,246,220,.85)'], [1, 'rgba(255,246,220,0)']]));
  const dustGeo = new THREE.PlaneGeometry(1, 1);
  const sharedGeometry = new Set([dustGeo]);
  let cardObjects = [], effects = [], dusts = [], stageObjects = [];
  function releaseStage() {
    for (const object of stageObjects) {
      scene.remove(object);
      object.traverse(item => {
        if (item.geometry && !sharedGeometry.has(item.geometry) && ![...geoCache.values()].some(g => g.front === item.geometry || g.back === item.geometry || g.edge === item.geometry)) item.geometry.dispose();
        for (const m of [].concat(item.material || [])) {
          if ([...edgeMats.values()].some(pair => pair.includes(m))) continue;
          if (m.map?.userData?.perStage) m.map.dispose();
          m.dispose();
        }
      });
    }
    stageObjects = [];
  }
  function setStage(stage) {
    releaseStage();
    S = stage;
    setHome(S.mode);
    const before = new Set(scene.children);
    const cardObjectsNext = stage.cards.map(card => {
      const g = geometryFor(card.w, card.h);
      const root = new THREE.Group(), lean = new THREE.Group(), spin = new THREE.Group();
      root.scale.setScalar(card.scale);
      lean.position.y = -card.h / 2; spin.position.y = card.h / 2;
      root.add(lean); lean.add(spin);
      const faceMat = new THREE.MeshBasicMaterial({map:toTexture(card.tex)});
      const backMat = new THREE.MeshBasicMaterial({map:toTexture(card.back)});
      const front = new THREE.Mesh(g.front, faceMat); front.position.z = C.d / 2 + .001;
      const backMesh = new THREE.Mesh(g.back, backMat); backMesh.position.z = -C.d / 2 - .001;
      if (!edgeMats.has(card.edge)) edgeMats.set(card.edge, [new THREE.MeshBasicMaterial({visible:false}), new THREE.MeshLambertMaterial({color:card.edge, emissive:0x3a2600})]);
      const edge = new THREE.Mesh(g.edge, edgeMats.get(card.edge));
      spin.add(front, backMesh, edge);
      let sheen = null, backSheen = null;
      const kind = card.rarity in SHEEN ? card.rarity : 'standard';
      if (card.mask) { sheen = new THREE.Mesh(g.front, sheenMaterial(card.id ? kind : 'foil', card.mask)); sheen.position.z = C.d / 2 + .003; sheen.renderOrder = 4; spin.add(sheen); }
      if (card.backMask) { backSheen = new THREE.Mesh(g.back, sheenMaterial(card.id ? 'standard' : 'foil', card.backMask)); backSheen.position.z = -C.d / 2 - .003; backSheen.renderOrder = 4; spin.add(backSheen); }
      scene.add(root);
      let shadow = null;
      if (card.shadow) {
        shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:shadowTex, transparent:true, depthWrite:false}));
        shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; scene.add(shadow);
      }
      return {root, lean, spin, faceMat, shadow, sheen, backSheen, base:sheen ? sheen.material.opacity : 0};
    });

    // Impact effects, one set per scripted flash; burst textures are shared by word and colour.
    const effectsNext = stage.flashes.map((f, i) => {
      const burst = new THREE.Sprite(new THREE.SpriteMaterial({map:burstFor(f.word, f.colour), transparent:true, depthTest:false, depthWrite:false, fog:false}));
      burst.material.rotation = ((i * 37) % 11 - 5) * .035; burst.renderOrder = 10; burst.visible = false;
      const shock = new THREE.Sprite(new THREE.SpriteMaterial({map:ringTex, transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
      shock.renderOrder = 9; shock.visible = false;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:new THREE.Color(f.colour), transparent:true, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
      glow.renderOrder = 8; glow.visible = false;
      const count = 30, positions = new Float32Array(count * 3), colours = new Float32Array(count * 3), vel = [];
      const tint = new THREE.Color(f.colour), white = new THREE.Color(0xfff6c4);
      for (let n = 0; n < count; n++) {
        const a = hash(i * 100 + n) * TAU, up = .2 + hash(i * 100 + n + 50) * .9, speed = 2.6 + hash(i * 100 + n + 99) * 3.4;
        vel.push([Math.cos(a) * speed * (1 - up * .5), up * speed, Math.sin(a) * speed * .5 + 1]);
        const c = n % 3 ? tint : white; colours.set([c.r, c.g, c.b], n * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      const sparks = new THREE.Points(geo, new THREE.PointsMaterial({size:.13, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
      sparks.renderOrder = 9; sparks.visible = false; sparks.frustumCulled = false;
      scene.add(glow, shock, burst, sparks);
      return {f, burst, shock, glow, sparks, vel};
    });
    const dustsNext = stage.dust.map(d => {
      const m = new THREE.Mesh(dustGeo, new THREE.MeshBasicMaterial({map:dustTex, transparent:true, depthWrite:false}));
      m.rotation.x = -Math.PI / 2; m.position.set(d.x, .02, d.z); m.visible = false; m.renderOrder = 2; scene.add(m);
      return {d, m};
    });

    cardObjects = cardObjectsNext; effects = effectsNext; dusts = dustsNext;
    stageObjects = scene.children.filter(child => !before.has(child));
  }
  setStage(S);

  // Confetti.
  const CONFETTI = 150;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .15), new THREE.MeshBasicMaterial({side:THREE.DoubleSide, fog:false}), CONFETTI);
  const palette = [0xffd23f, 0xff4fa3, 0x4cc9f0, 0xff3b30, 0xffffff, 0x9d4edd].map(c => new THREE.Color(c));
  for (let i = 0; i < CONFETTI; i++) confetti.setColorAt(i, palette[i % palette.length]);
  confetti.visible = false; confetti.frustumCulled = false; scene.add(confetti);
  const dummy = new THREE.Object3D();

  // ---------- Per-frame drawing ----------
  const look = new THREE.Vector3();
  function applyRopes(T) {
    for (const rope of ropes) {
      const event = S.ropes.find(r => r.side === rope.side && T >= r.t && T < r.t + r.dur + .8);
      const attr = rope.mesh.geometry.attributes.position;
      if (!event || reduced) {
        if (rope.bent) { attr.array.set(rope.base); attr.needsUpdate = true; rope.bent = false; }
        continue;
      }
      const age = T - event.t;
      const push = age < .2 ? TT.EASE.out(age / .2) : age < .38 ? 1 : Math.cos((age - .38) * 17) * Math.exp(-(age - .38) * 4.5);
      const amount = event.amp * push * (rope.level === 1 ? 1 : .78);
      const outward = rope.side === 'left' ? -1 : 1;
      const arr = attr.array, base = rope.base;
      for (let i = 0; i < arr.length; i += 3) {
        const along = base[i + 1]; // local y runs along the rope, = world z for the side ropes
        const ends = Math.max(0, 1 - (along / RING) ** 2);
        const bump = Math.exp(-(((along - event.z) / 1.35) ** 2)) * ends;
        arr[i] = base[i] + outward * amount * bump;
      }
      attr.needsUpdate = true; rope.bent = true;
    }
  }

  function draw(T) {
    const offset = TT.cameraAt(S, T, reduced), shake = TT.shakeAt(S, T, reduced);
    camera.position.set(HOME.pos.x + offset.pos.dx + shake.x, HOME.pos.y + offset.pos.dy + shake.y, HOME.pos.z + offset.pos.dz);
    look.set(HOME.look.x + offset.look.dx + shake.x * .5, HOME.look.y + offset.look.dy + shake.y * .5, HOME.look.z + (offset.look.dz || 0));
    camera.lookAt(look);

    S.cards.forEach((card, i) => {
      const p = TT.poseAt(card, T, reduced), o = cardObjects[i];
      const shown = p.show > .01;
      o.root.visible = shown;
      if (o.shadow) o.shadow.visible = shown;
      if (!shown) return;
      o.root.position.set(p.x, p.cy, p.z); o.root.rotation.y = p.ry;
      o.root.scale.setScalar(card.scale * Math.min(1, p.show));
      o.lean.rotation.z = p.lean; o.lean.scale.set(1 + (1 - p.s) * .5, p.s, 1);
      o.spin.rotation.set(p.spinX, 0, p.spinZ);
      const bright = 1 + p.hit * .85, dim = 1 - p.ko * .42;
      o.faceMat.color.setRGB(bright * dim, bright * dim, bright * dim * (1 + p.ko * .12));
      // The foil band slides as the card turns, leans and flips, and sweeps right across for a big moment.
      const sweep = reduced ? -1 : TT.sweepAt(S, i, T);
      const slide = p.ry * .55 + p.lean * .45 + p.spinZ * .22 + p.spinX * .18 + p.x * .05 + (reduced ? 0 : Math.sin(T * .35 + i) * .04);
      // One wrap returns the foil to its original offset without a visible jump.
      const across = sweep >= 0 ? sweep : 0;
      const strength = sweep >= 0 ? 1 + .6 * Math.sin(sweep * Math.PI) : 1;
      for (const layer of [o.sheen, o.backSheen]) {
        if (!layer) continue;
        layer.material.map.offset.x = slide + across;
        layer.material.opacity = o.base * strength * (1 - p.ko * .6);
      }
      if (o.shadow) {
        const flat = Math.min(1, Math.abs(Math.sin(p.spinX)));
        const H = card.h * card.scale;
        const rest = H / 2 + (0.04 - H / 2) * flat;
        const lift = Math.max(0, p.cy - rest);
        const grow = 1 + lift * .12;
        o.shadow.position.set(p.x, .014 + i * .001, p.z + (1 - flat) * .05);
        o.shadow.scale.set((card.w * 1.35 + flat * .1) * card.scale * grow, (.75 + flat * (card.h * 1.05 - .75)) * card.scale * grow, 1);
        o.shadow.rotation.z = -p.ry;
        o.shadow.material.opacity = Math.max(.12, .8 - lift * .22);
      }
    });

    for (const e of effects) {
      const age = T - e.f.t, life = reduced ? .95 : .62;
      const on = age >= 0 && age < life;
      e.burst.visible = e.shock.visible = e.glow.visible = on; e.sparks.visible = on && !reduced && age < .6;
      if (!on) continue;
      const size = e.f.size * 1.3;
      const pop = reduced ? 1 : age < .12 ? .35 + .65 * TT.EASE.back(age / .12) : 1 + (age - .12) * .12;
      const fade = reduced ? 1 : age > .42 ? Math.max(0, 1 - (age - .42) / .2) : 1;
      e.burst.position.set(e.f.x, e.f.y + .55, e.f.z + .3); e.burst.scale.setScalar(size * pop); e.burst.material.opacity = fade;
      e.glow.position.set(e.f.x, e.f.y, e.f.z + .2); e.glow.scale.setScalar(size * 1.8 * (reduced ? 1 : 1 + age)); e.glow.material.opacity = (reduced ? .5 : Math.max(0, .9 - age * 1.8));
      e.shock.position.copy(e.glow.position); e.shock.scale.setScalar(reduced ? size * 1.6 : size * (.6 + age * 5)); e.shock.material.opacity = reduced ? .5 : Math.max(0, 1 - age * 2.2);
      if (e.sparks.visible) {
        const arr = e.sparks.geometry.attributes.position.array;
        e.vel.forEach((v, n) => {
          arr[n * 3] = e.f.x + v[0] * age; arr[n * 3 + 1] = e.f.y + v[1] * age - 4.9 * age * age; arr[n * 3 + 2] = e.f.z + .3 + v[2] * age * .4;
        });
        e.sparks.geometry.attributes.position.needsUpdate = true;
        e.sparks.material.opacity = Math.max(0, 1 - age / .6);
      }
    }
    for (const {d, m} of dusts) {
      const age = T - d.t, on = !reduced && age >= 0 && age < .7;
      m.visible = on; if (!on) continue;
      m.scale.setScalar(d.size * (.8 + age * 4.2)); m.material.opacity = Math.max(0, .75 - age);
    }
    applyRopes(T);

    // Lights: a "lights down" moment darkens the arena (the unlit cards stay bright), and a spotlight follows a card.
    const dim = TT.dimAt(S, T, reduced);
    hemi.intensity = 1.25 * (1 - dim * .8); key.intensity = 1.5 * (1 - dim * .75); rim.intensity = .6 * (1 - dim * .3);
    for (const m of dimmable) m.color.setScalar(1 - dim * .75);
    const spot = TT.spotAt(S, T);
    const spotOn = spot ? spot.amount : 0;
    beams.forEach((b, i) => { b.material.opacity = (reduced ? .2 : .18 + .06 * Math.sin(T * 1.3 + i * 1.7)) * (1 - spotOn * .6) * (1 - dim * .7); });
    crowdFlashes.forEach((s, i) => { s.visible = !reduced && hash(Math.floor(T * 7) * 13 + i) < (.07 + dim * .05); });
    if (spot) {
      const p = TT.poseAt(S.cards[spot.card], T, reduced);
      winBeam.position.set(p.x, 4.5, p.z); winPool.position.set(p.x, .015, p.z);
    }
    winBeam.material.opacity = spotOn * (.3 + dim * .25); winPool.material.opacity = spotOn * .85;
    const conf = S.confetti.filter(c => T >= c.t).pop();
    confetti.visible = !!conf && !reduced;
    if (confetti.visible) {
      const age = T - conf.t;
      for (let i = 0; i < CONFETTI; i++) {
        const fall = 1.0 + hash(i + 7) * 1.1, x = conf.x + (hash(i) - .5) * 7.5, z = conf.z + (hash(i + 3) - .5) * 4.5 - .5;
        const y = 6.8 + hash(i + 5) * 2.5 - age * fall;
        dummy.position.set(x + Math.sin(age * 2.2 + i) * .3, Math.max(.02, y), z);
        dummy.rotation.set(age * (2 + hash(i + 9) * 4), age * 3 + i, age * 1.7);
        dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  // Texture memory estimate: every texture's pixels × 4 bytes, plus a third for mipmaps where three.js makes them.
  function textureMegabytes() {
    let bytes = 0;
    const seen = new Set();
    for (const t of disposables) {
      if (!t || !t.isTexture) continue;
      const img = t.source?.data || t.image;
      if (!img || seen.has(img)) continue;
      seen.add(img);
      bytes += img.width * img.height * 4 * (t.generateMipmaps ? 4 / 3 : 1);
    }
    return Math.round(bytes / 1e5) / 10;
  }

  const lost = event => { event.preventDefault(); onLost && onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    draw,
    setStage,
    info:() => ({calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, textures:renderer.info.memory.textures,
      geometries:renderer.info.memory.geometries, textureMB:textureMegabytes()}),
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse(object => {
        object.geometry?.dispose?.();
        for (const m of [].concat(object.material || [])) m.dispose?.();
      });
      for (const t of disposables) t.dispose?.();
      renderer.dispose();
    },
  };
}
