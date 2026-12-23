// Knockout's hearts scene (owner, 23 December 2026): after a question closes, the TV shows everyone's hearts and
// breaks one for each wrong answer. Only then does the reveal show who picked what and which answer was right.
// It is a phase of its own ("hearts"), so nothing about the answer is in any screen's state until it ends.
import {roomTask} from './room-clock.js';
import {heartsBeats} from './public/knockout-ladder.js';

/** The most players drawn on the TV at once. In a bigger room, those who lost a heart come first. */
export const HEARTS_SHOWN = 24;

/** How long the scene stays up by itself: a held breath, the breaks, and time to read the result. */
export function heartsDuration({lost = 0, out = 0} = {}) {
  return heartsBeats(Math.min(lost, HEARTS_SHOWN), out).total;
}

/** Everyone who was still in when the question closed, in the order they joined, for the TV only. */
export function heartsBoard(room) {
  const rows = [...room.players.values()].filter(player => player.lives > 0 || player.outAt === room.index).map(player => ({
    id: player.id, name: player.name, avatar: player.avatar, lives: player.lives ?? 0,
    lost: player.lifeLostAt === room.index || undefined, outNow: player.outAt === room.index || undefined,
    freeMiss: player.freeMissAt === room.index || undefined,
  }));
  const picked = rows.length <= HEARTS_SHOWN ? rows
    : new Set([...rows].sort((a, b) => Number(Boolean(b.lost)) - Number(Boolean(a.lost))).slice(0, HEARTS_SHOWN));
  return { players: rows.length <= HEARTS_SHOWN ? rows : rows.filter(row => picked.has(row)), more: Math.max(0, rows.length - HEARTS_SHOWN),
    lostCount: rows.filter(row => row.lost).length, outNowCount: rows.filter(row => row.outNow).length,
    alreadyOut: room.players.size - rows.length };
}

/** Who chose each answer, for the TV once the answer is shown: at most `limit` faces an answer, with the true count. */
export function answerPicks(room, options, limit = 6) {
  const picks = Array.from({length: options}, () => ({count: 0, people: []}));
  for (const [key, answer] of room.answers) {
    const player = room.players.get(key), pick = picks[answer.option];
    if (!player || !pick) continue;
    pick.count++;
    if (pick.people.length < limit) pick.people.push({ id: player.id, name: player.name, avatar: player.avatar });
  }
  return picks;
}

export function clearHearts(room) {
  clearTimeout(room.heartsTimer);
  room.heartsTimer = undefined;
}

/** Open the scene. `show` moves on to the answers. */
export function openHearts(room, show, now = Date.now()) {
  const {lostCount: lost, outNowCount: out} = heartsBoard(room);
  room.phase = 'hearts';
  room.heartsUntil = now + heartsDuration({lost, out});
  armHearts(room, show, now);
}

/** Set (or, for a room given back after a deploy, set again) the move to the answers. */
export function armHearts(room, show, now = Date.now()) {
  clearHearts(room);
  if (room.phase !== 'hearts') return;
  const {game, index} = room;
  room.heartsTimer = setTimeout(() => roomTask(room, 'hearts', () => {
    if (room.phase === 'hearts' && room.game === game && room.index === index) show(room);
  }), Math.max(1, (room.heartsUntil ?? now) - now));
  room.heartsTimer.unref?.();
}
