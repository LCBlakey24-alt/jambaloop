// Optional phone input. Sensor readings stay here. The game receives only the
// same discrete action as a tap. No persisted permission or background polling.
const finite = Number.isFinite;
export function screenLean(sample, angle = 0) {
  const turn = ((angle % 360) + 360) % 360;
  const value = turn === 90 || turn === 270 ? sample.beta : sample.gamma;
  if (!finite(value)) return null;
  return turn === 270 || turn === 180 ? -value : value;
}

// Hysteresis prevents a hand hovering on a boundary sending repeated requests.
export function lane(delta, previous = 0) {
  if (delta >= 13) return 1;
  if (delta <= -13) return -1;
  return Math.abs(delta) < 7 || Math.sign(delta) !== previous ? 0 : previous;
}

// Require two opposed acceleration peaks. A single bump, lifting the phone
// or a static gravity reading cannot fire an action.
export function shakeDetector() {
  let peak, gravity;
  return (event, now) => {
    const xyz = sample => [sample?.x, sample?.y, sample?.z];
    let a = xyz(event.acceleration);
    if (!a.every(finite)) {
      const g = xyz(event.accelerationIncludingGravity);
      if (!g.every(finite)) return false;
      gravity ??= g;
      a = g.map((v,i) => v - gravity[i]);
      gravity = gravity.map((v,i) => v + a[i] * .12);
    }
    const size = Math.hypot(...a);
    if (size < 9) return false;
    if (!peak || now - peak.at > 480 || now < peak.at) {
      peak = { a, size, at: now };
      return false;
    }
    if (now - peak.at < 45 || a.reduce((sum,v,i) => sum + v * peak.a[i],0) > -.45 * size * peak.size) return false;
    peak = undefined;
    return true;
  };
}

export function motionInput(win = window) {
  let current;
  const doc = win.document;
  const angle = () => win.screen.orientation?.angle ?? win.orientation ?? 0;
  function stop(message = '') {
    if (!current) return;
    const {abort, timer, done} = current;
    current = undefined;
    abort.abort();
    win.clearTimeout(timer);
    done(message);
  }
  async function start(kind, { action, done, ready, valid = () => true, repeat = false }) {
    stop();
    const tilt = kind === 'tilt';
    const api = tilt ? win.DeviceOrientationEvent : win.DeviceMotionEvent;
    const fallback = 'Motion unavailable. Use the buttons.';
    if (!win.isSecureContext || !api) return done(fallback);
    const token = current = {abort:new AbortController(), done};
    const options = {signal:token.abort.signal, passive:true};
    const cancel = () => stop();
    doc.addEventListener('visibilitychange', cancel, options);
    win.addEventListener('pagehide', cancel, options);
    win.addEventListener('orientationchange', cancel, options);
    win.screen.orientation?.addEventListener('change', cancel, options);
    try {
      // Invoke synchronously within the opt-in click for Safari.
      if (typeof api.requestPermission === 'function' && await api.requestPermission() !== 'granted') {
        if (current === token) stop('Motion denied. Use the buttons.');
        return;
      }
      if (current !== token) return;
      if (!valid() || doc.hidden) return stop();
      let zero, direction = 0, receiving = false, lastShake = -Infinity;
      const detect = shakeDetector(), initialAngle = angle();
      const opened = win.performance.now();
      token.timer = win.setTimeout(() => stop(fallback), 3500);
      const listener = e => {
        if (token !== current) return;
        if (doc.hidden || !valid() || angle() !== initialAngle) return stop();
        const now = win.performance.now();
        const value = tilt ? screenLean(e, initialAngle) : [e.acceleration,e.accelerationIncludingGravity]
          .some(v => [v?.x,v?.y,v?.z].every(finite));
        if (tilt ? value === null : !value) return;
        if (!receiving) {
          receiving = true;
          win.clearTimeout(token.timer);
          if (!tilt && !repeat) token.timer = win.setTimeout(() => stop('Shake expired. Tap to try again.'), 10000);
          zero = value;
          ready();
        }
        if (tilt) {
          const next = lane(value - zero, direction);
          if (direction !== next) action(direction = next);
        } else if (now - opened >= 180 && now - lastShake >= 450 && detect(e,now)) {
          lastShake = now;
          if (!repeat) stop();
          action();
        }
      };
      win.addEventListener(tilt ? 'deviceorientation' : 'devicemotion', listener, options);
    } catch {
      if (current === token) stop(fallback);
    }
  }
  return {start,stop};
}
