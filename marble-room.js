// The room holds one heat for the whole table. Private room tokens are used
// only as Map keys and never appear in snapshots, telemetry or invitations.
import { attachHeatWorld, createHeatWorld, marbles, resolveCourse, standings } from './public/marble-preview/heat.js';
import { isCourseChoice } from './public/marble-preview/courses.js';
import { marbleRaceCapacity } from './public/marble-preview/layout.js';
import { captainCovers } from './room-presence.js';

const controls = (room, key) => key === room.host || (room.captain !== undefined && key === room.captain);

// Several courses (7 December 2026): the TV host or captain chooses a course
// (or Random, the default) in the lobby. The choice is a plain string and the
// course actually raced is drawn when the heat starts and kept in the world, so
// both survive the sealed handover. A rematch keeps the choice.
export function newMarbleRoom(heat = 1, courseChoice = 'random') {
  return {heat, phase:'lobby', picks:new Map(), world:null, elapsed:0, started:null,
    courseChoice:isCourseChoice(courseChoice) ? courseChoice : 'random'};
}

function observe(race, now) {
  if (race.phase === 'lobby') return [];
  if (race.phase === 'racing') race.elapsed = Math.max(race.elapsed, now - race.started);
  const rows = standings(race.world.racers, race.elapsed);
  if (race.phase === 'racing' && rows.every(row => row.finished)) {
    race.phase = 'finished';
    race.elapsed = Math.max(...rows.map(row => row.finish));
  }
  return rows;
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

export function marbleSnapshot(room, key, now = performance.now()) {
  const race = room.marble;
  const rows = observe(race, now);
  const picks = [...race.picks].map(([owner,id]) => ({id, player:room.players.get(owner).name}));
  const member = room.players.has(key);
  const own = race.picks.get(key) ?? null;
  const canPick = member && own === null && race.phase === 'lobby' && race.picks.size < marbleRaceCapacity;
  return {
    capacity:marbleRaceCapacity, canPick, spectating:member && own === null && !canPick,
    code:room.code, phase:race.phase, heat:race.heat,
    courseChoice:race.courseChoice ?? 'random', course:race.world?.course ?? null, clockVersion:room.clockVersion ?? 0, elapsed:race.elapsed, winners:marbleWinners(rows),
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
export function marbleAction(room, key, action, data, now = performance.now(), random = Math.random) {
  const race = room.marble;
  if (!race || data?.heat !== race.heat) return [409, 'This heat has changed.'];
  if (['start','rematch','exit','course'].includes(action) && !controls(room,key)) return [403, 'Only the TV host or captain can do that.'];
  observe(race, now); // settle a finished heat before acting on it
  if (action === 'exit') return;
  if (action === 'rematch') {
    if (race.phase !== 'finished') return [409, 'Finish the current heat before starting another.'];
    room.marble = newMarbleRoom(race.heat + 1, race.courseChoice);
    return;
  }
  if (action === 'course') {
    if (!isCourseChoice(data.course)) return [400, 'Choose a course from the list.'];
    if (race.phase !== 'lobby') return [409, 'The course is set once the heat starts.'];
    race.courseChoice = data.course;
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
    if (race.phase !== 'lobby' || race.picks.size < 2 || race.picks.size > marbleRaceCapacity) return [409, `Start with 2 to ${marbleRaceCapacity} locked marbles.`];
    race.world = createHeatWorld(random, [...race.picks.values()], resolveCourse(race.courseChoice, random));
    race.started = now;
    race.phase = 'racing';
    return;
  }
  // Gravity edition (6 December 2026): once the gun goes nobody steers,
  // boosts or jumps, so phones have no race commands left to send.
  return [400, 'Unknown marble action.'];
}
