// Turnbuckle Tussle · Main Event look test (version 2): start-up. Builds the scene, draws every card texture once,
// then chooses the 3D ring (three.js from the repository's own node_modules) or the flat canvas fallback, and drives
// one clock for both. Query options:
//   scene=bout|tag|gallery|card|compare|packs   move=<animation id> (one move on a loop)
//   who=<wrestler id> rarity=standard|foil|prism side=front|back (for scene=card)
//   motion=full|reduce   render=3d|2d   quality=low   art=plain   t=<seconds> (freeze)   clean (hide the controls)
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const motionPref = params.get('motion');
  const reduced = motionPref === 'reduce' || (motionPref !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const quality = params.get('quality') === 'low' ? 'low' : 'normal';
  const wanted = params.get('render') === '2d' ? '2d' : '3d';
  const stage = document.getElementById('stage');
  const glCanvas = document.getElementById('gl');
  const flatCanvas = document.getElementById('flat');
  const badge = document.getElementById('badge');
  if (params.has('clean')) document.documentElement.classList.add('is-clean');

  const S = TT.buildScene(params);
  const scene = params.get('move') ? 'move' : params.get('scene') || (params.get('cards') === '4' ? 'tag' : 'bout');

  // Option links keep the other options (a scene link drops the move loop, and the reverse).
  for (const link of document.querySelectorAll('[data-set]')) {
    const [name, value] = link.dataset.set.split('=');
    const next = new URLSearchParams(location.search);
    next.set(name, value); next.delete('t');
    if (name === 'scene') { next.delete('move'); next.delete('cards'); }
    if (name === 'move') next.delete('scene');
    link.href = '?' + next.toString();
    const current = name === 'scene' ? scene : name === 'motion' ? (reduced ? 'reduce' : 'full') : name === 'render' ? wanted : params.get(name);
    if (current === value) link.setAttribute('aria-current', 'true');
  }

  function fit() {
    const scale = Math.min(innerWidth / 1280, innerHeight / 720);
    stage.style.transform = `scale(${scale})`;
    stage.style.left = `${(innerWidth - 1280 * scale) / 2}px`;
    stage.style.top = `${(innerHeight - 720 * scale) / 2}px`;
  }
  addEventListener('resize', fit); fit();

  const timeout = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));
  const fontsReady = document.fonts
    ? Promise.race([Promise.all(['400 40px "Lilita One"', '400 30px Bungee', '700 20px Outfit', '800 20px Outfit'].map(f => document.fonts.load(f).catch(() => null))), timeout(1800)])
    : Promise.resolve();

  let renderer = null, mode = 'loading', t0 = performance.now(), frozen = null;
  if (params.has('t')) frozen = Math.max(0, Number(params.get('t')) || 0);

  // Provisional illustrations for seven Showstoppers (licence unverified: this look test only). Every other wrestler
  // shows "Art to come"; ?art=plain shows every card that way.
  const plainArt = params.get('art') === 'plain';
  const artUrl = id => TT.WRESTLERS[id] && TT.WRESTLERS[id].art && !plainArt ? `art/${id}.webp` : null;
  const loadImage = url => new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url;
  });
  const canvas = () => document.createElement('canvas');
  function crop(source, y0, y1) {
    const c = canvas(); c.width = source.width; c.height = y1 - y0;
    c.getContext('2d').drawImage(source, 0, y0, source.width, y1 - y0, 0, 0, source.width, y1 - y0);
    return c;
  }
  async function makeTexture(key, artById) {
    const [kind, a, b] = key.split(':');
    if (kind === 'face') {
      const img = await loadImage(artUrl(a));
      if (img) artById[a] = artUrl(a);
      return TT.drawCardFace(canvas(), a, {art:img, rarity:b, level:1, look:b === 'standard' ? 'Classic look' : TT.RARITY[b].label});
    }
    if (kind === 'back') return TT.drawCardBack(canvas());
    if (kind === 'mask') {
      if (a === 'back') return TT.drawBackMask(canvas());
      if (a === 'solid') { const c = canvas(); c.width = c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 8, 8); return c; }
      return TT.drawFoilMask(canvas(), a);
    }
    if (kind === 'packBody' || kind === 'packTop') {
      const pack = TT.drawPack(canvas(), Number(a));
      return kind === 'packTop' ? crop(pack, 0, 140) : crop(pack, 140, pack.height);
    }
    throw new Error(`unknown texture ${key}`);
  }
  async function prepare() {
    await fontsReady;
    const keys = new Set();
    for (const c of S.cards) for (const k of [c.tex, c.back, c.mask, c.backMask]) if (k) keys.add(k);
    const textures = {}, artById = {};
    for (const k of keys) textures[k] = await makeTexture(k, artById);
    TT.buildOverlay(document.getElementById('overlay'), S, artById);
    return {textures};
  }

  function label() {
    const parts = [mode === '3d' ? '3D · WebGL' : 'Flat 2D fallback', reduced ? 'reduced motion' : null, quality === 'low' ? 'low quality' : null];
    badge.textContent = parts.filter(Boolean).join(' · ');
  }
  function useFlat(art, why) {
    if (renderer && renderer.dispose) try { renderer.dispose(); } catch { /* already gone */ }
    glCanvas.hidden = true; flatCanvas.hidden = false;
    renderer = TTFlat.create(flatCanvas, S, {...art, reduced});
    mode = '2d';
    label();
    if (why) badge.title = why;
  }

  let lastPaint = 0;
  const loopLength = S.duration + 1.5;
  const clock = now => frozen != null ? frozen : ((now - t0) / 1000) % loopLength;
  function paint(T) {
    TT.updateOverlay(S, T, reduced);
    renderer.draw(T);
    if (window.TTAudio) TTAudio.update(S, T);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!renderer) return;
    if (quality === 'low' && now - lastPaint < 1000 / 30 - 1) return;
    lastPaint = now;
    paint(clock(now));
  }

  const ready = (async () => {
    const art = await prepare();
    if (wanted === '3d' && location.protocol !== 'file:') {
      try {
        const module = await import('./ring3d.js');
        renderer = await module.createRing(glCanvas, S, {...art, reduced, quality, onLost:() => useFlat(art, 'WebGL context lost')});
        glCanvas.hidden = false; flatCanvas.hidden = true;
        mode = '3d';
        label();
      } catch (error) {
        console.warn('3D ring unavailable, using the flat fallback:', error);
        useFlat(art, String(error && error.message || error));
      }
    } else {
      useFlat(art, location.protocol === 'file:' ? 'Opened from disk: the 3D ring needs the local server (see README).' : '');
      if (location.protocol === 'file:' && wanted === '3d') badge.textContent += ' · 3D needs a local server';
    }
    t0 = performance.now();
    requestAnimationFrame(frame);
    return mode;
  })();

  document.getElementById('replay').addEventListener('click', () => { frozen = null; t0 = performance.now(); });
  const sound = document.getElementById('sound');
  if (sound) sound.addEventListener('click', () => {
    const on = window.TTAudio && TTAudio.setEnabled(!TTAudio.enabled);
    sound.setAttribute('aria-pressed', on ? 'true' : 'false');
    sound.textContent = on ? 'Sound on' : 'Sound off';
  });
  // Hooks for the capture script: freeze on an exact moment and draw it.
  window.__tt = {
    ready, S,
    get mode() { return mode; },
    seek(T) { frozen = T; if (renderer) paint(T); },
    play() { frozen = null; t0 = performance.now(); },
    info() { return renderer && renderer.info ? renderer.info() : null; },
  };
})();
