// Which side of a kart its neighbour is on (Symbol Dash). The server uses it to decide which way a shove goes.
const LANES = 6;
const raceLaneCount = count => Math.min(LANES,count);
const raceLaneSlot = (racer,count) => (racer.marker - 1) % raceLaneCount(count);

// In the same slot, use the steering difference, then a stable tie-break.
export function raceShoveSide(racer,target,count) {
  return Math.sign(raceLaneSlot(target,count) - raceLaneSlot(racer,count)
    || (target.wheel ?? 0) - (racer.wheel ?? 0) || target.marker - racer.marker) || 1;
}
