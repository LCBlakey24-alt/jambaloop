// The room holds one heat for the whole table. Private room tokens are used
// only as Map keys and never appear in snapshots, telemetry or invitations.
import { attachHeatWorld, createHeatWorld, heatClock, houseMarbles, marbles, resolveCourse, standings } from './public/marble-preview/heat.js';
import { isCourseChoice } from './public/marble-preview/courses.js';
import { marbleRaceCapacity, minimumMarblePicks } from './public/marble-preview/layout.js';
import { captainCovers, isConnected, longAway } from './room-presence.js';

const controls = (room, key) => key === room.host || (room.captain !== undefined && key === room.captain);

// Several courses (7 December 2026): the TV host or captain chooses a course
// (or Random, the default) in the lobby. The choice is a plain string and the
// course actually raced is drawn when the heat starts and kept in the world, so
// both survive the sealed handover. A rematch keeps the choice.
//
// Fill the grid (17 December 2026; separable): with fewer than four players, house marbles join so six race. The
// TV host or captain can switch it off in the lobby; it is on by default and, like the course, a plain value kept
// for a rematch. With it off the heat is exactly as before.
export function newMarbleRoom(heat = 1, courseChoice = 'random', fill = true) {
  return {heat, phase:'lobby', picks:new Map(), world:null, elapsed:0, started:null,
    courseChoice:isCourseChoice(courseChoice) ? courseChoice : 'random', fill:fill !== false};
}

/**
 * The best-placed player marbles (never a house marble): tied finishers share it. While the heat runs only a
 * player who has crossed the line counts; once it is over, the best-placed player wins. (The cut-off counts from
 * the first player across, so in a filled heat at least one player has always finished.)
 */
export function playerWinners(rows, over = false) {
  const players = rows.filter(row => !row.house);
  const [best] = players;
  if (!best) return [];
  if (!best.finished) return over ? [best.id] : [];
  return players.filter(row => row.finished && row.finish === best.finish).map(row => row.id);
}

// The heat ends when the shared simulation says so (heatClock in heat.js): when every marble has crossed the
// line, or at the cut-off a set time after the winner, whichever comes first. Nothing here keeps a timer: the
// end is worked out from the heat itself whenever anyone looks, so a restored room, a late joiner and every
// screen reach the same instant and the same order. Marbles still rolling at the cut-off keep the place they
// had reached, below every finisher.
function observe(race, now) {
  if (race.phase === 'lobby') return [];
  if (race.phase === 'racing') race.elapsed = Math.max(race.elapsed, now - race.started);
  const rows = standings(race.world.racers, race.elapsed);
  const {endMs} = heatClock(race.world.racers);
  if (race.phase === 'racing' && endMs !== null) {
    race.phase = 'finished';
    race.elapsed = endMs;
  }
  return rows;
}

// Abandoned picks (owner audit, 11 December 2026). A pick belongs to a phone that is still here. Before the
// start, a pick is released once its phone has been away for a while: the room's longAwayMs (two minutes), the
// same "away for a while" that moves the captain's role and lets a lobby seat be removed. A phone that comes back
// inside that time keeps its pick, and races with it if the heat starts meanwhile. The TV host or captain may also
// free an away player's marble sooner (the 'release' action below). Once the heat has started the entrants are
// fixed in its world and nothing here touches them. `wall` is the wall clock presence uses, not the race clock.
// Returns true when a pick was released, so the caller can publish and refresh the TV's sealed copy.
export function releaseAbandonedPicks(room, wall = Date.now()) {
  const race = room.marble;
  if (race?.phase !== 'lobby') return false;
  let released = false;
  for (const owner of [...race.picks.keys()]) {
    if (room.players.has(owner) && !longAway(room, owner, wall)) continue;
    race.picks.delete(owner);
    released = true;
  }
  return released;
}

export function checkpointMarble(race, now = performance.now()) {
  if (race.phase === 'racing') observe(race, now);
}

export function resumeMarble(race, now = performance.now()) {
  if (!race.world) return; // An unstarted grid has no physics world.
  attachHeatWorld(race.world);
  if (race.phase === 'racing') race.started = now - race.elapsed;
}

export function marbleWinners(rows) {
  const finishers = rows.filter(row => row.finished && Number.isFinite(row.finish));
  const first = Math.min(...finishers.map(row => row.finish));
  return finishers.filter(row => row.finish === first).map(row => row.id);
}

export function marbleSnapshot(room, key, now = performance.now(), wall = Date.now()) {
  const race = room.marble;
  const rows = observe(race, now);
  // On the starting grid only, a pick whose phone is away (past the reconnect grace) says so, so the TV and
  // captain can wait or free it. A heat in progress shows no presence: every viewer sees the same grid.
  const picks = [...race.picks].map(([owner,id]) => {
    const pick = {id, player:room.players.get(owner)?.name ?? ''};
    if (race.phase === 'lobby' && !isConnected(room, owner, wall)) pick.away = true;
    return pick;
  });
  const member = room.players.has(key);
  const own = race.picks.get(key) ?? null;
  const canPick = member && own === null && race.phase === 'lobby' && race.picks.size < marbleRaceCapacity;
  return {
    capacity:marbleRaceCapacity, canPick, spectating:member && own === null && !canPick,
    code:room.code, phase:race.phase, heat:race.heat,
    courseChoice:race.courseChoice ?? 'random', course:race.world?.course ?? null, clockVersion:room.clockVersion ?? 0, elapsed:race.elapsed, winners:marbleWinners(rows),
    // The cut-off instant on the race clock once the winner is in (null before): the TV counts down to it.
    endsAt:race.world ? heatClock(race.world.racers).cutoffMs : null,
    // Fill the grid: the lobby switch, and the best-placed players once a marble has crossed (house marbles never win).
    fill:race.fill !== false, playerWinners:playerWinners(rows, race.phase === 'finished'),
    racers:rows.map(row => {
      const { finish, ...visible } = row;
      if (row.finished) visible.finish = finish;
      return visible;
    }),
    picks, own, canControl:controls(room,key),
    // End a heat mid-race (stuck rooms, 5 December 2026): the TV, or the captain while the TV is gone.
    canEndEarly:race.phase === 'racing' && (key === room.host || captainCovers(room, key)),
    playerName:room.players.get(key)?.name ?? null, playerCount:room.players.size,
  };
}

// Return a status/message only for a rejected command. The existing room
// membership check has already run at the HTTP boundary.
export function marbleAction(room, key, action, data, now = performance.now(), random = Math.random, wall = Date.now()) {
  const race = room.marble;
  if (!race || data?.heat !== race.heat) return [409, 'This heat has changed.'];
  if (['start','rematch','exit','course','release','fill'].includes(action) && !controls(room,key)) return [403, 'Only the TV host or captain can do that.'];
  observe(race, now); // settle a finished heat before acting on it
  releaseAbandonedPicks(room, wall); // a pick, a release or a start only ever sees the picks still held
  if (action === 'exit') return;
  if (action === 'release') {
    // Free an away player's marble before the start. Retry-safe: a marble that is already free is left alone,
    // and a marble someone has claimed since belongs to a connected phone, so it is refused, never taken.
    if (race.phase !== 'lobby') return [409, 'The grid is set once the heat starts.'];
    const held = [...race.picks].find(([, id]) => id === data.id);
    if (!held) return;
    const [owner] = held;
    if (isConnected(room, owner, wall)) return [409, room.players.get(owner).name + '’s phone is connected or has only just gone. Only an away player’s marble can be freed.'];
    race.picks.delete(owner);
    return;
  }
  if (action === 'rematch') {
    if (race.phase !== 'finished') return [409, 'Finish the current heat before starting another.'];
    room.marble = newMarbleRoom(race.heat + 1, race.courseChoice, race.fill);
    return;
  }
  if (action === 'course') {
    if (!isCourseChoice(data.course)) return [400, 'Choose a course from the list.'];
    if (race.phase !== 'lobby') return [409, 'The course is set once the heat starts.'];
    race.courseChoice = data.course;
    return;
  }
  if (action === 'fill') {
    if (typeof data.fill !== 'boolean') return [400, 'Choose whether house marbles fill the grid.'];
    if (race.phase !== 'lobby') return [409, 'The grid is set once the heat starts.'];
    race.fill = data.fill;
    return;
  }
  if (action === 'pick') {
    if (!room.players.has(key)) return [403, 'Join on a phone to pick a marble.'];
    if (!marbles.some(m => m.id === data.id)) return [400, 'Choose a marble from the collection.'];
    if (race.phase !== 'lobby' || race.picks.has(key) || race.picks.size >= marbleRaceCapacity
        || [...race.picks.values()].includes(data.id)) return [409, 'This pick is no longer available.'];
    race.picks.set(key, data.id);
    return;
  }
  if (action === 'start') {
    if (race.phase !== 'lobby') return [409, 'This race has already started.'];
    const minimum = minimumMarblePicks(race.fill);
    if (race.picks.size < minimum || race.picks.size > marbleRaceCapacity) return [409, `Start with ${minimum} to ${marbleRaceCapacity} locked marbles.`];
    const ids = [...race.picks.values()], course = resolveCourse(race.courseChoice, random);
    // Draw order: the course, then (only when filling) the house marbles, then the grid. With fill off, or four
    // or more players, the draws are exactly those of a heat before house marbles existed.
    const house = race.fill === false ? [] : houseMarbles(ids, random);
    race.world = createHeatWorld(random, [...ids, ...house], course, {house});
    race.started = now;
    race.phase = 'racing';
    return;
  }
  // Gravity edition (6 December 2026): once the gun goes nobody steers,
  // boosts or jumps, so phones have no race commands left to send.
  return [400, 'Unknown marble action.'];
}
