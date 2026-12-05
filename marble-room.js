// The room holds one heat for the whole table. Private room tokens are used
// only as Map keys and never appear in snapshots, telemetry or invitations.
import { attachHeatWorld, createHeatWorld, marbles, standings, useBoost, useJump } from './public/marble-preview/heat.js';
import { marbleRaceCapacity } from './public/marble-preview/layout.js';
import { captainCovers } from './room-presence.js';

const controls = (room, key) => key === room.host || (room.captain !== undefined && key === room.captain);

export function newMarbleRoom(heat = 1) {
  return {heat, phase:'lobby', picks:new Map(), world:null, elapsed:0, started:null};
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
    code:room.code, phase:race.phase, heat:race.heat, clockVersion:room.clockVersion ?? 0, elapsed:race.elapsed, winners:marbleWinners(rows),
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
  if (['start','rematch','exit'].includes(action) && !controls(room,key)) return [403, 'Only the TV host or captain can do that.'];
  const rows = observe(race, now);
  if (action === 'exit') return;
  if (action === 'rematch') {
    if (race.phase !== 'finished') return [409, 'Finish the current heat before starting another.'];
    room.marble = newMarbleRoom(race.heat + 1);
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
    race.world = createHeatWorld(random, [...race.picks.values()]);
    race.started = now;
    race.phase = 'racing';
    return;
  }
  if (action !== 'boost' && action !== 'jump') return [400, 'Unknown marble action.'];
  const own = race.picks.get(key);
  if (own === undefined) return [403, 'Only a driver can use this control.'];
  const row = rows.find(r => r.id === own);
  const remaining = action === 'boost' ? row?.boostsLeft : row?.jumpsLeft;
  if (race.phase !== 'racing' || row?.finished || remaining !== data.remaining || !(remaining > 0)) {
    return [409, 'This control is no longer available.'];
  }
  const racer = race.world.racers.find(r => r.id === own);
  const spend = action === 'boost' ? useBoost : useJump;
  if (!spend(racer, race.elapsed)) return [409, 'Wait until the marble can use that control.'];
}
