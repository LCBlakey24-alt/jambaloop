// Room-local Game Night awards and a public, bounded record of completed games.
// Placings come from the existing game rules in server.js. Never copy a game's
// private state, raw points, role, ballot, answer or player authentication key.
import { nightAward, placementRanks } from './result-ranks.js';

export const nightResultLimit = 24;

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const place = value => Number.isSafeInteger(value) && value > 0 ? value : null;
const text = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
const idOf = value => typeof value === 'string' && value.length > 0 && value.length <= 128 ? value : undefined;
const compareStandings = (a, b) => b.stars - a.stars || b.wins - a.wins;
const orderStandings = (a, b) => compareStandings(a, b) || a.name.localeCompare(b.name);

function identity(player, room) {
  const id = idOf(player?.id);
  // Computer players never appear in the Game Night ledger, standings or recap.
  if (!id || player.computer) return undefined;
  const row = { id, name: text(player.name, 96) || 'Player' };
  // These are the existing authenticated avatar URLs, not arbitrary URLs,
  // image payloads or objects copied out of a game's internal state.
  if (typeof room.code === 'string' && player.avatar === `/api/rooms/${room.code}/avatar/${id}`) row.avatar = player.avatar;
  return row;
}

function identities(players, room) {
  const rows = new Map();
  for (const player of players ?? []) {
    const row = identity(player, room);
    if (row) rows.set(row.id, row);
  }
  return rows;
}

function outcomeView(outcome, { winners = [], legacy = false, practice = false } = {}) {
  if (practice) return { kind: 'unscored', practice: true };
  if (legacy) return { kind: 'recorded' };
  const kinds = ['individual', 'shared', 'team', 'shared-team', 'faction', 'cooperative', 'unscored'];
  const kind = kinds.includes(outcome?.kind) ? outcome.kind : winners.length > 1 ? 'shared' : winners.length ? 'individual' : 'unscored';
  const result = { kind };
  if (kind === 'team' || kind === 'shared-team') {
    result.names = [...new Set((Array.isArray(outcome?.names) ? outcome.names : [])
      .filter(name => typeof name === 'string' && name.trim()).map(name => name.trim().slice(0, 80)))].slice(0, 8);
  }
  if (kind === 'faction') result.names = (Array.isArray(outcome?.names) ? outcome.names : []).filter(name => name === 'Village' || name === 'Vampires').slice(0, 1);
  return result;
}

function resultView(result, room, full) {
  if (!Number.isSafeInteger(result?.game) || result.game < 1 || !result.mode) return undefined;
  const winners = [...new Set((Array.isArray(result.winners) ? result.winners : []).map(idOf).filter(Boolean))];
  const legacy = !Array.isArray(result.participants);
  const view = { game: result.game, mode: text(result.mode, 40), winners: full ? winners : winners.slice(0, 12) };
  if (!full) Object.assign(view, { winnerCount: winners.length, winnersTruncated: winners.length > 12 });
  if (!legacy) {
    if (full) {
      view.participants = [];
      for (const player of result.participants) {
        const row = identity(player, room);
        if (!row) continue;
        view.participants.push({ ...row, placing: place(player.placing), stars: Math.min(3, count(player.stars)),
          win: player.win === true, podium: player.podium === true });
      }
    }
    view.scored = result.scored === true;
  }
  view.outcome = outcomeView(result.outcome, { winners, legacy, practice: result.outcome?.kind === 'unscored' && result.outcome.practice === true });
  return view;
}

function completionCount(night) {
  const results = Array.isArray(night.results) ? night.results : [];
  const known = Number.isSafeInteger(night.completed) && night.completed >= 0;
  const lastUnrecorded = place(night.lastScoredGame) && !results.some(result => result.game === night.lastScoredGame) ? 1 : 0;
  return {
    completed: Math.max(known ? night.completed : results.length + lastUnrecorded, results.length),
    // Previous rooms did not count practice and retained only 24 result rows.
    // Their old rows still work, but cannot establish a full evening count.
    completedIsLowerBound: night.completedIsLowerBound === true || !known && (results.length > 0 || night.lastScoredGame !== undefined),
  };
}

// Places among people only: each person's place is one more than the number of people placed strictly ahead.
function peopleOnly(ranks, people) {
  const places = new Map();
  for (const person of people) {
    const own = place(ranks.get(person.id));
    if (!own) continue;
    places.set(person.id, 1 + people.filter(other => place(ranks.get(other.id)) && place(ranks.get(other.id)) < own).length);
  }
  return places;
}

/** Award one completed game using authoritative placings supplied by server.js. */
export function recordNightResult(room, { ranks = new Map(), caughtId, outcome } = {}) {
  if (room.phase !== 'finished') return false;
  const night = room.night ??= { queue: [], played: 0, version: 0, results: [], standings: [], completed: 0 };
  night.results ??= [];
  night.standings ??= [];
  if (night.lastScoredGame === room.game || night.results.some(result => result.game === room.game)) return false;
  const completion = completionCount(night);
  // Computer players (owner decision, 13 December 2026): never in the ledger and never given stars. People are
  // placed among people only, and one person playing only computer players is practice, so nobody earns stars
  // by beating bots alone.
  const people = [...room.players.values()].filter(player => !player.computer);
  const withComputers = people.length < room.players.size;
  const practice = room.mode === 'potato' && room.potatoSeconds === 0 || withComputers && people.length <= 1;
  if (withComputers) {
    ranks = peopleOnly(ranks, people);
    // A team verdict may name a computer player's piece (Individual Board Race names each piece after its
    // player): the recap names the winning people instead.
    if (['team', 'shared-team'].includes(outcome?.kind)) outcome = undefined;
  }
  const byPlayer = new Map(night.standings.map(entry => [entry.id, entry]));
  const participants = [];
  const winners = new Set();
  for (const player of room.players.values()) {
    const person = identity(player, room);
    if (!person) continue;
    const placing = practice ? null : place(ranks.get(player.id));
    const award = nightAward(placing, player.id === caughtId);
    participants.push({ ...person, placing, ...award });
    if (!placing) continue;
    let standing = byPlayer.get(player.id);
    if (!standing) {
      standing = { ...person, stars: 0, wins: 0, podiums: 0, games: 0 };
      night.standings.push(standing);
      byPlayer.set(player.id, standing);
    }
    standing.name = person.name;
    standing.avatar = person.avatar;
    standing.games++;
    standing.stars += award.stars;
    if (award.win) { standing.wins++; winners.add(player.id); }
    if (award.podium) standing.podiums++;
  }
  night.standings.sort(orderStandings);
  const winnerIds = night.standings.filter(entry => winners.has(entry.id)).map(entry => entry.id);
  night.results.push({ game: room.game, mode: room.mode, winners: winnerIds, participants,
    scored: participants.some(player => player.placing !== null), outcome: outcomeView(outcome, { winners: winnerIds, practice }) });
  night.results = night.results.slice(-nightResultLimit);
  // Keep identities separately so old unscored participants are not lost when
  // the recent-result window advances. Current rooms have at most 300 seats.
  night.participants = [...identities([...(night.participants ?? []), ...night.standings,
    ...room.players.values(), ...(room.waiting?.values() ?? [])], room).values()];
  night.completed = completion.completed + 1;
  night.completedIsLowerBound = completion.completedIsLowerBound;
  night.lastScoredGame = room.game;
  return true;
}

/**
 * Frequent room updates keep compact outcomes; the authenticated recap request
 * opts into every saved participant. Both are explicit public whitelists.
 * The caller adds its separately filtered queue.
 */
export function publicNightResults(room, { full = false } = {}) {
  const night = room.night ?? {};
  const results = (Array.isArray(night.results) ? night.results : []).slice(-nightResultLimit).map(result => resultView(result, room, full)).filter(Boolean);
  const standings = [];
  for (const entry of night.standings ?? []) {
    const person = identity(entry, room);
    if (!person) continue;
    standings.push({ ...person, stars: count(entry.stars), wins: count(entry.wins), podiums: count(entry.podiums), games: count(entry.games) });
  }
  standings.sort(orderStandings);
  const ranks = placementRanks(standings, compareStandings);
  for (const entry of standings) entry.rank = ranks.get(entry.id);
  const known = identities([...(night.participants ?? []), ...results.flatMap(result => result.participants ?? []),
    ...standings, ...(room.players?.values() ?? []), ...(room.waiting?.values() ?? [])], room);
  const completion = completionCount(night);
  const recap = { participantCount: known.size, ...completion,
    historyLimit: nightResultLimit, historyTruncated: completion.completed > results.length };
  if (!full) return { results, standings, completed: completion.completed, recap };
  const waiting = new Set([...(room.waiting?.values() ?? [])].map(player => player.id));
  const participants = standings.map(entry => ({ ...entry, ...known.get(entry.id), waiting: waiting.has(entry.id) }));
  const scored = new Set(standings.map(entry => entry.id));
  participants.push(...[...known.values()].filter(player => !scored.has(player.id)).sort((a, b) => a.name.localeCompare(b.name))
    .map(player => ({ ...player, stars: 0, wins: 0, podiums: 0, games: 0, rank: null, waiting: waiting.has(player.id) })));
  return { results, standings, completed: completion.completed, recap: { ...recap, participants } };
}
