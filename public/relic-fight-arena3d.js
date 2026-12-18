// Relic Riot fights: the 3D arena. Loaded only by a Relic Riot TV that is drawing fights in 3D (public/relic-fights.js
// imports it on demand), so three.js never reaches the home screen, the lobby or a phone. Built from the look test
// (prototypes/relic-riot-fights/arena3d.js). Purely presentational: it draws whatever frame it is given.
// Characters are standees: the existing Moonmoss portrait on an arched card on a round base. No model files, no
// real-time shadows (soft blob shadows), unlit faces for TV readability, pixel ratio capped at 1.5.
import * as THREE from '/vendor/three.module.js';
import {STANDEE, cameraPose} from './relic-fight-motion.js';

const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const canvasOf = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

function floorPicture(g, w) {
  const c = w / 2;
  g.fillStyle = '#1f1a27'; g.fillRect(0, 0, w, w);
  const rings = [0, 110, 215, 315, 410, 500].map(r => r * w / 1024);
  let n = 0;
  for (let k = 0; k < rings.length - 1; k++) {
    const r0 = rings[k], r1 = rings[k + 1], count = k === 0 ? 1 : Math.round(2 * Math.PI * (r0 + r1) / 2 / (105 * w / 1024));
    for (let i = 0; i < count; i++) {
      n++;
      const a0 = (i + hash(k) * .5) / count * Math.PI * 2, a1 = (i + 1 + hash(k) * .5) / count * Math.PI * 2;
      g.beginPath();
      if (k === 0) g.arc(c, c, r1 - 3, 0, Math.PI * 2);
      else { g.arc(c, c, r1 - 3, a0 + .012, a1 - .012); g.arc(c, c, r0 + 3, a1 - .012, a0 + .012, true); }
      g.closePath(); g.fillStyle = ['#4a3f56', '#40374c', '#463c50', '#3b3346', '#4f4459'][Math.floor(hash(n) * 5)]; g.fill();
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = hash(i + 40) * Math.PI * 2, r = (140 + hash(i + 90) * 370) * w / 1024;
    g.globalAlpha = .18 + hash(i) * .25; g.fillStyle = hash(i + 7) > .5 ? '#5f7a4a' : '#4c6a45';
    g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, (14 + hash(i + 3) * 40) * w / 1024, (8 + hash(i + 5) * 16) * w / 1024, a, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = .55; g.strokeStyle = '#eecb85'; g.lineWidth = 6 * w / 1024;
  g.beginPath(); g.arc(c, c, 497 * w / 1024, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = .5; g.fillStyle = '#eecb85';
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = (i % 2 ? 26 : 92) * w / 1024; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r); } g.closePath(); g.fill();
  g.globalAlpha = 1;
}

function backdropPicture(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0e0c18'); sky.addColorStop(.55, '#2a2140'); sky.addColorStop(1, '#3d2c48');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { g.globalAlpha = .3 + hash(i) * .6; g.fillStyle = '#fff6dc'; g.fillRect(hash(i + 1) * w, hash(i + 2) * h * .5, 2, 2); }
  g.globalAlpha = .5; g.fillStyle = '#f7ecd0'; g.beginPath(); g.arc(w * .62, h * .17, h * .065, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  // A mossy viaduct, market awnings and festoon lights, like the portraits' own backgrounds.
  g.fillStyle = '#211b2c'; const v = h * .38;
  g.fillRect(0, v, w, h * .066);
  for (let x = 0; x < w; x += w / 12) { g.fillRect(x, v, w / 51, h); }
  g.fillStyle = '#3c5238'; g.globalAlpha = .6;
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(hash(i + 20) * w, v + hash(i + 21) * 30, 20 + hash(i) * 30, 6, 0, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * w / 9 + hash(i) * 30, y = h * .66, sw = w / 14;
    g.fillStyle = '#18141f'; g.fillRect(x, y, sw, h - y);
    for (let s = 0; s < 6; s++) { g.fillStyle = s % 2 ? '#5b2e40' : '#8d6a46'; g.fillRect(x - 6 + s * (sw + 12) / 6, y, (sw + 12) / 6, 22); }
    g.fillStyle = '#ffcf7a'; g.globalAlpha = .55; g.fillRect(x + 10, y + 36, sw - 20, 20); g.globalAlpha = 1;
  }
  for (let k = 0; k < 3; k++) {
    const y0 = h * (.2 + k * .1);
    for (let x = 0; x < w; x += 22) {
      const y = y0 + 30 * Math.sin((x % 400) / 400 * Math.PI);
      const r = g.createRadialGradient(x, y, 0, x, y, 8);
      r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = r; g.fillRect(x - 8, y - 8, 16, 16);
    }
  }
}

/**
 * Builds the arena for these seats. Throws (and the caller uses the flat version) if WebGL cannot start.
 * art: {faces, castFaces, sprites, deckBack}; onLost: called once if the graphics context is lost.
 */
export function createArena(canvas, scene, art, {onLost, pixelRatio = 1} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:pixelRatio <= 1, powerPreference:'default', failIfMajorPerformanceCaveat:false});
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const three = new THREE.Scene();
  three.background = new THREE.Color('#1b1727');
  three.fog = new THREE.Fog('#1b1727', 22, 48);
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, .1, 90);
  three.add(new THREE.HemisphereLight('#d7c8ff', '#2a2233', 1.25));
  const key = new THREE.DirectionalLight('#ffe2b0', 1.7);
  key.position.set(-4, 9, 7);
  three.add(key);

  const textures = [];
  const sizes = new Map();
  function tex(source) {
    const t = new THREE.CanvasTexture(source);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    sizes.set(t, [source.width, source.height]);
    textures.push(t);
    return t;
  }
  // Floor and backdrop are half the look test's size (512 and 1024 × 256): the brief's note on saving texture memory.
  const radius = Math.max(9.6, scene.rx + 4);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), new THREE.MeshLambertMaterial({map:tex(canvasOf(512, 512, floorPicture))}));
  floor.rotation.x = -Math.PI / 2; floor.scale.set(1, .62, 1);
  three.add(floor);
  const rimCount = 58;
  const rim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .42, .55), new THREE.MeshLambertMaterial({color:'#4a3f56'}), rimCount);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < rimCount; i++) {
    const a = i / rimCount * Math.PI * 2, x = Math.cos(a) * (radius + .3), z = Math.sin(a) * (radius + .3) * .62;
    q.setFromAxisAngle(yAxis, Math.atan2(x, z));
    m4.compose(v.set(x, .2 + hash(i) * .06, z), q, sc.set(1.02 + hash(i + 2) * .1, 1 + hash(i + 4) * .25, 1));
    rim.setMatrixAt(i, m4);
    rim.setColorAt(i, new THREE.Color().setHSL(.76, .12, .26 + hash(i + 9) * .08));
  }
  three.add(rim);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(radius * 2.2, radius * 2.2, 14, 40, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshBasicMaterial({map:tex(canvasOf(1024, 256, backdropPicture)), side:THREE.BackSide, fog:false}));
  back.position.y = 4;
  three.add(back);
  const glowTex = tex(art.sprites.glow);
  const posts = [[-radius * .77, -radius * .48], [0, -radius * .62], [radius * .77, -radius * .48]];
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .09, 2.6, 8), new THREE.MeshLambertMaterial({color:'#3b3127'}), posts.length);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(.24, .32, .24), new THREE.MeshBasicMaterial({color:'#ffcf7a'}), posts.length);
  posts.forEach(([x, z], i) => { m4.makeTranslation(x, 1.3, z); pole.setMatrixAt(i, m4); m4.makeTranslation(x, 2.75, z); lamp.setMatrixAt(i, m4); });
  three.add(pole, lamp);

  // ---------- Standees ----------
  const {w:SW, h:SH, r:SR} = STANDEE;
  const shape = new THREE.Shape();
  shape.moveTo(-SW / 2, 0); shape.lineTo(-SW / 2, SH - SR); shape.absarc(0, SH - SR, SR, Math.PI, 0, true); shape.lineTo(SW / 2, 0); shape.closePath();
  const edgeGeo = new THREE.ExtrudeGeometry(shape, {depth:.08, bevelEnabled:false, curveSegments:16});
  const faceGeo = new THREE.ShapeGeometry(shape, 16);
  const uv = faceGeo.attributes.uv, pos = faceGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + SW / 2) / SW, pos.getY(i) / SH);
  const baseGeo = new THREE.CylinderGeometry(.44, .5, .12, 24);
  const blobGeo = new THREE.PlaneGeometry(1, 1);
  const capMat = new THREE.MeshLambertMaterial({color:'#2a2233'});
  const grey = new THREE.Color(.5, .5, .56);
  const figures = {};
  for (const seat of scene.seats) {
    if (figures[seat.heroId]) continue;
    const colour = new THREE.Color(scene.colours[seat.heroId] ?? '#eecb85');
    const faceTex = tex(art.faces[seat.heroId]);
    const castTex = art.castFaces[seat.heroId] ? tex(art.castFaces[seat.heroId]) : null;
    const faceMat = new THREE.MeshBasicMaterial({map:faceTex});
    const edgeMat = new THREE.MeshLambertMaterial({color:colour.clone().lerp(new THREE.Color('#eecb85'), .35)});
    const baseMat = new THREE.MeshLambertMaterial({color:colour.clone().multiplyScalar(.45)});
    const root = new THREE.Group();
    const base = new THREE.Mesh(baseGeo, baseMat); base.position.y = .06;
    const body = new THREE.Group(); body.position.y = .1;
    const edge = new THREE.Mesh(edgeGeo, [capMat, edgeMat]); edge.position.z = -.04;
    const face = new THREE.Mesh(faceGeo, faceMat); face.position.z = .0405;
    body.add(edge, face);
    root.add(base, body);
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({map:glowTex, color:'#000000', transparent:true, opacity:.5, depthWrite:false}));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .015;
    three.add(root, blob);
    figures[seat.heroId] = {root, body, faceMat, edgeMat, baseMat, faceTex, castTex, edgeColour:edgeMat.color.clone(), baseColour:baseMat.color.clone(), blob};
  }

  // ---------- Effect pools (made once, shown as needed) ----------
  const spriteTex = {};
  for (const name of ['burst', 'heart', 'chain', 'cloud', 'zap', 'dust']) spriteTex[name] = tex(art.sprites[name]);
  const pools = {};
  function pool(type, count, make) { pools[type] = {items:Array.from({length:count}, () => { const o = make(); o.visible = false; three.add(o); return o; }), used:0}; }
  // Impacts and glows draw over the standees, so a hit is never hidden behind the attacker.
  const spriteOf = (map, additive, onTop) => () => new THREE.Sprite(new THREE.SpriteMaterial({map, transparent:true, depthWrite:false, depthTest:!onTop, blending:additive ? THREE.AdditiveBlending : THREE.NormalBlending}));
  pool('burst', 10, spriteOf(spriteTex.burst, false, true));
  pool('glow', 18, spriteOf(glowTex, true, true));
  pool('heart', 6, spriteOf(spriteTex.heart, false));
  pool('dust', 10, spriteOf(spriteTex.dust, false));
  pool('cloud', 5, spriteOf(spriteTex.cloud, false));
  pool('zap', 12, spriteOf(spriteTex.zap, true));
  pool('chain', 1, spriteOf(spriteTex.chain, false));
  const ringGeo = new THREE.RingGeometry(.82, 1, 40);
  pool('ring', 4, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide})); m.rotation.x = -Math.PI / 2; return m; });
  const bubbleGeo = new THREE.IcosahedronGeometry(1, 2);
  pool('bubble', 3, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({color:'#9fd3f0', transparent:true, opacity:.2, depthWrite:false})));
    g.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({color:'#c5e6f8', wireframe:true, transparent:true, opacity:.55, depthWrite:false})));
    return g;
  });
  const tokenGeo = new THREE.OctahedronGeometry(1);
  pool('token', 6, () => new THREE.Mesh(tokenGeo, new THREE.MeshLambertMaterial({color:'#9fd3f0', emissive:'#3d6f8a', transparent:true})));
  const cardGeo = new THREE.PlaneGeometry(.62, .84);
  const deckTex = tex(art.deckBack);
  pool('card', 4, () => new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({map:deckTex, transparent:true, side:THREE.DoubleSide, alphaTest:.05})));
  const wallGeo = new THREE.PlaneGeometry(1.4, 1.75); wallGeo.translate(0, .875, 0);
  const trellisTex = tex(art.sprites.trellis);
  pool('wall', 2, () => new THREE.Mesh(wallGeo, new THREE.MeshLambertMaterial({map:trellisTex, transparent:true, alphaTest:.1, side:THREE.DoubleSide})));
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({color:'#c5e6f8', transparent:true}), 20);
  shards.count = 0; three.add(shards);
  const euler = new THREE.Euler();

  function place(e) {
    const type = e.type === 'bolt' ? 'glow' : e.type;
    if (type === 'shard') {
      if (shards.count >= 20) return;
      m4.compose(v.set(...e.p), q.setFromEuler(euler.set(e.rot, e.rot * .7, 0)), sc.setScalar(e.s));
      shards.setMatrixAt(shards.count++, m4); shards.material.opacity = Math.min(shards.material.opacity, e.o);
      return;
    }
    const p = pools[type];
    if (!p || p.used >= p.items.length) return;
    const o = p.items[p.used++];
    o.visible = true;
    o.position.set(...e.p);
    const opacity = Math.max(0, Math.min(1, e.o));
    if (o.isSprite) {
      o.material.opacity = opacity;
      o.material.color.set(e.c ?? '#ffffff');
      o.material.rotation = e.rot ?? 0;
      if (type === 'zap') o.scale.set(e.s * .45, e.s, 1);
      else if (e.type === 'bolt') {
        o.scale.setScalar(e.s * 1.6);
        if (p.used < p.items.length) { const core = p.items[p.used++]; core.visible = true; core.position.set(...e.p); core.material.color.set('#ffffff'); core.material.opacity = 1; core.scale.setScalar(e.s * .7); core.material.rotation = 0; }
      } else o.scale.setScalar(e.s);
    } else if (type === 'ring') { o.scale.set(e.s, e.s, 1); o.material.color.set(e.c ?? '#ffffff'); o.material.opacity = opacity; }
    else if (type === 'bubble') { o.scale.setScalar(e.s); o.children[0].material.opacity = .2 * opacity; o.children[1].material.opacity = (e.crack ? .9 : .55) * opacity; }
    else if (type === 'token') { o.scale.set(e.s * .7, e.s, e.s * .7); o.rotation.y = e.rot; o.material.opacity = opacity; }
    else if (type === 'card') { o.scale.setScalar(e.s / .62); o.rotation.set(-.3, e.spin ?? 0, e.rot ?? 0); o.material.opacity = opacity; }
    else if (type === 'wall') { o.rotation.y = Math.atan2(e.face.x, e.face.z); o.material.opacity = opacity; o.position.y = e.p[1]; }
  }

  const axis = new THREE.Vector3(), qYaw = new THREE.Quaternion();
  const uploaded = new Set();
  let lostOnce = false;
  const lost = event => { event.preventDefault(); if (lostOnce) return; lostOnce = true; onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    kind:'3d',
    resize(width, height) { renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); },
    draw(F, sceneNow, view) {
      const pose = cameraPose(view, F);
      camera.position.set(...pose.pos); camera.lookAt(...pose.look); camera.fov = pose.fov; camera.updateProjectionMatrix();
      for (const seat of sceneNow.seats) {
        const fig = F.figs[seat.id], f = figures[seat.heroId];
        if (!fig || !f) continue;
        const yawCam = Math.atan2(pose.pos[0] - fig.x, pose.pos[2] - fig.z);
        const turn = Math.max(-1.1, Math.min(1.1, wrap(Math.atan2(fig.dir.x, fig.dir.z) - yawCam) * fig.turn * .6));
        qYaw.setFromAxisAngle(yAxis, yawCam + turn);
        const a = Math.abs(fig.lean), s = Math.sign(fig.lean) || 1, d = fig.leanDir;
        const dl = Math.hypot(d.x, d.z) || 1, dx = d.x / dl, dz = d.z / dl;
        axis.set(dz, 0, -dx);
        f.root.quaternion.setFromAxisAngle(axis, fig.lean).multiply(qYaw);
        f.root.position.set(fig.x + s * dx * .47 * (1 - Math.cos(a)), fig.y + .47 * Math.sin(a), fig.z + s * dz * .47 * (1 - Math.cos(a)));
        f.body.scale.set(1 + (1 - fig.squash) * .6, fig.squash, 1);
        f.faceMat.map = fig.cast && f.castTex ? f.castTex : f.faceTex;
        f.faceMat.color.setScalar(1 + fig.flash * .9).lerp(grey, fig.grey * .7);
        f.edgeMat.color.copy(f.edgeColour).lerp(grey, fig.grey);
        f.baseMat.color.copy(f.baseColour).lerp(grey, fig.grey * .6);
        const transparent = fig.alpha < .999;
        for (const m of [f.faceMat, f.edgeMat, f.baseMat]) { if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; } m.opacity = fig.alpha; }
        f.blob.position.set(fig.x, .015, fig.z);
        f.blob.scale.setScalar(1.5 * (1 + Math.min(1, fig.y * .25)) * (1 + .6 * Math.min(1, a)));
        f.blob.material.opacity = .5 * (1 - Math.min(.7, fig.y * .3)) * fig.alpha;
      }
      for (const p of Object.values(pools)) { for (let i = 0; i < p.used; i++) p.items[i].visible = false; p.used = 0; }
      shards.count = 0; shards.material.opacity = 1;
      for (const e of F.effects) place(e);
      shards.instanceMatrix.needsUpdate = true;
      renderer.render(three, camera);
      three.traverseVisible(o => { for (const m of [].concat(o.material || [])) if (m.map) uploaded.add(m.map); });
    },
    info() {
      let bytes = 0;
      for (const t of uploaded) { const [w, h] = sizes.get(t) ?? [0, 0]; bytes += w * h * 4 * (t.generateMipmaps ? 4 / 3 : 1); }
      return {renderer:'webgl', calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, textures:renderer.info.memory.textures,
        geometries:renderer.info.memory.geometries, textureMB:Math.round(bytes / 1048576 * 10) / 10, texturesSeen:uploaded.size};
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      three.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) m.dispose?.(); });
      for (const t of textures) t.dispose();
      renderer.dispose();
    },
  };
}
