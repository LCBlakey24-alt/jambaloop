// Private, per-match ratings. Never include these rows, or the seed, in a room view.
export const MOVE_MATCH = 'move-match';
export const HIT_CHARGE = 3;
export const MATCH_MOVES = ['basic-1', 'basic-2', 'special-1', 'signature', 'finisher'];
const basics = {
  'basic-1': {name:'Clothesline', anim:'clothesline', cls:'strike'},
  'basic-2': {name:'Dropkick', anim:'dropkick', cls:'strike'},
  'special-1': {name:'Top-rope attack', anim:'elbow', cls:'aerial'},
};

export function comparisonMove(original) {
  const basic = basics[original.id];
  return basic ? {...original, ...basic, tier:'basic'} : original;
}

export function potentialDamage(id) {
  return id === 'finisher' ? 3 : id === 'signature' ? 2 : 1;
}

export function dealPrivateRatings(players, lookup, roll) {
  const rows = Object.fromEntries(players.map(({id,wrestlerId}) => {
    const {power,speed,agility,stamina,crowd} = lookup(wrestlerId).stats;
    const attacks = [power,speed,agility,crowd,(power + agility) / 2];
    const defences = [stamina,agility,speed,stamina,crowd];
    return [id, Object.fromEntries(MATCH_MOVES.map((move,i) => [move, {
      attack:50 + Math.round((attacks[i]-70)/5) + roll(0, 16) - (i === 4 ? 8 : 0),
      defence:50 + Math.round((defences[i]-70)/5) + roll(0, 16) + (i === 4 ? 3 : 0),
    }]))];
  }));
  // Give each opponent at least one readable weakness; repeated blocks always leave a different basic to try.
  for (const a of players) for (const b of players) {
    if (a.id === b.id) continue;
    const basics = MATCH_MOVES.slice(0, 3);
    if (basics.some(move => rows[a.id][move].attack > rows[b.id][move].defence)) continue;
    const closest = basics.reduce((best, move) =>
      rows[b.id][move].defence - rows[a.id][move].attack < rows[b.id][best].defence - rows[a.id][best].attack ? move : best);
    rows[a.id][closest].attack = rows[b.id][closest].defence + 1;
  }
  return rows;
}
