// Allocated once when the teams form. A room restored from an older release
// has no captain fields and completes under its original scoring rules.
export const showdownCaptains = ['Max', 'Poppy', 'Baz', 'Clive'];

// `present` is how many of each team's members were here for the question or answered (5 December 2026); without
// it the whole team counts, as before. A team with nobody here has nothing to divide: its average is 0.
export function scoreShowdownRound(teams, tallies, index, final, present) {
  // Compare exact per-member averages. Rounding before comparison can give
  // two differently-sized teams a false tie or reward a larger roster.
  const size = team => (present ? present[team.id] : team.size) || 1;
  const ordered = [...teams].sort((a, b) => tallies[b.id] * size(a) - tallies[a.id] * size(b));
  const [first, second] = ordered;
  const top = tallies[first.id] * size(second);
  const next = tallies[second.id] * size(first);
  for (const team of teams) team.roundPoints = 0;
  if (top === next) return {index, margin: top === 0 ? 'empty' : 'tie'};
  const rivals = teams.filter(team => team !== first);
  const rivalBest = Math.max(...rivals.map(team => team.score));
  const previous = first.score;
  first.roundPoints = 1;
  first.score++;
  const gap = (top - next) / top;
  const margin = gap <= .15 ? 'narrow' : gap >= .5 ? 'landslide' : 'win';
  let situation;
  if (final && previous === rivalBest) situation = 'decider';
  else if (previous < rivalBest && first.score === rivalBest) situation = 'comeback';
  else if (first.score - rivalBest >= 3) situation = 'runaway';
  return {index, winner:first.id, margin, situation};
}

// Score intervals can hide the aggregate lead even after a round ends.
// Everybody may hear who took this round, while comeback/lead commentary
// waits until the aggregate standings are public.
export function publicShowdownRound(room, hiddenScores) {
  const result = room.showdownRound;
  if (!result || result.index !== room.index || !['reveal','score-break','finished'].includes(room.phase)) return;
  if (!hiddenScores || room.phase !== 'reveal') return result;
  return {index:result.index, winner:result.winner, margin:result.margin};
}

export function showdownCall(before, state) {
  const result = state.showdownRound;
  if (!result || state.game !== before.game || state.phase === before.phase && state.index === before.index) return;
  const contextNew = result.situation && before.showdownRound?.situation !== result.situation;
  if (state.phase !== 'reveal' && !contextNew) return;
  const team = state.teams.find(entry => entry.id === result.winner);
  return team ? team.captain.toLowerCase() + '-' + (result.situation ?? result.margin) : result.margin;
}
