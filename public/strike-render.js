// Only the WebGL buffer scales. Scores, instructions and the SVG fallback
// keep their native CSS resolution and the server owns every throw.
import {looksLikeTvBrowser} from './device.js';

export function compactAlley(nav = globalThis.navigator) {
  return looksLikeTvBrowser(nav?.userAgent) || (nav?.deviceMemory > 0 && nav.deviceMemory <= 4)
    || (nav?.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4);
}

export function alleyBuffer(width, height, dpr, compact) {
  const budget = compact ? 960 * 540 : 1920 * 1080;
  const scale = Math.min(dpr || 1, compact ? 1 : 1.5, Math.sqrt(budget / (width * height)));
  return {width:Math.max(1, Math.floor(width * scale)), height:Math.max(1, Math.floor(height * scale))};
}
