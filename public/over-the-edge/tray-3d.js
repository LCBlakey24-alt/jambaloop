// Over the Edge on the TV: a clockwork harbour arcade cabinet at three-quarter view. Purely presentational: it
// draws whatever tray the stage hands it (the server's stored tray, or the shared simulation replaying a stored
// drop) and never decides a result. Original artwork built from simple shapes; its own palette, not Marble Race's.
import * as THREE from '/vendor/three.module.js';
import {CHUTES, TRAY, radiusOf, shelfFace} from './pusher.js';
import {enamelOf, palette} from './flat.js';

const S = 0.1;                  // tray units to scene units
const COUNTER_HEIGHT = 0.16;
const SHELF_Y = TRAY.shelfHeight * S;
const X = x => (x - TRAY.width / 2) * S;
const Z = y => (y - TRAY.front / 2) * S;
const MAX_COUNTERS = 220;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// The harbour at dusk behind the cabinet: sky, a far lighthouse on its headland and lamp reflections on the water.
function harbourBackdrop() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#0a2236'); sky.addColorStop(0.7, '#1d4a63'); sky.addColorStop(1, '#e58c5a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.62);
    const sea = ctx.createLinearGradient(0, h * 0.62, 0, h);
    sea.addColorStop(0, '#174058'); sea.addColorStop(1, '#06151f');
    ctx.fillStyle = sea; ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#0b2232';
    ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.62); ctx.quadraticCurveTo(w * 0.78, h * 0.5, w, h * 0.54); ctx.lineTo(w, h * 0.62); ctx.fill();
    ctx.fillStyle = '#f4ead2'; ctx.fillRect(w * 0.86, h * 0.34, 14, h * 0.2);
    ctx.fillStyle = '#e8574a'; for (let i = 0; i < 3; i++) ctx.fillRect(w * 0.86, h * 0.36 + i * 26, 14, 9);
    const beam = ctx.createRadialGradient(w * 0.86 + 7, h * 0.33, 2, w * 0.86 + 7, h * 0.33, 120);
    beam.addColorStop(0, 'rgba(255,226,140,.9)'); beam.addColorStop(1, 'rgba(255,226,140,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(w * 0.86 + 7, h * 0.33, 120, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,${180 + (i * 37) % 60},120,${0.25 + (i % 5) * 0.08})`;
      ctx.fillRect((i * 151) % w, h * 0.66 + ((i * 53) % 140), 18 + (i % 4) * 8, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 60; i++) ctx.fillRect((i * 233) % w, (i * 71) % (h * 0.4), 2, 2);
  });
}

function woodTexture() {
  const texture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = palette.bed; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#94633a' : '#83552f';
      ctx.fillRect(0, i * h / 8, w, h / 8 - 3);
      ctx.fillStyle = 'rgba(60,30,10,.35)';
      ctx.fillRect(0, (i + 1) * h / 8 - 3, w, 3);
    }
    ctx.strokeStyle = 'rgba(50,25,8,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const y = (i * 97) % h;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + 3); ctx.stroke();
    }
  });
  return texture;
}

// The face of an enamel counter: white, so each counter's own colour shows through, with a pressed rim and a star.
function counterFace() {
  return canvasTexture(128, 128, (ctx, w) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w / 2, w / 2, w * 0.36, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w / 2, w / 2 - 2, w * 0.36, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? w * 0.08 : w * 0.18, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  });
}

function chuteLabel(chute) {
  return canvasTexture(128, 128, (ctx, w) => {
    ctx.fillStyle = chute.colour;
    ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2 - 4, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#fff6e3'; ctx.stroke();
    ctx.fillStyle = '#081621';
    ctx.font = '700 46px "House Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(chute.symbol, w / 2, w / 2 - 16);
    ctx.font = '800 44px "House Sans", sans-serif';
    ctx.fillText(String(chute.id), w / 2, w / 2 + 26);
  });
}

/** A persistent 3D cabinet drawn into `canvas`. Throws if WebGL is unavailable (the stage then draws flat). */
/** view (optional, for the still artwork in scripts/build-edge-art.mjs): {position, target, fov}. */
export function createTray3D(canvas, {reducedMotion = false, view} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.night);
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
  camera.position.set(...(view?.position ?? [0, 8.4, 10.6]));
  camera.lookAt(...(view?.target ?? [0, 0.2, 0.6]));

  scene.add(new THREE.HemisphereLight('#ffe8c4', '#0b2232', 1.4));
  const key = new THREE.DirectionalLight('#fff1d6', 2.1);
  key.position.set(-4, 10, 7);
  scene.add(key);
  const lipLight = new THREE.PointLight('#ffcf70', 6, 6, 2);
  lipLight.position.set(0, 1.2, Z(TRAY.front) + 0.8);
  scene.add(lipLight);

  const disposables = [];
  const keep = thing => { disposables.push(thing); return thing; };
  const backdrop = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 15)), keep(new THREE.MeshBasicMaterial({map: keep(harbourBackdrop())})));
  backdrop.position.set(0, 3.2, -9);
  scene.add(backdrop);

  // Cabinet: a teal enamel body with brass trim around the tray.
  const body = keep(new THREE.MeshStandardMaterial({color: '#12465a', roughness: 0.55, metalness: 0.2}));
  const brass = keep(new THREE.MeshStandardMaterial({color: palette.brass, roughness: 0.32, metalness: 0.85}));
  const brassDark = keep(new THREE.MeshStandardMaterial({color: palette.brassDark, roughness: 0.4, metalness: 0.8}));
  const copper = keep(new THREE.MeshStandardMaterial({color: palette.copper, roughness: 0.35, metalness: 0.85}));
  const wood = keep(new THREE.MeshStandardMaterial({map: keep(woodTexture()), roughness: 0.8}));
  const dark = keep(new THREE.MeshStandardMaterial({color: '#03111b', roughness: 1}));
  const box = (w, h, d, material, x, y, z) => {
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const W = TRAY.width * S, D = TRAY.front * S;
  // Bed and the cabinet below it.
  box(W, 0.12, D, wood, 0, -0.06, 0);
  box(W + 2.6, 1.6, D + 1.4, body, 0, -0.95, 0.1);
  // Gutters: dark troughs either side of the open front part of the bed.
  const gutterDepth = (TRAY.front - TRAY.railEnd) * S;
  box(0.7, 0.3, gutterDepth, dark, -W / 2 - 0.35, -0.18, Z(TRAY.railEnd) + gutterDepth / 2);
  box(0.7, 0.3, gutterDepth, dark, W / 2 + 0.35, -0.18, Z(TRAY.railEnd) + gutterDepth / 2);
  // Side rails along the back part, and the cabinet's side walls behind them.
  const railDepth = TRAY.railEnd * S;
  box(0.18, 0.5, railDepth, brass, -W / 2 - 0.09, 0.2, Z(0) + railDepth / 2);
  box(0.18, 0.5, railDepth, brass, W / 2 + 0.09, 0.2, Z(0) + railDepth / 2);
  box(1.2, 2.6, railDepth + 1.2, body, -W / 2 - 1, 0.9, Z(0) + railDepth / 2 - 0.6);
  box(1.2, 2.6, railDepth + 1.2, body, W / 2 + 1, 0.9, Z(0) + railDepth / 2 - 0.6);
  // The lit front lip.
  const lip = box(W, 0.08, 0.14, keep(new THREE.MeshStandardMaterial({color: palette.lip, emissive: '#ffb640', emissiveIntensity: 1.4})), 0, 0.02, Z(TRAY.front) + 0.07);
  // Back wall above the shelf, with a brass header carrying the four chutes.
  box(W + 2.4, 2.2, 0.5, body, 0, SHELF_Y + 1.1, Z(0) - 0.25);
  box(W + 2.4, 0.22, 0.6, brass, 0, SHELF_Y + 2.2, Z(0) - 0.2);
  for (const chute of CHUTES) {
    const slide = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.42, 0.42, 1.9, 24, 1, true)), copper);
    slide.material.side = THREE.DoubleSide;
    slide.rotation.x = -0.75;
    slide.position.set(X(chute.x), SHELF_Y + 1.25, Z(chute.y) - 0.95);
    scene.add(slide);
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(0.44, 0.06, 10, 24)), brass);
    ring.position.set(X(chute.x), SHELF_Y + 1.95, Z(chute.y) - 1.55);
    ring.rotation.x = -0.75 + Math.PI / 2;
    scene.add(ring);
    const badge = new THREE.Mesh(keep(new THREE.CircleGeometry(0.42, 32)), keep(new THREE.MeshBasicMaterial({map: keep(chuteLabel(chute)), transparent: true})));
    badge.position.set(X(chute.x), SHELF_Y + 1.62, Z(0) + 0.02);
    scene.add(badge);
  }
  // The moving shelf: a brass deck with a darker face. It reaches back under the wall.
  const shelfDepth = (TRAY.shelfFront + TRAY.stroke) * S;
  const shelf = new THREE.Group();
  const deck = new THREE.Mesh(keep(new THREE.BoxGeometry(W, SHELF_Y, shelfDepth)), [brassDark, brassDark, brass, brassDark, brassDark, brassDark]);
  deck.position.set(0, SHELF_Y / 2, -shelfDepth / 2);
  shelf.add(deck);
  const faceTrim = new THREE.Mesh(keep(new THREE.BoxGeometry(W, 0.08, 0.06)), brass);
  faceTrim.position.set(0, SHELF_Y, 0.02);
  shelf.add(faceTrim);
  scene.add(shelf);

  // Counters: enamel discs (one instanced mesh), and the gold Lighthouse token.
  const counterGeometry = keep(new THREE.CylinderGeometry(TRAY.radius * S, TRAY.radius * S, COUNTER_HEIGHT, 28));
  const counterSide = keep(new THREE.MeshStandardMaterial({roughness: 0.4, metalness: 0.1}));
  const counterTop = keep(new THREE.MeshStandardMaterial({roughness: 0.3, metalness: 0.1, map: keep(counterFace())}));
  const counters = new THREE.InstancedMesh(counterGeometry, [counterSide, counterTop, counterSide], MAX_COUNTERS);
  counters.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  counters.count = 0;
  scene.add(counters);
  const lighthouse = new THREE.Mesh(keep(new THREE.CylinderGeometry(TRAY.lighthouseRadius * S, TRAY.lighthouseRadius * S, COUNTER_HEIGHT * 1.4, 36)),
    keep(new THREE.MeshStandardMaterial({color: palette.lighthouse, emissive: '#b37a12', emissiveIntensity: 0.55, metalness: 0.45, roughness: 0.3})));
  const tower = new THREE.Mesh(keep(new THREE.ConeGeometry(0.2, 0.46, 14)), keep(new THREE.MeshStandardMaterial({color: '#fff3b8', emissive: '#ffd36b', emissiveIntensity: 0.8})));
  tower.position.y = COUNTER_HEIGHT * 0.7 + 0.23;
  lighthouse.add(tower);
  const glow = new THREE.PointLight('#ffd36b', 2.5, 2.2, 2);
  glow.position.y = 0.5;
  lighthouse.add(glow);
  scene.add(lighthouse);
  const matrix = new THREE.Matrix4();
  const colour = new THREE.Color();
  const tilt = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const position = new THREE.Vector3();

  let width = 0, height = 0;
  function resize(w, h) {
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    // Keep the whole cabinet in view on narrower stages.
    camera.fov = view?.fov ?? (camera.aspect < 1.5 ? 44 : 36);
    camera.updateProjectionMatrix();
  }

  function place(disc, y, rotation = 0) {
    position.set(X(disc.x), y, Z(disc.y));
    tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), rotation);
    matrix.compose(position, tilt, scale);
  }

  /** extra: {falling:[{x,y,kind,id,t}], ghost:{x,y,height}, chute, time} */
  function draw(tray, extra = {}) {
    shelf.position.z = Z(shelfFace(tray.tick));
    let count = 0;
    let lighthouseShown = false;
    const add = (disc, y, rotation = 0) => {
      if (disc.kind === 'lighthouse') {
        lighthouse.position.set(X(disc.x), y + 0.03, Z(disc.y));
        lighthouse.rotation.set(rotation, 0, 0);
        lighthouseShown = true;
        return;
      }
      if (count >= MAX_COUNTERS) return;
      place(disc, y, rotation);
      counters.setMatrixAt(count, matrix);
      counters.setColorAt(count, colour.set(enamelOf(disc.id)));
      count++;
    };
    const rising = extra.rising;
    for (const disc of tray.discs) {
      const lift = rising?.ids.has(disc.id) ? 1.6 * (1 - rising.k) * (1 - rising.k) : 0;
      add(disc, (disc.tier === 0 ? SHELF_Y : 0) + COUNTER_HEIGHT / 2 + lift);
    }
    for (const fall of extra.falling ?? []) {
      // Over the edge: a short tumble down in front of the lip, or sideways into a gutter.
      const t = Math.min(1, fall.t);
      const drop = 2.2 * t * t;
      add({...fall, y: fall.y + 6 * t}, COUNTER_HEIGHT / 2 - drop, t * 1.6);
    }
    if (extra.ghost) add({id: extra.ghost.id ?? 0, kind: 'counter', x: extra.ghost.x, y: extra.ghost.y}, SHELF_Y + COUNTER_HEIGHT / 2 + (extra.ghost.height ?? 0), extra.ghost.rotation ?? 0);
    counters.count = count;
    counters.instanceMatrix.needsUpdate = true;
    if (counters.instanceColor) counters.instanceColor.needsUpdate = true;
    lighthouse.visible = lighthouseShown;
    if (!reducedMotion && lighthouseShown) glow.intensity = 2 + Math.sin((extra.time ?? 0) / 300) * 0.8;
    lip.material.emissiveIntensity = extra.flash ? 3 : 1.4;
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const thing of disposables) thing.dispose?.();
    counters.dispose();
    renderer.dispose();
  }
  return {draw, resize, dispose, kind: '3d'};
}
