// Only scale the TV canvas. The leaderboard, controller, simulation and camera keep
// their original coordinates. Start at native quality and ignore isolated stalls.
//
// Fire TV (22 December 2026): a TV-class screen draws at most one buffer pixel per layout pixel
// (a Fire TV reports 1.5 for its 1280-wide layout on a 1080p panel) and has one more step down.
// When even the smallest buffer stays slow, `detail` drops to 'low' once and for good: the
// renderer then stops purely decorative per-frame work. Neither step ever see-saws: after
// climbing back to a level that proves too slow again, the view stays below that level.
export function raceRenderScale(deviceScale = 1, { tv = false } = {}) {
  const ceiling = Math.min(tv ? 1 : 1.5, deviceScale || 1);
  const levels = [...new Set([ceiling, Math.min(1,ceiling), Math.min(.75,ceiling), ...(tv ? [Math.min(.6,ceiling)] : [])])];
  let level = 0;
  let top = 0; // the highest level this view may still climb back to
  let climbed = false;
  let detail = 'full';
  let slow = 0, stalled = 0, fast = 0;
  function reset() { slow = stalled = fast = 0; }
  return {
    get scale() { return levels[level]; },
    get detail() { return detail; },
    reset,
    sample(ms) {
      if (!(ms > 0) || !Number.isFinite(ms)) return reset();
      slow = ms > 55 ? slow + 1 : 0;
      stalled = ms > 180 ? stalled + 1 : 0;
      // A 30 Hz display presents about every 33.3 ms even at idle. Leave a
      // little room for jitter, well below the 55 ms reduction threshold.
      fast = ms < 38 ? fast + 1 : 0;
      // Only recover after several seconds of headroom, never on one fast frame.
      if (stalled >= 3 || slow >= 10) {
        if (level === levels.length - 1) {
          // Already the smallest buffer: drop the decorative work instead, once.
          if (detail === 'full' && (slow >= 30 || stalled >= 9)) { detail = 'low'; reset(); }
          return;
        }
        // Too slow again at a level it climbed back to: never try that level again.
        if (climbed) top = level + 1;
        climbed = false;
        level++;
      } else if (fast >= 240 && level > top) {
        level--;
        climbed = true;
      } else return;
      reset();
      return levels[level];
    },
  };
}
