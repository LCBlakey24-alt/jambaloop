// So Close (owner, 22 December 2026): an exact guess earns 200. Everyone else is ranked by how far out they were,
// and the nearest places earn 100, 75, 50 and 25. Players the same distance away share a place: each gets its full
// points, and the places they fill are used up, as in a race. So two exact guesses leave third place, 50, as the
// next award, and nobody gains or loses by whose guess arrived first. Way Off keeps its own elimination rules.
export const exactPoints = 200;
export const placePoints = Object.freeze([100, 75, 50, 25]);

/** Points for each distance from the answer, in the order given. */
export function soClosePoints(distances) {
  return distances.map(distance => distance === 0 ? exactPoints
    : placePoints[distances.filter(other => other < distance).length] ?? 0);
}
