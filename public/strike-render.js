// Only the WebGL buffer scales. Scores, instructions and the SVG fallback
// keep their native CSS resolution and the server owns every throw.
import {looksLikeTvBrowser} from './device.js';
import {LANE, PIN_RADIUS} from './strike-sim.js';

// Keep the close-up inside the kickback walls. A camera beyond the right gutter hides the back-right pin.
export const CLASSIC_REPLAY_EYE = [LANE.halfWidth, 0.56, -LANE.headY + 1.6];

// [radius, height] in metres. Use the lathe's actual outline to keep the pin on the deck as it tips.
const belly = [PIN_RADIUS, 0.14], head = [0.031, 0.355];
export const PIN_PROFILE = [[0, 0], [0.026, 0], [0.04, 0.03], [0.058, 0.1], belly, [0.055, 0.18], [0.034, 0.25],
  [0.022, 0.285], [0.024, 0.31], [0.03, 0.34], head, [0.026, 0.372], [0.012, 0.38], [0, 0.381]];
const restAngle = Math.PI / 2 + Math.atan2(belly[0] - head[0], head[1] - belly[1]);

function deckLift(angle) {
  const sin = Math.sin(angle), cos = Math.cos(angle);
  let lift = 0;
  for (const [radius, height] of PIN_PROFILE) lift = Math.max(lift, radius * sin - height * cos);
  return lift;
}
const restLift = deckLift(restAngle);

/** YXZ rotation for a pin falling along (fx, fy) on the lane, which is (fx, 0, -fy) in Three.js. */
export function pinPose(tilt, fx, fy) {
  // Tip over, rebound once by a few degrees, then rest on the belly and head. No added replay time.
  const t = Math.max(0, Math.min(1, tilt));
  const bounce = Math.max(0, 4 * t - 3);
  const angle = restAngle * Math.min(1, t / 0.75) - 0.2 * bounce * (1 - bounce);
  return {pitch: -angle, yaw: Math.atan2(-fx, fy), lift: t === 1 ? restLift : deckLift(angle)};
}

export function compactAlley(nav = globalThis.navigator) {
  return looksLikeTvBrowser(nav?.userAgent) || (nav?.deviceMemory > 0 && nav.deviceMemory <= 4)
    || (nav?.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4);
}

export function alleyBuffer(width, height, dpr, compact) {
  const budget = compact ? 960 * 540 : 1920 * 1080;
  const scale = Math.min(dpr || 1, compact ? 1 : 1.5, Math.sqrt(budget / (width * height)));
  return {width:Math.max(1, Math.floor(width * scale)), height:Math.max(1, Math.floor(height * scale))};
}
