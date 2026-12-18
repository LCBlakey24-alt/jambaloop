// Relic Riot fights look test: start-up. Draws every standee face once, then chooses the 3D arena (three.js from the
// repository's own node_modules) or the flat 2D fallback, and drives one clock for both. Query options:
//   scene=fight&move=<name> | scene=gallery | scene=table&players=3..8 | scene=roster
//   motion=full|reduce   render=3d|2d   quality=low   t=<seconds> (freeze)   clean (hide the controls)
(function () {
  'use strict';
  const RRF = window.RRF;
  const params = new URLSearchParams(location.search);
  const motionPref = params.get('motion');
  const reduced = motionPref === 'reduce' || (motionPref !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const quality = params.get('quality') === 'low' ? 'low' : 'normal';
  const wanted = params.get('render') === '2d' ? '2d' : '3d';
  const stage = document.getElementById('stage');
  const glCanvas = document.getElementById('gl'), flatCanvas = document.getElementById('flat');
  const badge = document.getElementById('badge'), tint = document.getElementById('tint');
  if (params.has('clean')) document.documentElement.classList.add('is-clean');

  const S = RRF.buildScene(params);
  const R = reduced ? RRF.buildStills(S) : null;
  const loopLength = (reduced ? R.duration : S.duration) + 1.2;

  // Option links keep the other options.
  for (const link of document.querySelectorAll('[data-set]')) {
    const [name, value] = link.dataset.set.split('=');
    const next = new URLSearchParams(location.search);
    next.set(name, value); next.delete('t');
    if (name === 'scene') { next.delete('move'); if (value !== 'table') next.delete('players'); }
    link.href = '?' + next.toString();
    const current = name === 'scene' ? S.kind : name === 'motion' ? (reduced ? 'reduce' : 'full') : name === 'render' ? wanted : params.get(name);
    if (current === value) link.setAttribute('aria-current', 'true');
  }
  const moveSelect = document.getElementById('move');
  moveSelect.innerHTML = RRF.SCENARIOS.map(name => `<option value="${name}"${S.move === name ? ' selected' : ''}>${RRF.SCENARIO_LABEL[name] || name}</option>`).join('');
  moveSelect.addEventListener('change', () => { const next = new URLSearchParams(location.search); next.set('move', moveSelect.value); next.set('scene', 'fight'); next.delete('t'); location.search = next.toString(); });
  const playerSelect = document.getElementById('players');
  playerSelect.innerHTML = [3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${S.players === n ? ' selected' : ''}>${n} players</option>`).join('');
  playerSelect.addEventListener('change', () => { const next = new URLSearchParams(location.search); next.set('players', playerSelect.value); next.set('scene', 'table'); next.delete('move'); next.delete('t'); location.search = next.toString(); });

  function fit() {
    const scale = Math.min(innerWidth / 1280, innerHeight / 720);
    stage.style.transform = `scale(${scale})`;
    stage.style.left = `${(innerWidth - 1280 * scale) / 2}px`;
    stage.style.top = `${(innerHeight - 720 * scale) / 2}px`;
  }
  addEventListener('resize', fit); fit();

  const timeout = ms => new Promise(resolve => setTimeout(resolve, ms));
  const fontsReady = document.fonts
    ? Promise.race([Promise.all([`800 40px ${RRF.DISPLAY}`, `700 20px ${RRF.BODY}`, `800 20px ${RRF.BODY}`].map(f => document.fonts.load(f).catch(() => null))), timeout(2000)])
    : Promise.resolve();

  async function prepare() {
    await fontsReady;
    const heroes = [...new Set(S.tables.flatMap(t => t.seats.map(s => s.heroId)))];
    const faces = {}, castFaces = {};
    await Promise.all(heroes.map(async id => {
      const hero = RRF.CHAR[id];
      faces[id] = RRF.drawFace(await RRF.loadImage(RRF.artUrl(id)), hero);
      if (RRF.CAST.has(id)) castFaces[id] = RRF.drawFace(await RRF.loadImage(RRF.artUrl(id, true)), hero);
    }));
    const deckBack = await RRF.loadImage(RRF.DECK_BACK);
    return {faces, castFaces, sprites:RRF.makeSprites(), deckBack};
  }

  let renderer = null, mode = 'loading', t0 = performance.now(), frozen = params.has('t') ? Math.max(0, Number(params.get('t')) || 0) : null;
  const label = () => { badge.textContent = [mode === '3d' ? '3D · WebGL' : 'Flat 2D fallback', reduced ? 'reduced motion: still pictures' : null, quality === 'low' ? 'low quality' : null].filter(Boolean).join(' · '); };
  function useFlat(art, why) {
    if (renderer?.dispose) try { renderer.dispose(); } catch { /* already gone */ }
    glCanvas.hidden = true; flatCanvas.hidden = false;
    renderer = RRF.createFlat(flatCanvas, S, art);
    mode = '2d'; label();
    if (why) badge.title = why;
  }
  const hasWebGL = () => { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };

  let lastFrame = null;
  function paint(T) {
    let still = null, F;
    if (reduced) { still = RRF.stillAt(R, T); F = RRF.frame(S, still.at, {reduced:true}); }
    else F = RRF.frame(S, T);
    lastFrame = F;
    renderer.draw(F);
    const project = RRF.makeProjector(RRF.cameraPose(F), 1280, 720);
    RRF.updateOverlay(S, F, project, {reduced, still});
    const {darken, flash} = F.world;
    tint.style.background = flash > .02 ? `rgba(255,248,232,${(flash * .55).toFixed(3)})` : `rgba(10,8,22,${darken.toFixed(3)})`;
  }
  let lastPaint = 0;
  const clock = now => frozen != null ? frozen : ((now - t0) / 1000) % loopLength;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!renderer) return;
    if (quality === 'low' && now - lastPaint < 1000 / 30 - 1) return;
    lastPaint = now;
    paint(clock(now));
  }

  const ready = (async () => {
    const art = await prepare();
    RRF.buildOverlay(document.getElementById('overlay'), S);
    if (wanted === '3d' && location.protocol !== 'file:' && hasWebGL()) {
      try {
        const module = await import('./arena3d.js');
        renderer = await module.createArena(glCanvas, S, {...art, quality, onLost:() => useFlat(art, 'WebGL context lost')});
        glCanvas.hidden = false; flatCanvas.hidden = true;
        mode = '3d'; label();
      } catch (error) {
        console.warn('3D arena unavailable, using the flat fallback:', error);
        useFlat(art, String(error?.message || error));
      }
    } else useFlat(art, location.protocol === 'file:' ? 'Opened from disk: the 3D arena needs a local server (see README).' : wanted === '2d' ? '' : 'No WebGL in this browser');
    t0 = performance.now();
    requestAnimationFrame(frame);
    return mode;
  })();

  document.getElementById('replay').addEventListener('click', () => { frozen = null; t0 = performance.now(); });
  // Hooks for the capture script: freeze on an exact moment and draw it.
  window.__rr = {
    ready, S, R,
    get mode() { return mode; },
    seek(T) { frozen = T; if (renderer) paint(T); },
    play() { frozen = null; t0 = performance.now(); },
    info() { return renderer?.info ? renderer.info() : null; },
    frame() { return lastFrame && {effects:lastFrame.effects.length, badges:lastFrame.badges.length}; },
  };
})();
