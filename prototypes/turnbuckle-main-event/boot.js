// Turnbuckle Tussle · Main Event look test: start-up. Chooses the 3D ring (three.js, loaded with a dynamic import
// from the repository's own node_modules copy) or the flat canvas fallback, then drives one clock for both.
// Query options: cards=2|4, motion=full|reduce (default follows the device setting), render=3d|2d,
// quality=low (pixel ratio 1, no antialiasing, 30 fps), art=plain (name cards only), t=<seconds> (freeze on that moment), clean (hide controls).
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const cards = params.get('cards') === '4' ? 4 : 2;
  const motionPref = params.get('motion');
  const reduced = motionPref === 'reduce' || (motionPref !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const quality = params.get('quality') === 'low' ? 'low' : 'normal';
  const wanted = params.get('render') === '2d' ? '2d' : '3d';
  const stage = document.getElementById('stage');
  const glCanvas = document.getElementById('gl');
  const flatCanvas = document.getElementById('flat');
  const badge = document.getElementById('badge');
  if (params.has('clean')) document.documentElement.classList.add('is-clean');

  // Option links keep the other options.
  for (const link of document.querySelectorAll('[data-set]')) {
    const [name, value] = link.dataset.set.split('=');
    const next = new URLSearchParams(location.search);
    next.set(name, value); next.delete('t');
    link.href = '?' + next.toString();
    const current = name === 'cards' ? String(cards) : name === 'motion' ? (reduced ? 'reduce' : 'full') : wanted;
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
    ? Promise.race([Promise.all(['400 40px "Lilita One"', '400 30px Bungee', '700 20px Outfit'].map(f => document.fonts.load(f).catch(() => null))), timeout(1800)])
    : Promise.resolve();

  const S = TT.buildScript(cards);
  let renderer = null, mode = 'loading', t0 = performance.now(), frozen = null;
  if (params.has('t')) frozen = Math.max(0, Number(params.get('t')) || 0);

  // Provisional illustrations for seven wrestlers (licence unverified: this look test only); ?art=plain shows the
  // plain name card every other wrestler gets until their art exists.
  const plainArt = params.get('art') === 'plain';
  async function prepareArt() {
    await fontsReady;
    const artById = {};
    const faces = {};
    for (const c of S.cards) {
      if (faces[c.id]) continue;
      const img = plainArt ? null : await TT.loadArt(c.id);
      faces[c.id] = TT.drawCardFace(document.createElement('canvas'), c.id, img);
      if (img) artById[c.id] = TT.artUrl(c.id);
    }
    const back = TT.drawCardBack(document.createElement('canvas'));
    TT.buildOverlay(document.getElementById('overlay'), S, artById);
    return {faces, back};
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

  let rafId = 0, lastPaint = 0;
  function clock(now) {
    return frozen != null ? frozen : ((now - t0) / 1000) % (S.duration + 1.5);
  }
  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (!renderer) return;
    if (quality === 'low' && now - lastPaint < 1000 / 30 - 1) return;
    lastPaint = now;
    const T = clock(now);
    TT.updateOverlay(S, T, reduced);
    renderer.draw(T);
  }

  const ready = (async () => {
    const art = await prepareArt();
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
    rafId = requestAnimationFrame(frame);
    return mode;
  })();

  document.getElementById('replay').addEventListener('click', () => { frozen = null; t0 = performance.now(); });
  // Hooks for the capture script: freeze on an exact moment and draw it.
  window.__tt = {
    ready, S,
    get mode() { return mode; },
    seek(T) { frozen = T; if (renderer) { TT.updateOverlay(S, T, reduced); renderer.draw(T); } },
    play() { frozen = null; t0 = performance.now(); },
    info() { return renderer && renderer.info ? renderer.info() : null; },
  };
  void rafId;
})();
