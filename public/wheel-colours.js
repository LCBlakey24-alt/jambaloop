// The colours round Spin the Wheel (owner, 22 December 2026: never the same colour next to itself).
// The wheel used to repeat four inks in order, so 17 topics put the first ink beside itself where the circle
// closes, and two of the four were hard to tell apart. Colours are now dealt round the whole circle at once.
export const wheelInks = ['#f7c454', '#a3224f', '#2bb6a8', '#4f2d86', '#f2794b', '#1f5fae', '#f2a0c4', '#2f7a3d'];

const channel = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const rgb = hex => [1, 3, 5].map(at => channel(parseInt(hex.slice(at, at + 2), 16) / 255));

function lab(hex) {
  const [r, g, b] = rgb(hex);
  const f = value => value > 216 / 24389 ? Math.cbrt(value) : (24389 / 27 * value + 16) / 116;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How different two colours look (CIE 1976 distance): about 2 is the smallest difference an eye can see. */
export function colourDistance(one, two) {
  const [a, b] = [lab(one), lab(two)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Two neighbouring slices are always at least this far apart. */
export const neighbourDistance = 45;

/**
 * One ink for each of `count` slices, in order round the wheel. No slice matches or nearly matches either
 * neighbour, the last and the first included, and the same ink never comes back within three slices.
 */
export function wheelColours(count) {
  const order = [];
  const fits = (at, ink) => {
    for (let step = 1; step < Math.min(3, count); step++) {
      const others = [order[at - step], at + step >= count ? order[at + step - count] : undefined].filter(Boolean);
      if (others.includes(ink)) return false;
      if (step === 1 && others.some(other => colourDistance(other, ink) < neighbourDistance)) return false;
    }
    return true;
  };
  const place = at => {
    if (at === count) return true;
    for (let turn = 0; turn < wheelInks.length; turn++) {
      const ink = wheelInks[(at + turn) % wheelInks.length];
      if (!fits(at, ink)) continue;
      order[at] = ink;
      if (place(at + 1)) return true;
      order.length = at;
    }
    return false;
  };
  place(0);
  return order;
}

const luminance = hex => { const [r, g, b] = rgb(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(one, two) {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
/** The lettering for a slice: whichever of cream and dark plum reads better on it. */
export const wheelLettering = ['#fff8e6', '#2a1030'];
export const letteringOn = ink => wheelLettering.reduce((best, next) => contrast(next, ink) > contrast(best, ink) ? next : best);
