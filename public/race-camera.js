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
