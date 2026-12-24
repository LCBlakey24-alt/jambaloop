// The one way out for every sound effect the TV makes (music has its own). A limiter: several effects together sound
// fuller, never a roar. One per audio context, made the first time it is asked for.
const outs = new WeakMap();
const used = new WeakMap();
/** How many seconds since the TV last made a sound effect. */
export const sinceSound = context => context.currentTime - (used.get(context) ?? 0);

export function soundOut(context) {
  used.set(context, context.currentTime);
  if (!context.createDynamicsCompressor) return context.destination;
  let out = outs.get(context);
  if (!out) {
    out = context.createDynamicsCompressor();
    out.threshold.value = -8;
    out.knee.value = 6;
    out.ratio.value = 10;
    out.attack.value = 0.002;
    out.release.value = 0.18;
    out.connect(context.destination);
    outs.set(context, out);
  }
  return out;
}

/**
 * How many of each sound may play together: `allows(name, from, to)` says whether one more may, and remembers it.
 * A whole room locking in at once is a few clicks, not three hundred.
 */
export function createLimit({ gap = 0.09, same = 3, all = 14 } = {}) {
  let playing = [];
  return {
    allows(name, now, from, to) {
      playing = playing.filter(sound => sound.to > now);
      const over = playing.filter(sound => sound.to > from && sound.from < to);
      const alike = over.filter(sound => sound.name === name);
      if (over.length >= all || alike.length >= same || playing.some(sound => sound.name === name && Math.abs(sound.from - from) < gap)) return false;
      playing.push({ name, from, to });
      return true;
    },
  };
}
