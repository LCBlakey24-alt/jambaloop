import { randomUUID } from 'node:crypto';
import { cupMaxGames, cupModes, cupPresets } from './public/night-settings.js';
import { placementRanks } from './result-ranks.js';

export function cupLineup(body) {
  const preset = cupPresets.find(cup => cup.id === body?.preset);
  if (preset) return {name:preset.name, modes:[...preset.modes]};
  if (body?.preset !== 'custom' || !Array.isArray(body.modes) || body.modes.length < 2 ||
      body.modes.length > cupMaxGames || !body.modes.every(mode => cupModes.includes(mode))) return null;
  return {name:'Custom Cup', modes:[...body.modes]};
}

export const cupActive = room => !!room.cup && room.cup.status === 'active';

export function createCup(lineup, players, game) {
  return {id:randomUUID(), name:lineup.name, status:'active', current:0,
    slots:lineup.modes.map((mode, index) => ({mode, ...(index === 0 && {game})})),
    entrants:[...players].filter(player => !player.computer).map(({id,name}) => ({id,name}))};
}

// Consume only the authoritative result for this scheduled game. Repeated
// publishes, warm-ups and any other games cannot change Cup totals.
export function recordCupResult(room, result) {
  if (!cupActive(room) || room.phase !== 'finished' || !result?.scored) return false;
  const cup = room.cup;
  const slot = cup.slots[cup.current];
  if (slot.result || slot.game !== room.game || slot.game !== result.game || slot.mode !== result.mode) return false;
  const seats = new Set(cup.entrants.map(player => player.id));
  slot.result = result.participants.filter(p => seats.has(p.id)).map(({id,stars,win}) => ({id,stars,win}));
  if (cup.current === cup.slots.length - 1) cup.status = 'complete';
  return true;
}

export function publicCup(room) {
  const cup = room.cup;
  if (!cup || cup.status === 'cancelled' || cup.slots[cup.current].game !== room.game) return undefined;
  const standings = cup.entrants.map(player => ({...player,stars:0,wins:0}));
  const byId = new Map(standings.map(p => [p.id,p]));
  for (const slot of cup.slots) for (const score of slot.result ?? []) {
    const entry = byId.get(score.id);
    if (!entry) continue;
    entry.stars += score.stars;
    entry.wins += Number(score.win);
  }
  const compare = (a,b) => b.stars - a.stars || b.wins - a.wins;
  standings.sort((a,b) => compare(a,b) || a.name.localeCompare(b.name));
  const ranks = placementRanks(standings, compare);
  return {id:cup.id, name:cup.name, status:cup.status, current:cup.current,
    slots:cup.slots.map(({mode,result}) => ({mode,complete:!!result})),
    standings:standings.map(p => ({...p,rank:ranks.get(p.id)}))};
}
