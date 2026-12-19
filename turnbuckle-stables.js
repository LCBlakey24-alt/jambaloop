// Turnbuckle Tussle stables (19 December 2026): how a big group shares up to eight wrestlers.
// Record: docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md.
//
// Up to eight players each have their own wrestler, as before. From nine to MAX_PEOPLE the server deals everyone at
// random into eight stables (sizes differ by at most one). Each stable shares one wrestler, in Classic and in every
// Main Event match type, and every member votes privately on that wrestler's choice: the pick, the move and target,
// a tag, a reaction, a ringside call, a bell answer, the stat, a Signature. The engines are unchanged: they still see
// at most eight players, one per stable, and the room adapters turn a stable's votes into that player's one command.
//
// The vote rule, the same everywhere:
//  - the choice with the most votes wins; a tie goes to the stable captain's choice if it is one of the tied ones,
//    otherwise to the tied choice voted for first. The captain is the stable's first member in the random draw, so
//    every player is equally likely to be one; a tie-break that changed hands each turn made a split stable flip
//    between plans and lose more often in the simulation (a stable of two fell to 0.66 of an even share in a
//    Tournament; with the captain it is 1.00);
//  - a stable's choice is settled as soon as it cannot change: every counted member has voted, or one choice has
//    more than half of the counted members. Counted members are those whose phone is here (or who already voted),
//    so an away member never holds the stable up;
//  - when the step's clock runs out, a stable that has votes but has not settled plays its leading choice; a stable
//    with no votes falls back to the game's usual timeout (autopilot, highest stat, and so on).
// Votes are private: only the voter's own phone sees what they voted. Every screen sees how many have voted.
// Everything here is plain data, so a sealed room handover carries it.
import {randomInt} from 'node:crypto';

export const MAX_PEOPLE = 30;
export const STABLE_SEATS = 8;
/** Stable names and colours: plain colour words, so no name echoes a real wrestling stable. */
export const STABLE_LOOKS = Object.freeze([
  Object.freeze({name:'Purple Stable', colour:'#9b6bff'}), Object.freeze({name:'Orange Stable', colour:'#ff8a3d'}),
  Object.freeze({name:'Silver Stable', colour:'#c7d0dc'}), Object.freeze({name:'Teal Stable', colour:'#22c3b0'}),
  Object.freeze({name:'Pink Stable', colour:'#ff5fa8'}), Object.freeze({name:'Bronze Stable', colour:'#c9853a'}),
  Object.freeze({name:'Lime Stable', colour:'#9ad03c'}), Object.freeze({name:'Navy Stable', colour:'#5a7dff'}),
]);

/** Whether a room of this many players plays in stables. */
export const needsStables = count => count > STABLE_SEATS;

function shuffle(items, draw) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const other = draw(index + 1);
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

/**
 * Deal people ([{id, name}], public ids) into `seats` stables at random: shuffle, then deal round the table, so the
 * sizes differ by at most one. Returns [{id, name, colour, members:[personId]}].
 */
export function drawStables(people, {seats = STABLE_SEATS, draw = max => randomInt(max)} = {}) {
  const order = shuffle(people.map(person => person.id), draw);
  const stables = STABLE_LOOKS.slice(0, seats).map((look, index) => ({id:'stable-' + (index + 1), name:look.name, colour:look.colour, members:[]}));
  order.forEach((id, index) => stables[index % seats].members.push(id));
  return stables;
}

export const stableOf = (stables, personId) => stables?.find(stable => stable.members.includes(personId)) ?? null;

/** The stable's captain: its first member, who breaks a tied vote. */
export const captainOf = stable => stable?.members?.[0] ?? null;

/**
 * Every choice of a ballot (votes in the order they arrived, each {voterId, key, ...}) from most to least votes: a
 * tie puts the captain's choice first, then the choice voted for first. The fall-backs if the leader is refused.
 * Each item is {key, count, vote} (vote: the first vote for that choice).
 */
export function ranked(votes, captainId = null) {
  const tally = new Map();
  votes.forEach((vote, index) => {
    const item = tally.get(vote.key) ?? {key:vote.key, count:0, first:index, captain:false, vote};
    item.count++;
    if (captainId !== null && vote.voterId === captainId) item.captain = true;
    tally.set(vote.key, item);
  });
  return [...tally.values()].sort((a, b) => b.count - a.count || Number(b.captain) - Number(a.captain) || a.first - b.first)
    .map(({key, count, vote}) => ({key, count, vote}));
}

/** The leading choice of a ballot (see ranked), or null when nobody has voted. */
export function leading(votes, captainId = null) {
  return ranked(votes, captainId)[0] ?? null;
}

/**
 * Whether a ballot is settled: `counted` is how many members count (present or already voted, at least one).
 * Settled when every counted member has voted, or one choice has more than half of them.
 */
export function settled(votes, counted) {
  if (!votes.length) return false;
  const size = Math.max(1, counted);
  return votes.length >= size || leading(votes).count * 2 > size;
}
