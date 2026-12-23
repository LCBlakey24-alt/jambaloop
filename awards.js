export function deskAwards(players) {
  const entries = [...players];
  const awards = [];
  const add = (id, title, label, metric, { min = 1, ascending = false, format = String } = {}) => {
    const eligible = entries.map(player => ({ player, value: metric(player) }))
      .filter(({ value }) => Number.isFinite(value) && value >= min)
      .sort((a, b) => ascending ? a.value - b.value : b.value - a.value);
    if (!eligible.length) return;
    const best = eligible[0].value;
    const tied = eligible.filter(({ value }) => value === best);
    awards.push({ id, title, label, value: format(best), names: tied.slice(0, 4).map(({ player }) => player.name), tied: tied.length,
      people: tied.slice(0, 4).map(({ player }) => ({ id: player.id, name: player.name, avatar: player.avatar })), winners: tied.map(({ player }) => player.id) });
  };
  const seconds = ms => (ms / 1000).toFixed(2) + 's';
  add('fast', 'Quick Draw', 'Fastest answer', player => player.fastest, { min: 0, ascending: true, format: seconds });
  add('slow', 'The Thinker', 'Longest time before answering', player => player.slowest, { min: 0, format: seconds });
  add('correct', 'Quiz Wizard', 'Most correct answers', player => player.wins, { format: value => value + ' right' });
  add('wrong', 'Bold Guesser', 'Most incorrect answers', player => player.misses, { format: value => value + ' wrong' });
  add('streak', 'On a Roll', 'Longest correct streak', player => player.bestStreak, { min: 2, format: value => value + ' in a row' });
  add('comeback', 'Bounce Back', 'Most correct answers after a miss', player => player.comebacks, { format: value => value === 1 ? 'Once' : value === 2 ? 'Twice' : value + ' times' });
  return awards;
}

/**
 * The end of a game is one show on every screen (owner, 23 December 2026): the TV counts the places down and then
 * gives the awards one at a time, and each phone is told its own place and its own awards as the TV reaches them.
 * `frames` is the TV's running order (public/ceremony.js); the server keeps only when each step ends.
 */
export function openCeremony(frames, now = Date.now()) {
  const places = {}, awards = {};
  let elapsed = 0;
  const steps = frames.map(frame => {
    for (const { player, team } of frame.rows) places[player ? player.id : 'team' + team.id] = elapsed + (frame.hold ?? 0);
    for (const award of frame.awards ?? []) awards[award.id] = elapsed + (frame.hold ?? 0);
    return elapsed += frame.milliseconds;
  });
  const last = frames.findLastIndex(frame => frame.rows.length);
  return { starts: now, skipped: false, steps, places, awards, scores: last < 0 ? 0 : steps[last] };
}

/** Next on the TV: the show moves on to its following step. Returns false once it is over. */
export function nextCeremonyStep(ceremony, now = Date.now()) {
  const end = ceremony.steps.find(step => step > now - ceremony.starts);
  if (ceremony.skipped || end === undefined) return false;
  ceremony.starts = now - end;
  return true;
}

/** What one phone needs: when its own place and its own awards come up on the TV. Never anyone else's. */
export function ownFinale(room, player) {
  // Without a running order (a room kept from before there was one) the phone simply shows the results.
  const ceremony = room.ceremony?.places ? room.ceremony : undefined, won = (room.awards ?? []).filter(award => award.winners.includes(player.id));
  return {
    finale: ceremony ? { starts: ceremony.starts, skipped: ceremony.skipped, scores: ceremony.scores,
      // A team game tells its players when the TV names the winners; Showdown counts its captains' teams down too.
      place: (room.teams?.length ? ceremony.places['team' + player.team] : ceremony.places[player.id]) ?? ceremony.scores } : undefined,
    ownAwards: won.map(({ id, title, label, value, tied }) => ({ id, title, label, value, tied, at: ceremony?.awards[id] ?? 0 })),
  };
}
