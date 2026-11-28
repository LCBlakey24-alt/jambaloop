export const boostGates = [0.20, 0.50, 0.78];
export const gateRadius = 0.045;
const accelerationTime = 1400;
const entrants = [
  ['Lagoon', '#54ecd2'], ['Apricot', '#ffad66'], ['Iris', '#b9a0ff'], ['Cherry', '#ff829a'],
];

export function createHeat(random = Math.random) {
  return entrants.map(([name, color], id) => {
    // Each quarter has its own pace. All four entrants use the same distribution.
    const splits = [0];
    for (let sector = 0; sector < 4; sector++) splits.push(splits[sector] + 4200 + random() * 1400);
    return {id, name, color, splits, boost: null};
  });
}

function timeAt(racer, fraction) {
  const sector = Math.min(3, Math.floor(fraction * 4));
  const [start, end] = racer.splits.slice(sector, sector + 2);
  return start + (end - start) * (fraction * 4 - sector);
}

export function progressAt(racer, elapsed) {
  const {boost, splits} = racer;
  const time = Math.max(elapsed, 0) + (boost ? boost.gain * Math.max(0, Math.min(1, (elapsed - boost.at) / accelerationTime)) : 0);
  const next = splits.findIndex(split => split > time);
  if (next === -1) return 1;
  return (next - 1 + (time - splits[next - 1]) / (splits[next] - splits[next - 1])) / 4;
}

export function inGate(progress) {
  return boostGates.some(gate => Math.abs(progress - gate) <= gateRadius);
}

export function useBoost(racer, elapsed) {
  if (racer.boost || !Number.isFinite(elapsed) || elapsed < 0) return false;
  const progress = progressAt(racer, elapsed);
  if (progress >= 1) return false;
  const distance = Math.min(...boostGates.map(gate => Math.abs(progress - gate)));
  const accuracy = Math.max(0, 1 - distance / gateRadius);
  racer.boost = {at: elapsed, gain: 650 + accuracy * 1700};
  return true;
}

export function planOpponents(racers, random = Math.random) {
  for (const racer of racers.slice(1)) {
    const gate = boostGates[Math.floor(random() * boostGates.length)];
    const attempt = gate + (random() - 0.5) * 0.16;
    // Schedule against the race clock, so rendering speed cannot change their moves.
    useBoost(racer, timeAt(racer, attempt));
  }
}

export function finishTime(racer) {
  const {splits, boost} = racer;
  const duration = splits.at(-1);
  if (!boost || boost.at >= duration) return duration;
  const remaining = duration - boost.at;
  return remaining <= accelerationTime + boost.gain
    ? boost.at + remaining / (1 + boost.gain / accelerationTime)
    : duration - boost.gain;
}

export function standings(racers, elapsed) {
  return racers.map(racer => ({id: racer.id, name: racer.name, color: racer.color,
    progress: progressAt(racer, elapsed), finish: finishTime(racer)}))
    .sort((a, b) => b.progress - a.progress || (a.progress === 1 ? a.finish - b.finish : 0) || a.id - b.id);
}
