// Shared by the live TV renderer and the projection regression tests.
const vertical = Math.hypot(.64, .77);
export const RACE_CAMERA_UP = .64 / vertical;
export const RACE_CAMERA_BACK = .77 / vertical;
const FRAMING = .90;
const NEAR = .6;

// Fit a sphere against the perspective frustum planes. A closer kart
// requires more space even when it is the same distance from centre in X.
export function raceCameraDistance(points, x, z, tanH, tanV) {
  const safeH = tanH * FRAMING;
  const safeV = tanV * FRAMING;
  const horizontalPadding = Math.hypot(1, 1 / safeH);
  const verticalPadding = Math.hypot(1, 1 / safeV);
  let distance = Math.max(10, 4.5 / tanH);
  for (const point of points) {
    const dz = point.z - z;
    const toward = point.y * RACE_CAMERA_UP + dz * RACE_CAMERA_BACK;
    const up = point.y * RACE_CAMERA_BACK - dz * RACE_CAMERA_UP;
    const radius = point.radius ?? 0;
    distance = Math.max(distance, toward + Math.max(
      Math.abs(point.x - x) / safeH + radius * horizontalPadding,
      Math.abs(up) / safeV + radius * verticalPadding,
      NEAR + radius,
    ));
  }
  return distance;
}

// Which points of the lap lie under a bridge, seen from the broadcast angle. The road is sampled evenly
// round the lap; a point is never hidden by the stretch of road it belongs to.
export function raceHiddenSamples(road, halfWidth) {
  const decks = road.map((deck, index) => ({ deck, index })).filter(({ deck }) => deck.y > .5);
  return road.map((point, index) => decks.some(({ deck, index: other }) => {
    const apart = Math.abs(index - other);
    if (Math.min(apart, road.length - apart) < road.length * .08) return false;
    // Follow the sight line up from a kart to the height of the deck.
    const rise = (deck.y - point.y - .35) / RACE_CAMERA_UP;
    return rise > 0 && Math.hypot(point.x - deck.x, point.z + rise * RACE_CAMERA_BACK - deck.z) < halfWidth;
  }));
}

export function raceCameraShot(points, overview, prior, now, tanH, tanV, reducedMotion) {
  const staticOverview = reducedMotion || !points.length;
  let x = overview.x;
  let z = overview.z;
  if (!staticOverview) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    x = (minX + maxX) / 2;
    z = (minZ + maxZ) / 2;
  }
  const elapsed = prior ? Math.min(250, Math.max(0, now - prior.now)) : 0;
  if (prior && !staticOverview) {
    const pan = -Math.expm1(-elapsed / 330);
    x = prior.x + (x - prior.x) * pan;
    z = prior.z + (z - prior.z) * pan;
  }
  const fit = staticOverview
    ? Math.max(raceCameraDistance(overview.points, x, z, tanH, tanV), raceCameraDistance(points, x, z, tanH, tanV))
    : raceCameraDistance(points, x, z, tanH, tanV);
  // Expand immediately if a kart would clip, then ease back in by elapsed time.
  const distance = prior && !staticOverview && fit < prior.distance
    ? fit + (prior.distance - fit) * Math.exp(-elapsed / 650)
    : fit;
  return { x, z, distance, now };
}
