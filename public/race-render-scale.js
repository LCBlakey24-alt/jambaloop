// Only scale the TV canvas. The leaderboard, controller, simulation and camera keep
// their original coordinates. Start at native quality and ignore isolated stalls.
export function raceRenderScale(deviceScale = 1) {
  const ceiling = Math.min(1.5, deviceScale || 1);
  const levels = [...new Set([ceiling, Math.min(1,ceiling), Math.min(.75,ceiling)])];
  let level = 0;
  let slow = 0, stalled = 0, fast = 0;
  function reset() { slow = stalled = fast = 0; }
  return {
    get scale() { return levels[level]; },
    reset,
    sample(ms) {
      if (!(ms > 0) || !Number.isFinite(ms)) return reset();
      slow = ms > 55 ? slow + 1 : 0;
      stalled = ms > 180 ? stalled + 1 : 0;
      // A 30 Hz display presents about every 33.3 ms even at idle. Leave a
      // little room for jitter, well below the 55 ms reduction threshold.
      fast = ms < 38 ? fast + 1 : 0;
      // At most two reductions, one for a standard-density screen. Only
      // recover after several seconds of headroom, never on one fast frame.
      if (stalled >= 3 || slow >= 10) {
        if (level === levels.length - 1) return;
        level++;
      } else if (fast >= 240 && level > 0) {
        level--;
      } else return;
      reset();
      return levels[level];
    },
  };
}
