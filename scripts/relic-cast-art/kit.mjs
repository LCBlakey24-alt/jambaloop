// The Moonmoss print kit: the drawing language shared by the eight Relic Riot characters added on
// 2 December 2026. It follows the four painted heroes from PR #209: dark teal, plum and navy night grounds,
// warm lantern gold as the one strong light, heavy plum-black ink outlines, shadow sides cut with hatching,
// a moon or lantern glow behind the figure, and a screen-print grain over everything.
// Every shape here is original Jambaloop work drawn in code; nothing is traced or taken from a pack.

export const INK = '#1b1522';
let serial = 0;
export const uid = prefix => `${prefix}${++serial}`;
export const resetIds = () => { serial = 0; };

const attrs = extra => Object.entries(extra).filter(([, value]) => value !== undefined && value !== false)
  .map(([key, value]) => `${key}="${value}"`).join(' ');

/** Shared defs: shading gradients, hatch patterns, masks, grain and glow filters. */
export function defs() {
  return `<defs>
  <linearGradient id="shadeTL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".34"/><stop offset=".38" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#1a0f2a" stop-opacity=".38"/><stop offset="1" stop-color="#120a1e" stop-opacity=".7"/></linearGradient>
  <linearGradient id="shadeTR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".34"/><stop offset=".38" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#1a0f2a" stop-opacity=".38"/><stop offset="1" stop-color="#120a1e" stop-opacity=".7"/></linearGradient>
  <linearGradient id="shadeDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".3"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#120a1e" stop-opacity=".62"/></linearGradient>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="7" stroke="${INK}" stroke-width="1.7" stroke-opacity=".78"/></pattern>
  <pattern id="hatchFine" width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(-48)"><line x1="0" y1="0" x2="0" y2="4.5" stroke="${INK}" stroke-width="1" stroke-opacity=".5"/></pattern>
  <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3" cy="3" r="1.25" fill="${INK}" fill-opacity=".45"/></pattern>
  <pattern id="dotsLight" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3.5" cy="3.5" r="1.1" fill="#fff3cf" fill-opacity=".3"/></pattern>
  <linearGradient id="fadeBR" x1="0" y1="0" x2="1" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <linearGradient id="fadeBL" x1="1" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <linearGradient id="fadeB" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="maskBR" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeBR)"/></mask>
  <mask id="maskBL" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeBL)"/></mask>
  <mask id="maskB" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeB)"/></mask>
  <linearGradient id="fadeTL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#000"/></linearGradient>
  <linearGradient id="fadeTR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#000"/></linearGradient>
  <linearGradient id="fadeT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#000"/></linearGradient>
  <mask id="rimTL" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeTL)"/></mask>
  <mask id="rimTR" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeTR)"/></mask>
  <mask id="rimT" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fadeT)"/></mask>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="noise"/><feColorMatrix in="noise" type="matrix" values="0 0 0 0 .1  0 0 0 0 .07  0 0 0 0 .12  0 0 0 -1.6 1.05"/></filter>
  <filter id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 .05  0 0 0 0 .03  0 0 0 0 .08  0 0 0 -2.2 1.1"/></filter>
  <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="softGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="blur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
  <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".95"/><stop offset=".35" stop-color="#f7b955" stop-opacity=".55"/><stop offset="1" stop-color="#f29a3a" stop-opacity="0"/></radialGradient>
  <radialGradient id="moonGlow"><stop offset="0" stop-color="#fff1c2" stop-opacity=".75"/><stop offset=".45" stop-color="#f5d98e" stop-opacity=".22"/><stop offset="1" stop-color="#f5d98e" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette" cx=".5" cy=".46" r=".72"><stop offset=".55" stop-color="#0b0812" stop-opacity="0"/><stop offset="1" stop-color="#0b0812" stop-opacity=".72"/></radialGradient>
</defs>`;
}

/**
 * One inked, shaded shape. light: 'tl' | 'tr' | 'down' picks the shadow side; hatch adds line hatching in the
 * shadow; sw is the ink weight. Every part of a figure is drawn with this so the light stays consistent.
 */
export function shape(d, fill, {light = 'tl', hatch = true, sw = 5, dots = false, stroke = INK, opacity, shade = true, rim = '#ffe2a0'} = {}) {
  const grad = {tl:'shadeTL', tr:'shadeTR', down:'shadeDown'}[light];
  const mask = {tl:'maskBR', tr:'maskBL', down:'maskB'}[light];
  const rimMask = {tl:'rimTL', tr:'rimTR', down:'rimT'}[light];
  const clip = uid('part');
  // The rim: lantern light catching the lit edge, drawn inside the shape.
  const lit = shade && rim && sw >= 3 && fill !== 'none' ? `<clipPath id="${clip}"><path d="${d}"/></clipPath><path d="${d}" fill="none" stroke="${rim}" stroke-width="${sw * 2.6}" stroke-opacity=".5" clip-path="url(#${clip})" mask="url(#${rimMask})"/>` : '';
  return `<g${opacity !== undefined ? ` opacity="${opacity}"` : ''}><path d="${d}" fill="${fill}"/>${shade ? `<path d="${d}" fill="url(#${grad})"/>` : ''}${lit}`
    + (hatch ? `<path d="${d}" fill="url(#${dots ? 'dots' : 'hatch'})" mask="url(#${mask})"/>` : '')
    + (sw ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : '') + '</g>';
}
export const ellipsePath = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
export const circlePath = (cx, cy, r) => ellipsePath(cx, cy, r, r);
export const line = (d, stroke = INK, width = 4, extra = {}) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${attrs(extra)}/>`;
export const dot = (x, y, r, fill, extra = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs(extra)}/>`;
export const flat = (d, fill, extra = {}) => `<path d="${d}" fill="${fill}" ${attrs(extra)}/>`;

/** A storybook eye: inked white, coloured iris, pupil and two catch-lights. look shifts the iris. */
export function eye(x, y, r, {iris = '#3b2a22', look = [0, 0], lid = 0, lash = false, white = '#fbf3e4', sw = 3.2} = {}) {
  const ix = x + look[0] * r * .35, iy = y + look[1] * r * .3;
  const clip = uid('eye');
  return `<clipPath id="${clip}"><path d="${ellipsePath(x, y, r * .82, r)}"/></clipPath>
  <path d="${ellipsePath(x, y, r * .82, r)}" fill="${white}"/>
  <g clip-path="url(#${clip})">${dot(ix, iy, r * .62, iris)}${dot(ix, iy, r * .33, INK)}${dot(ix - r * .22, iy - r * .26, r * .17, '#fff')}${dot(ix + r * .18, iy + r * .2, r * .08, '#fff')}
  ${lid ? flat(`M${x - r} ${y - r * 1.2}H${x + r}V${y - r + lid * r * 2}Q${x} ${y - r + lid * r * 2 + r * .2} ${x - r} ${y - r + lid * r * 2}Z`, lid > .5 ? '#000' : '#00000000') : ''}</g>
  <path d="${ellipsePath(x, y, r * .82, r)}" fill="none" stroke="${INK}" stroke-width="${sw}"/>
  ${lash ? line(`M${x - r * .8} ${y - r * .55}q${r * .8} ${-r * .75} ${r * 1.6} 0`, INK, sw * 1.3) + line(`M${x + r * .7} ${y - r * .7}l${r * .4} ${-r * .3}M${x + r * .82} ${y - r * .4}l${r * .45} ${-r * .12}`, INK, sw * .8) : ''}`;
}
/** Heavy-lidded eye: just the lower half shows, for a grumpy or sleepy look. */
export function sleepyEye(x, y, r, {iris = '#3a2a1a', lidColour = '#7b8546', look = [0, 0]} = {}) {
  const clip = uid('sleepy');
  return `<clipPath id="${clip}"><path d="${ellipsePath(x, y, r * .9, r * .7)}"/></clipPath>
  <path d="${ellipsePath(x, y, r * .9, r * .7)}" fill="#f6ecc8"/>
  <g clip-path="url(#${clip})">${dot(x + look[0] * r * .3, y + r * .2, r * .48, iris)}${dot(x + look[0] * r * .3, y + r * .2, r * .24, INK)}${dot(x + look[0] * r * .3 - r * .14, y + r * .05, r * .1, '#fff')}
  <path d="M${x - r} ${y - r}H${x + r}V${y - r * .05}Q${x} ${y + r * .12} ${x - r} ${y - r * .05}Z" fill="${lidColour}"/>${line(`M${x - r} ${y - r * .05}Q${x} ${y + r * .12} ${x + r} ${y - r * .05}`, INK, 3)}</g>
  <path d="${ellipsePath(x, y, r * .9, r * .7)}" fill="none" stroke="${INK}" stroke-width="3.2"/>`;
}
export const brow = (d, width = 5, colour = INK) => line(d, colour, width);
export const blush = (x, y, r = 11, colour = '#e9767a') => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="${colour}" opacity=".38"/><path d="M${x - r * .5} ${y - 1}l3 -3M${x - 1} ${y}l3 -3M${x + r * .45} ${y - 1}l3 -3" stroke="${colour}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
export function freckles(cx, cy, spread = 16, colour = '#8a4f35') {
  const spots = [[-1, 0], [-.4, -.4], [.2, .1], [.7, -.3], [-.8, .5], [.5, .55], [0, .6]];
  return spots.map(([x, y]) => dot(cx + x * spread, cy + y * spread * .6, 1.6, colour, {opacity:.85})).join('');
}
/** Little four-point twinkle, the deck's relic mark in miniature. */
export const twinkle = (x, y, r, fill = '#ffe9a8', sw = 0) => `<path d="M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z" fill="${fill}"${sw ? ` stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`;

// A tiny deterministic random source so the backdrops are identical on every build.
export function rng(seed) {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

/** A fern frond: a curving rib with paired leaflets, inked. */
export function fern(x, y, length, angle, colour = '#3f6b4b', {flip = 1, sw = 2.4} = {}) {
  const parts = [];
  const rad = angle * Math.PI / 180;
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, bend = Math.sin(t * Math.PI * .6) * length * .18 * flip;
    points.push([x + Math.cos(rad) * length * t - Math.sin(rad) * bend, y + Math.sin(rad) * length * t + Math.cos(rad) * bend]);
  }
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i], size = length * .16 * (1 - i / points.length) + 3;
    for (const side of [-1, 1]) {
      const a = rad + side * 1.05;
      const ex = px + Math.cos(a) * size, ey = py + Math.sin(a) * size;
      parts.push(`<path d="M${px.toFixed(1)} ${py.toFixed(1)}Q${(px + ex) / 2 + Math.cos(a + 1.2) * size * .3} ${(py + ey) / 2 + Math.sin(a + 1.2) * size * .3} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(px + ex) / 2 - Math.cos(a + 1.2) * size * .15} ${(py + ey) / 2 - Math.sin(a + 1.2) * size * .15} ${px.toFixed(1)} ${py.toFixed(1)}Z" fill="${colour}" stroke="${INK}" stroke-width="${sw * .7}" stroke-linejoin="round"/>`);
    }
  }
  parts.push(line('M' + points.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L'), INK, sw));
  return parts.join('');
}
/** A round leaf with a centre vein. */
export const leaf = (x, y, size, angle, colour = '#5f9a5c') => `<g transform="translate(${x} ${y}) rotate(${angle})">${shape(`M0 0Q${size * .55} ${-size * .5} ${size} 0Q${size * .55} ${size * .5} 0 0Z`, colour, {sw:2.6, hatch:false})}${line(`M2 0H${size * .8}`, INK, 1.6)}</g>`;

/** A hanging lantern with its own warm glow. */
export function lantern(x, y, scale = 1, {glow = true} = {}) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${glow ? `<circle cx="0" cy="22" r="70" fill="url(#lampGlow)"/>` : ''}
  ${line('M0 -30V-4', INK, 3)}${shape('M-14 -4h28l4 8h-36Z', '#b8863f', {hatch:false, sw:3})}
  ${shape('M-15 4h30v34h-30Z', '#ffe08f', {hatch:false, sw:3, shade:false})}${dot(0, 21, 9, '#fff6cf')}
  ${line('M-5 4v34M5 4v34', '#9a6a2e', 2.4)}${shape('M-18 38h36l-5 8h-26Z', '#b8863f', {hatch:false, sw:3})}</g>`;
}
/** A soft bokeh light, as in the night markets behind Luma and Mox. */
export const bokeh = (x, y, r, colour = '#ffd27a', opacity = .55) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="${colour}" opacity="${opacity * .25}" filter="url(#softGlow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" opacity="${opacity}"/>`;
/** A string of festoon bulbs along a sagging curve. */
export function stringLights(x1, y1, x2, y2, sag, count, colour = '#ffd98a') {
  const parts = [line(`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}`, '#2a1f2c', 2)];
  for (let i = 1; i < count; i++) {
    const t = i / count, mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 2;
    const bx = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, by = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2;
    parts.push(bokeh(bx, by + 5, 3.6, colour, .9));
  }
  return parts.join('');
}
/** The moon with its halo and a few inked craters. */
export function moon(x, y, r, colour = '#f6dc98') {
  return `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#moonGlow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="url(#dots)" opacity=".35"/>${dot(x - r * .35, y - r * .2, r * .16, '#e2bf74')}${dot(x + r * .3, y + r * .25, r * .22, '#e2bf74')}${dot(x + r * .1, y - r * .45, r * .1, '#e2bf74')}`;
}
/** A soft cumulus band in the night sky. */
export const cloudBand = (x, y, w, colour = '#3a4a66', opacity = .9) => `<path d="M${x} ${y}q${w * .08} ${-w * .14} ${w * .2} ${-w * .06}q${w * .1} ${-w * .16} ${w * .26} ${-w * .06}q${w * .14} ${-w * .12} ${w * .26} ${-w * .02}q${w * .2} ${-w * .02} ${w * .28} ${w * .14}Z" fill="${colour}" opacity="${opacity}" stroke="${INK}" stroke-opacity=".5" stroke-width="2"/>`;
/** A motion swoosh: a tapering ribbon of light. */
export const swoosh = (d, colour = '#ffd56e', width = 10, opacity = .9) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width * 2.4}" stroke-linecap="round" opacity="${opacity * .25}" filter="url(#softGlow)"/><path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/><path d="${d}" fill="none" stroke="#fff8dd" stroke-width="${width * .35}" stroke-linecap="round" opacity="${opacity}"/>`;
export function sparkles(seed, count, box, colour = '#ffe9a8') {
  const random = rng(seed);
  return Array.from({length:count}, () => {
    const x = box[0] + random() * box[2], y = box[1] + random() * box[3], r = 2 + random() * 6;
    return random() > .55 ? twinkle(x, y, r * 1.4, colour) : dot(x, y, r * .45, colour, {opacity:.85});
  }).join('');
}
export function stars(seed, count, box, colour = '#f4e6b8') {
  const random = rng(seed);
  return Array.from({length:count}, () => dot((box[0] + random() * box[2]).toFixed(1), (box[1] + random() * box[3]).toFixed(1), (0.8 + random() * 1.6).toFixed(1), colour, {opacity:(0.4 + random() * .5).toFixed(2)})).join('');
}

/**
 * The casting-pose ground the four painted heroes share: a moonlit sky with drifting cloud, a big moon and
 * streaks of the character's own colour whipping past, so the moment reads as movement.
 */
export function actionSky(w, h, accent, seed) {
  const random = rng(seed);
  const id = uid('action');
  const streaks = Array.from({length:9}, () => {
    const y = random() * h, x = random() * w * .6, length = w * (.25 + random() * .4);
    return `<path d="M${x.toFixed(1)} ${(y + length * .35).toFixed(1)}L${(x + length).toFixed(1)} ${y.toFixed(1)}" stroke="${accent}" stroke-width="${(2 + random() * 5).toFixed(1)}" stroke-linecap="round" opacity="${(.12 + random() * .25).toFixed(2)}"/>`;
  }).join('');
  return `<linearGradient id="${id}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#232b4e"/><stop offset=".6" stop-color="#171a33"/><stop offset="1" stop-color="#0e0f1e"/></linearGradient>
  <rect width="${w}" height="${h}" fill="url(#${id})"/>${stars(seed + 1, Math.round(w * h / 4000), [0, 0, w, h])}${moon(w * .8, h * .2, h * .13)}
  ${cloudBand(w * .45, h * .42, w * .7, '#2f3a5e', .9)}${cloudBand(-w * .15, h * .72, w * .6, '#28304f', .95)}${cloudBand(w * .55, h * .95, w * .6, '#242b47', 1)}
  ${streaks}${sparkles(seed + 2, 10, [0, 0, w, h], accent)}`;
}

/** The finishing layers every print gets: grain, mottled ink and a vignette. */
export const finish = (w, h) => `<rect width="${w}" height="${h}" filter="url(#mottle)" opacity=".22" style="mix-blend-mode:multiply"/>
<rect width="${w}" height="${h}" filter="url(#grain)" opacity=".42" style="mix-blend-mode:multiply"/>
<rect width="${w}" height="${h}" fill="url(#vignette)"/>`;

export const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs()}${body}${finish(w, h)}</svg>\n`;
