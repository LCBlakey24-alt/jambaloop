// Turnbuckle Tussle · Card Clash: how a computer player (and the balance simulation) chooses a target and a move.
// It reads only what that player's own phone gets from publicView: its own card's ratings, the public hit points and
// unlocks, and what its own earlier attacks taught it (me.notes). Never another card's rating.
export const STRATEGIES = Object.freeze(['random', 'best', 'learner', 'finisher']);

export function rngFrom(random) {
  return {next:random, int:max => Math.floor(random() * max), pick:list => list[Math.floor(random() * list.length)]};
}

const hpOf = (view, id) => view.players.find(player => player.id === id)?.hp ?? 0;

/** {cardId} to pick, or {random:true}. Computer players usually take Random (it can deal a rare). */
export function choosePick(view, rng, {pickable = []} = {}) {
  if (!pickable.length || rng.next() < 0.6) return {random:true};
  const taken = new Set(view.players.map(player => player.cardId).filter(Boolean));
  const free = pickable.filter(id => !taken.has(id));
  return free.length ? {cardId:rng.pick(free)} : {random:true};
}

/** {targetId, moveId} for a card whose turn (or Battle Royal lock-in) it is. */
export function chooseAttack(strategy, view, rng) {
  const me = view.me;
  const targets = me.targets;
  if (!targets?.length) return null;
  const ready = me.moves.filter(move => move.ok);
  const basics = ready.filter(move => move.tier === 'basic');
  const big = ready.find(move => move.tier === 'finisher') ?? ready.find(move => move.tier === 'signature');
  if (strategy === 'random') return {targetId:rng.pick(targets), moveId:rng.pick(ready).id};
  const weakest = [...targets].sort((a, b) => hpOf(view, a) - hpOf(view, b) || rng.next() - 0.5)[0];
  if (strategy === 'finisher') {
    // Saves the big moves for whoever can be pinned with them, otherwise hits the weakest.
    const targetId = big ? targets.find(id => hpOf(view, id) <= (big.tier === 'finisher' ? 3 : 2)) ?? weakest : weakest;
    return {targetId, moveId:(big ?? [...basics].sort((a, b) => b.attack - a.attack)[0]).id};
  }
  const targetId = strategy === 'best' ? weakest : rng.pick(targets);
  if (big) return {targetId, moveId:big.id};
  const notes = me.notes?.[targetId] ?? {};
  // Learner: a move that landed before is tried again; a blocked one is skipped while another is untried.
  const landed = basics.filter(move => notes[move.id] === 'hit');
  const fresh = basics.filter(move => notes[move.id] !== 'blocked');
  const pool = strategy === 'learner' ? (landed.length ? landed : fresh.length ? fresh : basics) : basics;
  const sorted = [...pool].sort((a, b) => b.attack - a.attack);
  // Mostly the strongest; sometimes the second, so a card is not a single predictable move.
  const choice = sorted.length > 1 && rng.next() < 0.25 ? sorted[1] : sorted[0];
  return {targetId, moveId:choice.id};
}
