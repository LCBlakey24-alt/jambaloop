// Over the Edge: the TV's tray stage. One persistent canvas that survives every screen redraw (presence updates,
// counts, focus changes): the screen calls attach() with the new container after each render and update() with
// the latest public state. It never decides anything:
//  - between drops it draws the server's frozen tray exactly as stored;
//  - during a drop it re-runs the shared simulation from the stored tray-before and landing point, steps it by
//    elapsed time (so any frame rate reaches the same ticks), and always finishes on the server's recorded tray;
//  - with reduced motion it skips the push and shows the result with a short summary;
//  - without WebGL it draws the same tray flat, top-down.
import {CHUTES, createReplay} from './pusher.js';
import {drawFlatTray} from './flat.js';

const webglAvailable = () => {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch { return false; }
};

export function createEdgeStage({reducedMotion = false, forceFlat = false} = {}) {
  const flatCanvas = document.createElement('canvas');
  flatCanvas.className = 'edge-canvas edge-canvas-flat';
  flatCanvas.setAttribute('aria-hidden', 'true');
  const flat = flatCanvas.getContext('2d');
  let canvas = flatCanvas;
  let three = null;
  let container = null;
  let party = null;
  let replay = null, replayKey = '', base = 0;
  let risingKey = '', risingStart = 0;
  let frame = 0;
  let disposed = false;
  let mode = 'flat';
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule()) : null;

  // Flat by choice (reduced motion asks for no long push), or because this screen has no WebGL.
  if (!forceFlat && !reducedMotion && webglAvailable()) {
    import('./tray-3d.js').then(({createTray3D}) => {
      if (disposed) return;
      const glCanvas = document.createElement('canvas');
      glCanvas.className = 'edge-canvas edge-canvas-3d';
      glCanvas.setAttribute('aria-hidden', 'true');
      three = createTray3D(glCanvas, {reducedMotion});
      canvas = glCanvas;
      mode = '3d';
      if (container) { flatCanvas.replaceWith(glCanvas); container.dataset.edgeRenderer = mode; }
      schedule();
    }).catch(() => { mode = 'flat'; if (container) container.dataset.edgeRenderer = 'flat'; schedule(); });
  }

  function schedule() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }

  function tally(shown) {
    const game = container?.closest('.edge-game');
    const note = game?.querySelector('[data-edge-tally]');
    if (note && note.hidden === shown) note.hidden = !shown;
    // Pot mode: the pot's number changes when this drop's counters land, not before.
    for (const after of game?.querySelectorAll('[data-edge-after]') ?? []) if (after.hidden === shown) after.hidden = !shown;
    for (const before of game?.querySelectorAll('[data-edge-before]') ?? []) if (before.hidden !== shown) before.hidden = shown;
  }

  function draw(now = performance.now()) {
    frame = 0;
    if (disposed || !container || !party?.tray) return;
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width)), height = Math.max(1, Math.round(rect.height));
    let tray = party.tray;
    const extra = {time: now};
    let animating = false;
    const info = party.replay;
    if (info?.before) {
      const key = info.index + ':' + info.chute;
      if (replayKey !== key) { replayKey = key; replay = createReplay(info.before, info.landing); base = now - info.elapsed; }
      const t = now - base;
      const chute = CHUTES.find(entry => entry.id === info.chute);
      extra.chute = info.chute;
      if (reducedMotion) {
        tally(true);
      } else if (t < info.lead) {
        // The counter rides down its copper slide to the landing point.
        const k = Math.max(0, t / Math.max(1, info.lead));
        tray = info.before;
        extra.ghost = {id: info.before.nextId, x: chute.x + (info.landing.x - chute.x) * k, y: chute.y - 10 + (info.landing.y - chute.y + 10) * k,
          height: 1.6 * (1 - k), rotation: (1 - k) * 0.8, alpha: 0.4 + 0.6 * k};
        tally(false);
        animating = true;
      } else {
        const progress = info.run > 0 ? (t - info.lead) / info.run : 1;
        const tick = Math.min(info.ticks, Math.floor(progress * info.ticks));
        replay.advanceTo(tick);
        tray = tick >= info.ticks ? party.tray : replay.tray;
        // Counters that left in the last half second tumble away.
        extra.falling = replay.events.filter(event => tick - event.at < 30).map(event => ({...event, t: (tick - event.at) / 30}));
        extra.flash = replay.events.some(event => event.where === 'front' && tick - event.at < 12);
        tally(tick >= info.ticks);
        animating = tick < info.ticks + 30;
      }
    } else {
      replay = null; replayKey = '';
      tally(false);
      // Pot mode: a missed pot's counters drop back onto the tray along the front edge.
      const back = party.verdict?.returnedIds;
      if (back?.length) {
        const key = (party.turn ?? '') + ':' + back.join(',');
        if (risingKey !== key) { risingKey = key; risingStart = now; }
        const k = reducedMotion ? 1 : Math.min(1, (now - risingStart) / 900);
        extra.rising = {ids: new Set(back), k};
        if (k < 1) animating = true;
      }
    }
    if (three) {
      three.resize(width, height);
      three.draw(tray, extra);
    } else {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (flatCanvas.width !== Math.round(width * ratio) || flatCanvas.height !== Math.round(height * ratio)) {
        flatCanvas.width = Math.round(width * ratio); flatCanvas.height = Math.round(height * ratio);
      }
      flat.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawFlatTray(flat, width, height, tray, extra);
    }
    if (animating) schedule();
  }

  return {
    get mode() { return mode; },
    attach(next) {
      if (!next || disposed) return;
      if (container !== next) {
        observer?.disconnect();
        container = next;
        observer?.observe(next);
      }
      if (canvas.parentNode !== next) next.prepend(canvas);
      next.dataset.edgeRenderer = mode;
      schedule();
    },
    update(next) { party = next; schedule(); },
    detach() { observer?.disconnect(); canvas.remove(); container = null; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.remove();
      three?.dispose();
    },
  };
}
