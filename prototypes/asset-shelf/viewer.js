// Turntable viewer for the asset shelf. One WebGL canvas draws every card through scissor rectangles, so the page
// needs a single context however many models are listed. Filter with #game=<id>; #still freezes the turntable.
import * as THREE from '/vendor/three.module.js';
import {GLTFLoader} from '/three-addons/GLTFLoader.js';

const catalogue = await (await fetch('./catalogue.json')).json();
const games = [...new Set(catalogue.models.map(m => m.game))];
const params = new URLSearchParams(location.hash.slice(1));
const game = params.get('game');
const still = params.has('still');
const shown = catalogue.models.filter(m => !game || m.game === game);

const nav = document.getElementById('games');
nav.innerHTML = [`<a href="#"${game ? '' : ' aria-current="page"'}>All</a>`, ...games.map(g => `<a href="#game=${g}"${g === game ? ' aria-current="page"' : ''}>${g.replace(/-/g, ' ')}</a>`)].join('');
addEventListener('hashchange', () => location.reload());

const kb = n => `${(n / 1024).toFixed(0)} kB`;
const total = shown.reduce((n, m) => n + m.fileSize, 0);
document.getElementById('summary').textContent = `${shown.length} models${game ? ` for ${game.replace(/-/g, ' ')}` : ''} · ${(total / 1048576).toFixed(2)} MB · generated ${catalogue.generated}`;

const grid = document.getElementById('grid');
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setScissorTest(true);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const loader = new GLTFLoader();
const items = [];
for (const m of shown) {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<div class="view"></div><div class="info"><b>${m.name}</b><span class="src">${m.source.pack} · ${m.licence}</span>
    <div class="figs"><span>${m.triangles.toLocaleString('en-GB')} tris</span><span>${m.materials} mat</span><span>${m.textureSize ? `${m.textureSize} px` : 'no texture'}</span><span>${kb(m.fileSize)}</span></div>
    <span class="status ${m.status}">${{ready: 'Ready', review: 'Review', hold: 'Do not ship yet'}[m.status]}</span></div>`;
  grid.append(card);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  const pivot = new THREE.Group();
  scene.add(pivot);
  const item = {m, el: card.querySelector('.view'), scene, camera, pivot, ready: false};
  items.push(item);
  loader.loadAsync(m.file).then(gltf => {
    const obj = gltf.scene;
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    obj.position.sub(centre);
    pivot.add(obj);
    const radius = Math.max(size.x, size.y, size.z) * 0.62;
    const dist = radius / Math.tan(THREE.MathUtils.degToRad(16)) * 1.05;
    camera.position.set(dist * 0.72, dist * 0.42, dist * 0.72);
    camera.lookAt(0, 0, 0);
    item.ready = true;
  }).catch(error => { card.querySelector('.info').append(` Failed: ${error.message}`); });
}

function frame(t) {
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setScissor(0, 0, innerWidth, innerHeight);
  renderer.clear();
  for (const item of items) {
    const r = item.el.getBoundingClientRect();
    if (!item.ready || r.bottom < 0 || r.top > innerHeight) continue;
    item.pivot.rotation.y = still ? 0 : t / 2400;
    item.camera.aspect = r.width / r.height;
    item.camera.updateProjectionMatrix();
    const y = innerHeight - r.bottom;
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setScissor(r.left, y, r.width, r.height);
    renderer.render(item.scene, item.camera);
  }
  document.body.dataset.loaded = String(items.every(i => i.ready || !i.el.isConnected));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
