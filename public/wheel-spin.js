// Turns the wheel on every screen, and lets a thumb turn it on the spinner's phone (owner, 22 December 2026).
// The server says when the spin started, when it stops and which slice wins (state.motion); each screen turns its own
// wheel from wherever it stands and stops at the same moment on the same slice. The arithmetic is in wheel-turns.js.
import { wheelCategories } from './game-config.js';
import { prefersReducedMotion } from './motion.js';
import { playWheelLanding, playWheelTicks } from './sound-cues.js';
import { playSfx } from './sfx.js';
import { landsAt, spoken } from './wheel-turn-view.js';
import { angleAt, flickSpeed, isFlick, spinCurve, spinPath, tickTimes, turnBetween } from './wheel-turns.js';

let room;
let angle = 0; // where this screen's wheel stands, in degrees clockwise
let shown; // the spin on screen: {key, disk, animation, path, starts, duration, timer, quiet}
let coasting; // the animation frame of a wheel let go by a thumb, until the server's spin takes over
let drag;

const pointAt = (disk, degrees) => { angle = degrees; if (disk) disk.style.transform = `rotate(${degrees.toFixed(2)}deg)`; };
const diskOn = root => root.querySelector('.wheel-frame .wheel-disk');

function stopCoasting() {
  cancelAnimationFrame(coasting);
  coasting = undefined;
}

function endSpin() {
  if (!shown) return;
  clearTimeout(shown.timer);
  shown.quiet?.();
  shown.animation?.cancel();
  shown = undefined;
}

/** After each render: carry the wheel on from where it was. `audio` returns the TV's sound, only while Sound is on. */
export function driveWheel(root, s, { now = Date.now, audio = () => undefined } = {}) {
  const disk = s?.mode === 'wheel' && ['ready', 'rolling'].includes(s.phase) ? diskOn(root) : undefined;
  if (!disk) { endSpin(); stopCoasting(); drag = undefined; return; }
  if (room !== s.code) { room = s.code; angle = 0; }
  const frame = disk.parentElement;
  frame.toggleAttribute('data-flick', s.phase === 'ready' && s.wheelTurn?.mine === 'now');
  if (s.phase === 'ready') {
    endSpin();
    if (!coasting && !drag) pointAt(disk, angle);
    return;
  }
  drag = undefined;
  const key = `${s.code}/${s.game}/${s.index}`;
  if (shown?.key === key && shown.disk === disk) return;
  endSpin();
  stopCoasting();
  const topics = wheelCategories(s.includeChristmas);
  const slice = 360 / topics.length;
  const { motion } = s;
  const lands = landsAt(motion);
  const path = spinPath({ from: angle, slice, selected: topics.findIndex(([id]) => id === motion.category),
    lean: motion.lean, turns: motion.turns ?? 4, direction: motion.direction });
  const left = lands - now();
  // Joining part-way through (a refresh, a late screen) picks the spin up where it is; otherwise it starts from here.
  const missed = now() - (motion.starts ?? now());
  const whole = missed > 1000 ? left + missed : left;
  shown = { key, disk };
  const land = () => {
    if (shown?.key !== key || shown.done) return;
    shown.done = true;
    shown.animation?.cancel();
    shown.animation = undefined;
    pointAt(shown.disk, path.end % 360);
    shown.disk.parentElement?.setAttribute('aria-label', 'The wheel landed on ' + spoken(s));
    const panel = root.querySelector('.wheel-turn');
    if (!panel) return;
    panel.dataset.landed = '';
    const say = panel.querySelector('[data-wheel-say]');
    if (say) say.textContent = spoken(s);
  };
  if (left <= 0) return land();
  shown.timer = setTimeout(() => {
    land();
    const sound = audio();
    if (sound) { playWheelLanding(sound); playSfx(sound, 'reveal', { volume: 0.5, at: 0.05 }); }
  }, left);
  if (prefersReducedMotion() || !disk.animate) return pointAt(disk, angle);
  const from = whole - left;
  shown.animation = disk.animate([{ transform: `rotate(${path.start}deg)` }, { transform: `rotate(${path.end}deg)` }],
    { duration: whole, easing: spinCurve, fill: 'both' });
  shown.animation.currentTime = from;
  const sound = audio();
  if (!sound) return;
  if (!from) playSfx(sound, 'whoosh', { volume: 0.6 });
  shown.quiet = playWheelTicks(sound, tickTimes({ ...path, slice, duration: whole }).filter(at => at > from).map(at => at - from));
}

/** Sound was turned off (or on) part-way: the ticks already lined up go quiet with everything else. */
export const quietWheel = () => { shown?.quiet?.(); };

/** The wheel leaves the thumb, or the Spin button is pressed: it turns at once and the server's spin takes over. */
export function letGo(root, speed) {
  const disk = diskOn(root);
  if (!disk || shown) return;
  try { navigator.vibrate?.(35); } catch {}
  if (prefersReducedMotion()) return;
  stopCoasting();
  let velocity = speed * 0.36; // degrees a millisecond
  let last = performance.now();
  const turn = at => {
    const time = Math.min(40, Math.max(0, at - last));
    last = at;
    velocity *= Math.exp(-time / 900);
    pointAt(diskOn(root), angle + velocity * time);
    coasting = Math.abs(velocity) > 0.01 && diskOn(root) ? requestAnimationFrame(turn) : undefined;
  };
  coasting = requestAnimationFrame(turn);
}

/** A thumb on the wheel turns it. Letting go fast enough presses the Spin button with that speed. */
let bound;
/** Listen for a thumb on the wheel. Asked for on every drawing of the screen, and done once. */
export function bindWheelFlick(root) {
  if (bound === root) return;
  bound = root;
  const hint = text => { const line = root.querySelector('[data-wheel-hint]'); if (line) line.textContent = text; };
  root.addEventListener('pointerdown', event => {
    const frame = event.target.closest?.('.wheel-frame[data-flick]');
    if (!frame || !event.isPrimary || event.button !== 0) return;
    stopCoasting();
    const box = frame.getBoundingClientRect();
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    drag = { id: event.pointerId, middle, hub: box.width * 0.09, at: angleAt(event.clientX, event.clientY, middle), total: 0, samples: [[event.timeStamp, 0]] };
  });
  // On the document, not the wheel: a thumb often finishes its flick outside the circle, and a room update may
  // redraw the screen part-way through it.
  document.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const { middle } = drag;
    const next = angleAt(event.clientX, event.clientY, middle);
    // Across the hub the angle swings wildly for a tiny movement: follow the thumb, but do not turn.
    if (Math.hypot(event.clientX - middle.x, event.clientY - middle.y) > drag.hub) {
      const step = turnBetween(drag.at, next);
      drag.total += step;
      pointAt(diskOn(root), angle + step);
    }
    drag.at = next;
    drag.samples.push([event.timeStamp, drag.total]);
    if (drag.samples.length > 60) drag.samples.splice(0, 30);
  });
  document.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const { samples } = drag;
    drag = undefined;
    const speed = flickSpeed(samples, event.timeStamp);
    const button = root.querySelector('.wheel-turn[data-mine="now"] [data-action="roll"]:enabled');
    if (!button) return;
    if (!isFlick(speed)) return hint('Flick it faster, then let go.');
    button.dataset.speed = String(speed);
    button.click();
  });
  document.addEventListener('pointercancel', event => { if (drag?.id === event.pointerId) drag = undefined; });
}
