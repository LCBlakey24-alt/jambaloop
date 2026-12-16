// Relic Riot fights look test: the 3D arena (ES module). Purely presentational: it draws RRF.frame() for whatever time
// it is given. Characters are standees: the existing Moonmoss portrait on an arched card 8 cm thick (in arena units),
// on a round base, lit and shadowed in a small arena. No model files, no real-time shadows (soft blob shadows),
// unlit faces for TV readability, pixel ratio capped at 1.5. three.js is the repository's own dependency (package.json),
// loaded from node_modules when the repository root is served, or from the game server's /vendor path. No CDN.
let THREE;
async function loadThree() {
  try { return await import('../../node_modules/three/build/three.module.js'); }
  catch { return await import('/vendor/three.module.js'); }
}

const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export async function createArena(canvas, S, {faces, castFaces, sprites, deckBack, quality, onLost}) {
  THREE = await loadThree();
  const RRF = window.RRF;
  const renderer = new THREE.WebGLRenderer({canvas, antialias:quality !== 'low', powerPreference:'high-performance'});
  renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(1280, 720, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1727');
  scene.fog = new THREE.Fog('#1b1727', 18, 36);
  const camera = new THREE.PerspectiveCamera(36, 1280 / 720, .1, 80);
  scene.add(new THREE.HemisphereLight('#d7c8ff', '#2a2233', 1.25));
  const key = new THREE.DirectionalLight('#ffe2b0', 1.7);
  key.position.set(-4, 9, 7);
  scene.add(key);

  const disposables = [];
  const sizes = new Map();
  function tex(source, {repeat, srgb = true} = {}) {
    const t = source instanceof THREE.Texture ? source : new THREE.CanvasTexture(source);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
    sizes.set(t, [source.width, source.height]);
    disposables.push(t);
    return t;
  }
  const canvasOf = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

  // ---------- The Moonmoss Arena: flagstone floor with moss, a gold rune ring and the four-point relic ----------
  const floorTex = tex(canvasOf(1024, 1024, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#1f1a27'; g.fillRect(0, 0, w, w);
    const rings = [0, 110, 215, 315, 410, 500];
    let n = 0;
    for (let k = 0; k < rings.length - 1; k++) {
      const r0 = rings[k], r1 = rings[k + 1], count = k === 0 ? 1 : Math.round(2 * Math.PI * (r0 + r1) / 2 / 105);
      for (let i = 0; i < count; i++) {
        n++;
        const a0 = (i + hash(k) * .5) / count * Math.PI * 2, a1 = (i + 1 + hash(k) * .5) / count * Math.PI * 2;
        const shade = ['#4a3f56', '#40374c', '#463c50', '#3b3346', '#4f4459'][Math.floor(hash(n) * 5)];
        g.beginPath();
        if (k === 0) g.arc(c, c, r1 - 5, 0, Math.PI * 2);
        else { g.arc(c, c, r1 - 5, a0 + .012, a1 - .012); g.arc(c, c, r0 + 5, a1 - .012, a0 + .012, true); }
        g.closePath(); g.fillStyle = shade; g.fill();
      }
    }
    // Moss in the cracks and on the outer stones.
    for (let i = 0; i < 70; i++) {
      const a = hash(i + 40) * Math.PI * 2, r = 140 + hash(i + 90) * 370;
      g.globalAlpha = .18 + hash(i) * .25; g.fillStyle = hash(i + 7) > .5 ? '#5f7a4a' : '#4c6a45';
      g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 14 + hash(i + 3) * 40, 8 + hash(i + 5) * 16, a, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // Gold rune ring and the four-point relic at the centre (the deck's own emblem shape).
    g.strokeStyle = '#eecb85'; g.globalAlpha = .55; g.lineWidth = 6;
    g.beginPath(); g.arc(c, c, 497, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(c, c, 480, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * 488, c + Math.sin(a) * 488); g.rotate(a); g.fillStyle = '#eecb85'; g.fillRect(-3, -5, 6, 10); g.restore(); }
    g.globalAlpha = .5; g.fillStyle = '#eecb85';
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 26 : 92; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r); } g.closePath(); g.fill();
    g.globalAlpha = 1;
  }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.6, 80), new THREE.MeshLambertMaterial({map:floorTex}));
  floor.rotation.x = -Math.PI / 2; floor.scale.set(1, .62, 1);
  scene.add(floor);
  // A low stone rim, one instanced mesh.
  const rimCount = 58;
  const rim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .42, .55), new THREE.MeshLambertMaterial({color:'#4a3f56'}), rimCount);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < rimCount; i++) {
    const a = i / rimCount * Math.PI * 2, x = Math.cos(a) * 9.9, z = Math.sin(a) * 9.9 * .62;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(x, z));
    m4.compose(v.set(x, .2 + hash(i) * .06, z), q, sc.set(1.02 + hash(i + 2) * .1, 1 + hash(i + 4) * .25, 1));
    rim.setMatrixAt(i, m4);
    rim.setColorAt(i, new THREE.Color().setHSL(.76, .12, .26 + hash(i + 9) * .08));
  }
  scene.add(rim);

  // Backdrop: night sky, a mossy viaduct, market awnings and festoon lights, like the portraits' own backgrounds.
  const backTex = tex(canvasOf(2048, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0e0c18'); sky.addColorStop(.55, '#2a2140'); sky.addColorStop(1, '#3d2c48');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.globalAlpha = .3 + hash(i) * .6; g.fillStyle = '#fff6dc'; g.fillRect(hash(i + 1) * w, hash(i + 2) * h * .5, 2, 2); }
    g.globalAlpha = .5; g.fillStyle = '#f7ecd0'; g.beginPath(); g.arc(w * .62, 90, 34, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    // Viaduct.
    g.fillStyle = '#211b2c';
    g.fillRect(0, h * .38, w, 34);
    for (let x = 0; x < w; x += 170) {
      g.fillRect(x, h * .38, 40, h);
      g.beginPath(); g.moveTo(x + 40, h * .38 + 34); g.quadraticCurveTo(x + 105, h * .38 + 110, x + 170, h * .38 + 34); g.lineTo(x + 170, h * .38 + 30); g.lineTo(x + 40, h * .38 + 30); g.fill();
    }
    g.fillStyle = '#3c5238'; g.globalAlpha = .6;
    for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(hash(i + 20) * w, h * .38 + hash(i + 21) * 30, 20 + hash(i) * 40, 7, 0, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    // Market stalls with striped awnings.
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 230 + hash(i) * 60, y = h * .66, sw = 150;
      g.fillStyle = '#18141f'; g.fillRect(x, y, sw, h - y);
      for (let s = 0; s < 6; s++) { g.fillStyle = s % 2 ? '#5b2e40' : '#8d6a46'; g.beginPath(); g.moveTo(x - 10 + s * (sw + 20) / 6, y); g.lineTo(x - 10 + (s + 1) * (sw + 20) / 6, y); g.lineTo(x - 4 + (s + 1) * (sw + 8) / 6, y + 26); g.lineTo(x - 4 + s * (sw + 8) / 6, y + 26); g.fill(); }
      g.fillStyle = '#ffcf7a'; g.globalAlpha = .55; g.fillRect(x + 20, y + 44, sw - 40, 26); g.globalAlpha = 1;
    }
    // Festoon lights.
    for (let k = 0; k < 3; k++) {
      const y0 = h * (.2 + k * .1);
      for (let x = 0; x < w; x += 22) {
        const y = y0 + 40 * Math.sin((x % 512) / 512 * Math.PI);
        const r = g.createRadialGradient(x, y, 0, x, y, 9);
        r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(1, 'rgba(255,214,140,0)');
        g.fillStyle = r; g.fillRect(x - 9, y - 9, 18, 18);
      }
    }
    // Hanging ferns at the top.
    g.fillStyle = '#1f3326';
    for (let i = 0; i < 30; i++) { const x = hash(i + 60) * w; for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + j * 5, j * 13, 6, 16, .6, 0, Math.PI * 2); g.fill(); } }
  }));
  const back = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 12, 48, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshBasicMaterial({map:backTex, side:THREE.BackSide, fog:false}));
  back.position.y = 3.6;
  scene.add(back);
  // Lantern posts at the back of the rim (two instanced meshes) and their glows.
  const posts = [[-7.4, -4.6], [0, -6.0], [7.4, -4.6]];
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .09, 2.6, 8), new THREE.MeshLambertMaterial({color:'#3b3127'}), posts.length);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(.24, .32, .24), new THREE.MeshBasicMaterial({color:'#ffcf7a'}), posts.length);
  posts.forEach(([x, z], i) => {
    m4.makeTranslation(x, 1.3, z); pole.setMatrixAt(i, m4);
    m4.makeTranslation(x, 2.75, z); lamp.setMatrixAt(i, m4);
  });
  scene.add(pole, lamp);
  const glowTex = tex(sprites.glow);
  for (const [x, z] of posts) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:'#ffcf7a', transparent:true, opacity:.55, depthWrite:false, blending:THREE.AdditiveBlending}));
    s.position.set(x, 2.75, z); s.scale.set(1.8, 1.8, 1); scene.add(s);
  }

  // ---------- Standees ----------
  const {w:SW, h:SH, r:SR} = RRF.STANDEE;
  const shape = new THREE.Shape();
  shape.moveTo(-SW / 2, 0); shape.lineTo(-SW / 2, SH - SR); shape.absarc(0, SH - SR, SR, Math.PI, 0, true); shape.lineTo(SW / 2, 0); shape.closePath();
  const edgeGeo = new THREE.ExtrudeGeometry(shape, {depth:.08, bevelEnabled:false, curveSegments:24});
  const faceGeo = new THREE.ShapeGeometry(shape, 24);
  const uv = faceGeo.attributes.uv, pos = faceGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + SW / 2) / SW, pos.getY(i) / SH);
  const baseGeo = new THREE.CylinderGeometry(.44, .5, .12, 32);
  const blobGeo = new THREE.PlaneGeometry(1, 1);
  const capMat = new THREE.MeshLambertMaterial({color:'#2a2233'});
  const blobMat = new THREE.MeshBasicMaterial({map:glowTex, color:'#000000', transparent:true, opacity:.5, depthWrite:false});
  const heroes = [...new Set(S.tables.flatMap(t => t.seats.map(s => s.heroId)))];
  const figures = {};
  const grey = new THREE.Color(.5, .5, .56);
  for (const id of heroes) {
    const hero = RRF.CHAR[id];
    const colour = new THREE.Color(hero.colour);
    const faceTex = tex(faces[id]);
    const castTex = castFaces[id] ? tex(castFaces[id]) : null;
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
    const blob = new THREE.Mesh(blobGeo, blobMat.clone());
    blob.rotation.x = -Math.PI / 2; blob.position.y = .015;
    scene.add(root, blob);
    figures[id] = {root, body, face, faceMat, edgeMat, baseMat, faceTex, castTex, colour, edgeColour:edgeMat.color.clone(), baseColour:baseMat.color.clone(), blob};
  }

  // ---------- Effect pools (created once, shown as needed) ----------
  const spriteTex = {burst:tex(sprites.burst), heart:tex(sprites.heart), chain:tex(sprites.chain), cloud:tex(sprites.cloud), zap:tex(sprites.zap), dust:tex(sprites.dust)};
  const pools = {};
  function pool(type, count, make) { pools[type] = {items:Array.from({length:count}, () => { const o = make(); o.visible = false; scene.add(o); return o; }), used:0}; }
  // Impacts and glows draw over the standees (no depth test), so a hit is never hidden behind the attacker.
  const spriteOf = (map, additive, onTop) => () => new THREE.Sprite(new THREE.SpriteMaterial({map, transparent:true, depthWrite:false, depthTest:!onTop, blending:additive ? THREE.AdditiveBlending : THREE.NormalBlending}));
  pool('burst', 10, spriteOf(spriteTex.burst, false, true));
  pool('glow', 18, spriteOf(glowTex, true, true));
  pool('heart', 4, spriteOf(spriteTex.heart, false));
  pool('dust', 10, spriteOf(spriteTex.dust, false));
  pool('cloud', 5, spriteOf(spriteTex.cloud, false));
  pool('zap', 6, spriteOf(spriteTex.zap, true));
  pool('chain', 1, spriteOf(spriteTex.chain, false));
  const ringGeo = new THREE.RingGeometry(.82, 1, 48);
  pool('ring', 4, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide})); m.rotation.x = -Math.PI / 2; return m; });
  const bubbleGeo = new THREE.IcosahedronGeometry(1, 2);
  pool('bubble', 2, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({color:'#9fd3f0', transparent:true, opacity:.2, depthWrite:false})));
    g.add(new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({color:'#c5e6f8', wireframe:true, transparent:true, opacity:.55, depthWrite:false})));
    return g;
  });
  const tokenGeo = new THREE.OctahedronGeometry(1);
  pool('token', 6, () => new THREE.Mesh(tokenGeo, new THREE.MeshLambertMaterial({color:'#9fd3f0', emissive:'#3d6f8a', transparent:true})));
  const deckTex = tex(deckBack);
  const cardGeo = new THREE.PlaneGeometry(.62, .84);
  pool('card', 4, () => new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({map:deckTex, transparent:true, side:THREE.DoubleSide, alphaTest:.05})));
  const trellisTex = tex(sprites.trellis);
  const wallGeo = new THREE.PlaneGeometry(1.4, 1.75); wallGeo.translate(0, .875, 0);
  pool('wall', 2, () => new THREE.Mesh(wallGeo, new THREE.MeshLambertMaterial({map:trellisTex, transparent:true, alphaTest:.1, side:THREE.DoubleSide})));
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({color:'#c5e6f8', transparent:true}), 20);
  shards.count = 0; scene.add(shards);

  function take(type) { const p = pools[type]; const o = p.items[p.used++]; return o; }
  function place(e) {
    const type = e.type === 'bolt' ? 'glow' : e.type;
    if (type === 'shard') {
      if (shards.count >= 20) return;
      m4.compose(v.set(...e.p), q.setFromEuler(new THREE.Euler(e.rot, e.rot * .7, 0)), sc.setScalar(e.s));
      shards.setMatrixAt(shards.count++, m4); shards.material.opacity = Math.min(shards.material.opacity, e.o);
      return;
    }
    const p = pools[type];
    if (!p || p.used >= p.items.length) return;
    const o = take(type);
    o.visible = true;
    o.position.set(...e.p);
    if (o.isSprite) {
      o.material.opacity = Math.max(0, Math.min(1, e.o));
      o.material.color.set(e.c ?? '#ffffff');
      o.material.rotation = e.rot ?? 0;
      if (type === 'zap') { o.scale.set(e.s * .45, e.s, 1); }
      else if (e.type === 'bolt') {
        o.scale.setScalar(e.s * 1.6);
        if (p.used < p.items.length) { const core = take('glow'); core.visible = true; core.position.set(...e.p); core.material.color.set('#ffffff'); core.material.opacity = 1; core.scale.setScalar(e.s * .7); core.material.rotation = 0; }
      } else o.scale.setScalar(e.s);
    } else if (type === 'ring') { o.scale.set(e.s, e.s, 1); o.material.color.set(e.c ?? '#ffffff'); o.material.opacity = e.o; }
    else if (type === 'bubble') { o.scale.setScalar(e.s); o.children[0].material.opacity = .2 * e.o; o.children[1].material.opacity = (e.crack ? .9 : .55) * e.o; }
    else if (type === 'token') { o.scale.set(e.s * .7, e.s, e.s * .7); o.rotation.y = e.rot; o.material.opacity = e.o; }
    else if (type === 'card') { o.scale.setScalar(e.s / .62); o.rotation.set(-.3, e.spin ?? 0, e.rot ?? 0); o.material.opacity = e.o; }
    else if (type === 'wall') { o.rotation.y = Math.atan2(e.face.x, e.face.z); o.material.opacity = e.o; o.position.y = e.p[1]; }
  }

  const axis = new THREE.Vector3(), qYaw = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const uploaded = new Set();
  function draw(F) {
    const pose = RRF.cameraPose(F);
    camera.position.set(...pose.pos); camera.lookAt(...pose.look); camera.fov = pose.fov; camera.updateProjectionMatrix();
    const shown = new Set(F.table.seats.map(s => s.heroId));
    for (const [id, f] of Object.entries(figures)) { const on = shown.has(id); f.root.visible = on; f.blob.visible = on; }
    for (const seat of F.table.seats) {
      const fig = F.figs[seat.id], f = figures[seat.heroId];
      const yawCam = Math.atan2(pose.pos[0] - fig.x, pose.pos[2] - fig.z);
      const turn = Math.max(-1.1, Math.min(1.1, wrap(Math.atan2(fig.dir.x, fig.dir.z) - yawCam) * fig.turn * .6));
      qYaw.setFromAxisAngle(up, yawCam + turn);
      const a = Math.abs(fig.lean), s = Math.sign(fig.lean) || 1, d = fig.leanDir;
      const dl = Math.hypot(d.x, d.z) || 1, dx = d.x / dl, dz = d.z / dl;
      axis.set(dz, 0, -dx);
      f.root.quaternion.setFromAxisAngle(axis, fig.lean).multiply(qYaw);
      // Rock on the rim of the base, as a standee does.
      f.root.position.set(fig.x + s * dx * .47 * (1 - Math.cos(a)), fig.y + .47 * Math.sin(a), fig.z + s * dz * .47 * (1 - Math.cos(a)));
      f.body.scale.set(1 + (1 - fig.squash) * .6, fig.squash, 1);
      const useCast = fig.cast && f.castTex;
      f.faceMat.map = useCast ? f.castTex : f.faceTex;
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
    renderer.render(scene, camera);
    scene.traverseVisible(o => { for (const m of [].concat(o.material || [])) if (m.map) uploaded.add(m.map); });
  }
  const textureMegabytes = () => {
    let bytes = 0;
    for (const t of uploaded) { const [w, h] = sizes.get(t) ?? [t.image?.width ?? 0, t.image?.height ?? 0]; bytes += w * h * 4 * (t.generateMipmaps ? 4 / 3 : 1); }
    return Math.round(bytes / 1048576 * 10) / 10;
  };
  const lost = event => { event.preventDefault(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    draw,
    info:() => ({calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, textures:renderer.info.memory.textures,
      geometries:renderer.info.memory.geometries, textureMB:textureMegabytes(), texturesSeen:uploaded.size}),
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) m.dispose?.(); });
      for (const t of disposables) t.dispose?.();
      renderer.dispose();
    },
  };
}
