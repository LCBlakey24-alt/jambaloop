// Relic Riot fights on the TV (16 December 2026, owner direction record: "Relic Riot fights").
// Loaded on demand by the Relic Riot TV only (public/relic-riot-view.js imports it when a TV is drawing a game with
// fights switched on), so the home screen, the lobby and every phone never fetch it; three.js loads later still, and
// only when this TV can draw 3D.
//
// What it does: keeps one arena element alive across the screen's re-renders (the view draws an empty slot each time;
// this moves the same arena into it), lays the seats out as standing card figures with their plate above, and when
// the public table shows a play or storm this TV has not seen, acts it out. Presentation only:
//  - the server has already settled the result; nothing here is waited on by a rule, timer, turn or control;
//  - each event animates at most once per TV; the first table a TV sees (a load, reload, reconnect, new game) is
//    drawn as it stands; presence and count updates carry no new event and change nothing;
//  - a new play while one is running jumps the running one to its end and starts the new one;
//  - when no fight is running, figures and plates are drawn from the server's numbers and nothing else;
//  - reduced motion: the flat picture, three still pictures per play and no movement;
//  - no WebGL, a lost graphics context, a low graphics tier or frames that are far too slow: the flat picture.
import {changeBadges, createFightTracker, openingLine, seatStats} from './relic-fight-events.js';
import {STANDEE, cameraPose, fitCamera, frameAt, layoutSeats, makeProjector, scheduleSteps, scheduleStills, settledAt} from './relic-fight-motion.js';
import {createFlat, prepareArt} from './relic-fight-draw.js';

const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const sideName = side => side === 'heroes' ? 'Heroes' : 'Monsters';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const now = () => performance.now() / 1000;
// Too slow to be worth moving: the median gap between a fight's first 32 frames is longer than this.
const SLOW_FRAME = .15;
// From this many seats the plates stand in two staggered rows, so each can be twice as wide and keep its words.
const TIERS_FROM = 7;
// Set once per page: a TV that lost its graphics context or proved too slow stays flat until it reloads.
let stickyFlat = null;

let current = null;

/** Can this TV draw the 3D arena? Returns null if it can, or the reason it cannot. */
export function graphicsLimit() {
  if (stickyFlat) return stickyFlat;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return 'no-webgl';
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (!(max >= 2048)) return 'low-tier';
    return null;
  } catch { return 'no-webgl'; }
}

function createController() {
  const root = document.createElement('div');
  root.className = 'rf-arena';
  // A group, not one picture: each plate carries its own label with the numbers. The canvas is decoration.
  root.setAttribute('role', 'group');
  root.innerHTML = `<canvas class="rf-canvas" aria-hidden="true"></canvas><div class="rf-tint" aria-hidden="true"></div>
    <div class="rf-plates"></div><div class="rf-badges" aria-hidden="true"></div>
    <div class="rf-stills" hidden><span>1 · Before</span><span>2 · The hit</span><span>3 · After</span></div>`;
  const ui = {plates:root.querySelector('.rf-plates'), badges:root.querySelector('.rf-badges'), tint:root.querySelector('.rf-tint'), stills:root.querySelector('.rf-stills')};
  const tracker = createFightTracker();
  const state = {root, ui, tracker, scene:null, renderer:null, art:null, view:null, size:{w:0, h:0}, key:'', reduced:false, mode:'loading', reason:'',
    raf:0, story:null, storyFull:'', building:null, frames:[], plates:{}, played:0, lastFrame:null, disposed:false, plateTop:0};
  root.dataset.fightRender = 'loading';
  root.dataset.fightsPlayed = '0';

  const resizer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null;
  resizer?.observe(root);

  function seatsOf(table) {
    return table.players.map(player => ({id:player.id, name:player.name, heroId:player.heroId ?? player.hero?.id ?? 'unknown', hero:player.hero, side:player.side}));
  }

  function buildPlates(scene) {
    ui.plates.innerHTML = '';
    state.plates = {};
    const teams = scene.battle === 'teams';
    for (const seat of scene.seats) {
      const el = document.createElement('div');
      el.className = `rf-plate${teams && seat.side ? ' rr-side-' + seat.side : ''}`;
      el.dataset.seatId = seat.id;
      el.style.setProperty('--rr-colour', scene.colours[seat.heroId] ?? '#eecb85');
      el.innerHTML = `<b class="rf-name" title="${esc(seat.name)}">${esc(seat.name)}</b><span class="rf-hero">${esc(seat.hero?.name ?? '')}</span>
        <span class="rf-stats"><span class="rr-health">♥ <b></b></span><span class="rr-shield">◇ <b></b></span><span class="rf-cards">▤ <b></b></span><span class="rr-guard" hidden>GUARD</span></span>
        <span class="rf-track" aria-hidden="true"><i></i></span><span class="rf-tag"></span>`;
      ui.plates.append(el);
      state.plates[seat.id] = {el, health:el.querySelector('.rr-health b'), shield:el.querySelector('.rr-shield b'), cards:el.querySelector('.rf-cards b'),
        guard:el.querySelector('.rr-guard'), track:el.querySelector('.rf-track i'), tag:el.querySelector('.rf-tag'), last:''};
    }
    root.dataset.seatCount = String(scene.seats.length);
    root.classList.toggle('rf-tiers', scene.seats.length >= TIERS_FROM);
  }

  /** The camera, plate widths and canvas size for the arena's current size. */
  function resize() {
    if (!state.scene || state.disposed) return;
    const w = Math.round(root.clientWidth), h = Math.round(root.clientHeight);
    if (!w || !h) return;
    const changed = w !== state.size.w || h !== state.size.h;
    state.size = {w, h};
    const n = state.scene.seats.length, tiers = n >= TIERS_FROM ? 2 : 1;
    // Plate width first (from the spacing at a provisional camera), then the camera again with the plates' height.
    let view = fitCamera(state.scene, w, h, {top:h * .35});
    const spacingPx = spacingOf(view, w, h);
    const width = Math.max(96, Math.min(h * .42, tiers === 2 ? 2 * spacingPx - 18 : spacingPx - 10));
    root.style.setProperty('--rf-plate-w', `${Math.round(width)}px`);
    const plate = Object.values(state.plates)[0]?.el;
    const plateH = plate?.offsetHeight || h * .2;
    state.plateTop = plateH * tiers + (tiers - 1) * 6 + 12;
    view = fitCamera(state.scene, w, h, {top:Math.min(h * .62, state.plateTop + h * .02)});
    state.view = view;
    if (changed && state.renderer) state.renderer.resize(w, h);
    paint(now());
  }
  function spacingOf(view, w, h) {
    const seats = state.scene.seats;
    if (seats.length < 2) return w * .4;
    const project = makeProjector(cameraPose(view, null), w, h);
    let least = Infinity;
    for (let i = 1; i < seats.length; i++) {
      const a = state.scene.pos[seats[i - 1].id], b = state.scene.pos[seats[i].id];
      const pa = project(a.x, STANDEE.h, a.z), pb = project(b.x, STANDEE.h, b.z);
      if (pa && pb) least = Math.min(least, Math.abs(pb.x - pa.x));
    }
    return Number.isFinite(least) ? least : w / seats.length;
  }

  function useRenderer(renderer, mode, reason) {
    try { state.renderer?.dispose(); } catch { /* already gone */ }
    // A canvas that held a WebGL context cannot be reused for 2D: always start the new picture on a fresh one.
    const old = root.querySelector('.rf-canvas');
    const fresh = document.createElement('canvas');
    fresh.className = 'rf-canvas'; fresh.setAttribute('aria-hidden', 'true');
    old.replaceWith(fresh);
    state.renderer = renderer(fresh);
    state.mode = mode; state.reason = reason ?? '';
    root.dataset.fightRender = mode;
    root.dataset.fightReason = state.reason;
    state.renderer.resize(state.size.w || root.clientWidth || 1280, state.size.h || root.clientHeight || 540);
    state.frames = [];
  }
  function goFlat(reason) {
    if (!state.art) return;
    useRenderer(canvas => {
      const flat = createFlat(canvas, state.art);
      return {...flat, resize:(w, h) => flat.resize(Math.round(w * Math.min(1.25, devicePixelRatio || 1)), Math.round(h * Math.min(1.25, devicePixelRatio || 1)))};
    }, 'flat', reason);
    paint(now());
  }

  async function build(table, reduced) {
    const seats = seatsOf(table);
    const layout = layoutSeats(seats);
    const colours = Object.fromEntries(table.players.map(player => [player.heroId ?? player.hero?.id, /^#[0-9a-f]{6}$/i.test(player.hero?.colour ?? '') ? player.hero.colour : '#eecb85']));
    const scene = {...layout, seats, colours, battle:table.battle, gameId:table.gameId, steps:[], current:seatStats(table.players), active:null};
    state.scene = scene;
    buildPlates(scene);
    root.setAttribute('aria-label', `The arena: ${seats.map(seat => seat.name).join(', ')}`);
    const styles = getComputedStyle(root);
    const fonts = {display:`${styles.getPropertyValue('--id-display').trim() || "'Show RelicRiot'"}, 'Arial Rounded MT Bold', sans-serif`, body:`${styles.getPropertyValue('--body').trim() || "'House Sans'"}, sans-serif`};
    if (document.fonts?.load) await Promise.race([Promise.all([`800 40px ${fonts.display}`, `700 20px ${fonts.body}`].map(font => document.fonts.load(font).catch(() => null))), new Promise(resolve => setTimeout(resolve, 1500))]);
    const art = await prepareArt(seats, fonts);
    if (state.scene !== scene || state.disposed) return;
    state.art = art;
    resize();
    const limit = reduced ? 'reduced-motion' : graphicsLimit();
    if (limit) { goFlat(limit); return; }
    try {
      const module = await import('./relic-fight-arena3d.js');
      if (state.scene !== scene || state.disposed) return;
      const ratio = Math.min(1.5, devicePixelRatio || 1);
      useRenderer(canvas => module.createArena(canvas, scene, art, {pixelRatio:ratio, onLost:() => { stickyFlat = 'context-lost'; goFlat('context-lost'); }}), '3d', '');
      resize();
    } catch (error) {
      console.warn('Relic Riot fights: 3D unavailable, drawing the flat arena.', error);
      goFlat('3d-failed');
    }
  }

  /** Draws time T: figures, plates, badges and the story line. */
  function paint(T) {
    const scene = state.scene;
    if (!scene || !state.view) return;
    const F = frameAt(scene, T);
    state.lastFrame = F;
    const {w, h} = state.size;
    if (state.renderer) {
      try { state.renderer.draw(F, scene, state.view); } catch (error) { console.warn('Relic Riot fights: drawing failed.', error); if (state.mode === '3d') { stickyFlat = 'draw-failed'; goFlat('draw-failed'); } return; }
    }
    const project = makeProjector(cameraPose(state.view, F), w, h);
    const byId = new Map(F.stats.map(seat => [seat.id, seat]));
    const anchors = {};
    scene.seats.forEach((seat, index) => {
      const plate = state.plates[seat.id];
      const home = scene.pos[seat.id];
      const p = project(home.x, STANDEE.h + .22, home.z);
      if (!plate || !p) return;
      const lift = scene.seats.length >= TIERS_FROM && index % 2 ? plate.el.offsetHeight + 6 : 0;
      const half = plate.el.offsetWidth / 2 + 4;
      const x = Math.max(half, Math.min(w - half, p.x)), y = Math.max(plate.el.offsetHeight * (lift ? 2 : 1) + 4, p.y) - lift;
      plate.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      anchors[seat.id] = {x:x + plate.el.offsetWidth / 2 - 8, y:y - plate.el.offsetHeight - 4};
      const st = byId.get(seat.id);
      const active = seat.id === F.active;
      const tag = st.eliminated ? 'Knocked out' : active ? 'Playing now' : scene.battle === 'teams' ? sideName(seat.side) : seat.hero?.title ?? '';
      const key = [st.health, st.shield, st.handCount, st.guard, st.eliminated, active, tag].join('|');
      if (key === plate.last) return;
      plate.last = key;
      plate.health.textContent = st.health;
      plate.shield.textContent = st.shield;
      plate.cards.textContent = st.handCount;
      plate.guard.hidden = !st.guard;
      plate.track.style.width = `${Math.max(0, Math.min(100, st.health / (st.maxHealth || 12) * 100))}%`;
      plate.tag.textContent = tag;
      plate.el.classList.toggle('is-active', active);
      plate.el.classList.toggle('is-out', st.eliminated);
      if (active) plate.el.setAttribute('aria-current', 'true'); else plate.el.removeAttribute('aria-current');
      Object.assign(plate.el.dataset, {health:st.health, shield:st.shield, cards:st.handCount, guard:st.guard ? '1' : '0', out:st.eliminated ? '1' : '0'});
      plate.el.setAttribute('aria-label', `${seat.name}, ${seat.hero?.name ?? ''}: ${st.health} health, ${st.shield} shield, ${plural(st.handCount, 'card')}${st.guard ? ', guard up' : ''}${st.eliminated ? ', knocked out' : active ? ', playing now' : ''}`);
    });
    const stack = {};
    const still = Boolean(F.current?.stills);
    // Between fights the latest play's badges stay on its plates, as on the seat-card TV (and after a reload).
    const shownBadges = F.current || F.badges.length ? F.badges : (scene.restBadges ?? []).map(badge => ({...badge, age:1}));
    ui.badges.innerHTML = shownBadges.map(badge => {
      const p = anchors[badge.id];
      if (!p) return '';
      const n = stack[badge.id] = (stack[badge.id] ?? -1) + 1;
      const pop = still ? 1 : Math.min(1, badge.age / .18), fade = still ? 1 : Math.max(0, Math.min(1, (1.9 - badge.age) / .4));
      return `<b class="rf-badge rr-delta rr-delta-${badge.kind}" style="transform:translate(${p.x.toFixed(1)}px,${(p.y - n * 1.45 * parseFloat(getComputedStyle(ui.badges).fontSize || 16) + (1 - pop) * 8).toFixed(1)}px) translate(-60%,-30%);opacity:${(fade * pop).toFixed(2)}">${esc(badge.text)}</b>`;
    }).join('');
    const {darken, flash} = F.world;
    ui.tint.style.background = flash > .02 ? `rgba(255,248,232,${(flash * .55).toFixed(3)})` : `rgba(10,8,22,${darken.toFixed(3)})`;
    ui.stills.hidden = !F.still;
    if (F.still) ui.stills.querySelectorAll('span').forEach((el, i) => el.classList.toggle('is-on', i === F.still.index));
    root.dataset.fightRunning = F.current ? F.current.fight.id : '';
    // The story line gives the result only once the picture has: before the hit, just "Sam plays Lantern Lunge."
    if (state.story?.isConnected) {
      const text = F.current ? (F.stats === F.current.before ? openingLine(F.current.fight) : F.current.fight.message || state.storyFull) : state.storyFull;
      if (state.story.textContent !== text) state.story.textContent = text;
    }
  }

  function loop() {
    state.raf = 0;
    if (state.disposed || !state.scene) return;
    const T = now();
    if (state.mode === '3d' && state.lastFrame?.current && !state.reduced) {
      state.frames.push(T);
      if (state.frames.length === 32) {
        const gaps = state.frames.slice(1).map((t, i) => t - state.frames[i]).sort((a, b) => a - b);
        if (gaps[Math.floor(gaps.length / 2)] > SLOW_FRAME) { stickyFlat = 'slow'; goFlat('slow'); }
      }
    }
    paint(T);
    const busy = T < settledAt(state.scene.steps);
    if (!busy) { state.scene.steps = []; paint(T); return; }
    // Reduced motion only changes the picture at each still.
    if (state.reduced) {
      const next = state.scene.steps.flatMap(step => step.stills.map(still => still.start)).concat(settledAt(state.scene.steps)).find(t => t > T + .001) ?? T + .25;
      state.raf = setTimeout(loop, Math.max(16, (next - T) * 1000 + 5));
      state.rafIsTimer = true;
      return;
    }
    state.raf = requestAnimationFrame(loop);
    state.rafIsTimer = false;
  }
  function kick() {
    if (state.raf) { if (state.rafIsTimer) clearTimeout(state.raf); else cancelAnimationFrame(state.raf); state.raf = 0; }
    loop();
  }

  return {
    root,
    update(stage, table, {reducedMotion}) {
      const slot = stage.querySelector('[data-rr-fight-slot]');
      if (root.parentNode !== slot) slot.append(root);
      state.story = stage.querySelector('.rr-fight-story');
      state.storyFull = state.story?.textContent ?? '';
      const key = [table.gameId, table.battle, ...table.players.map(player => player.id + ':' + (player.heroId ?? ''))].join('|');
      const rebuild = key !== state.key || reducedMotion !== state.reduced;
      state.reduced = reducedMotion;
      root.classList.toggle('rf-reduced', reducedMotion);
      const seen = state.tracker.observe(table);
      if (rebuild) {
        state.key = key;
        state.renderer?.dispose?.(); state.renderer = null; state.art = null; state.view = null;
        state.building = build(table, reducedMotion);
      }
      const scene = state.scene;
      scene.current = seatStats(table.players);
      scene.active = table.phase === 'playing' ? table.currentPlayerId : null;
      scene.restBadges = changeBadges(table.latestEvent);
      if (seen.steps.length && !document.hidden && !rebuild) {
        // Anything still running jumps to its end: the new fights start now.
        const T = now();
        scene.steps = reducedMotion ? scheduleStills(seen.steps, T) : scheduleSteps(seen.steps, T);
        state.played += seen.steps.length;
        root.dataset.fightsPlayed = String(state.played);
        root.dataset.lastFight = seen.steps.at(-1).fight.id;
      } else if (seen.settle || rebuild) scene.steps = [];
      state.frames = [];
      if (state.view) kick();
      return seen;
    },
    info() {
      return {mode:state.mode, reason:state.reason, played:state.played, running:Boolean(state.lastFrame?.current), seats:state.scene?.seats.length ?? 0,
        renderer:state.renderer?.info?.() ?? null};
    },
    ready:() => state.building ?? Promise.resolve(),
    dispose() {
      state.disposed = true;
      if (state.raf) { if (state.rafIsTimer) clearTimeout(state.raf); else cancelAnimationFrame(state.raf); }
      resizer?.disconnect();
      try { state.renderer?.dispose(); } catch { /* already gone */ }
      root.remove();
    },
  };
}

/**
 * Called after every render of a Relic Riot screen (public/card-table-view.js). Draws the arena into the slot the
 * TV view left for it, or tears it down when there is no slot (a phone, the pick phase, the result, another game,
 * or fights switched off).
 */
export function presentRelicFights(stage, table, {reducedMotion = false} = {}) {
  const slot = stage?.querySelector?.('[data-rr-fight-slot]');
  if (!slot || !table?.players?.length) { disposeRelicFights(); return null; }
  current ??= createController();
  const seen = current.update(stage, table, {reducedMotion});
  if (typeof window !== 'undefined') window.__relicFights = {info:() => current?.info(), ready:() => current?.ready()};
  return seen;
}

export function disposeRelicFights() {
  current?.dispose();
  current = null;
}
