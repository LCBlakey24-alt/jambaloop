// Regular is an editorial subset of the level 3–4 bank. Keep the original IDs so
// players who already saw a comparison in Medium get credit for that history.
// A narrow numerical gap alone cannot screen out sums, conversions, obvious
// trends or the example whose answer is given away during the how-to film.
const existing = new Map([
  ['planet-width-earth-venus', 'space'],
  ['planet-escape-earth-venus', 'space'],
  ['venus-spin-and-orbit', 'space'],
  ['river-yukon-rio-grande', 'water'],
  ['river-missouri-mississippi', 'water'],
  ['great-lake-maximum-depth-michigan-huron', 'water'],
  ['peak-snowdon-scafell-pike', 'peaks'],
  ['peak-pen-y-fan-snowdon', 'peaks'],
  ['peak-scafell-pike-slieve-donard', 'peaks'],
  ['peak-ben-lomond-snowdon', 'peaks'],
  ['paralympics-london-paris-sports', 'sport'],
  ['mens-euros-2016-2024-goals', 'sport'],
  ['triathlon-bike-marathon', 'sport'],
  ['height-football-goal-basketball-hoop', 'sport'],
  ['osaka-expo-venus-orbit-days', 'culture'],
  ['books-narnia-austen-complete-novels', 'culture'],
  ['disney-original-runtime-cinderella-pinocchio', 'culture'],
  ['coin-width-fifty-pence-two-pound', 'coins'],
  ['coin-width-two-pence-fifty-pence', 'coins'],
  ['coin-weight-two-pence-ten-pence', 'coins'],
  ['coin-width-twenty-five-pence', 'coins'],
  ['median-age-wales-england-2022', 'age'],
]);

// New reviewed packs opt in explicitly by giving the comparison a topic.
export const regularTopic = question => question.regularTopic ?? existing.get(question.id);

// Prefer a level 3 opener and then alternate levels. Deal across subjects before
// returning to one in the same game, without forcing the use of an old question.
export function regularChoices(fresh, used, round) {
  const preferredLevel = round % 2 === 0 ? 3 : 4;
  const atLevel = fresh.filter(q => q.difficulty === preferredLevel);
  const candidates = atLevel.length ? atLevel : fresh;
  // Open with a dated statistic when one is fresh at the preferred level.
  if (round === 0) {
    const statistics = candidates.filter(q => q.regularTopic && q.asOf);
    if (statistics.length) return statistics;
  }
  const counts = new Map();
  for (const q of used) {
    const topic = regularTopic(q);
    counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  const frequency = q => counts.get(regularTopic(q)) ?? 0;
  const fewest = Math.min(...candidates.map(frequency));
  const rotated = candidates.filter(q => frequency(q) === fewest);
  // A population question and a forest question can still feel like the
  // same contest if the same countries keep turning up. Prefer new faces
  // only after respecting the difficulty, prior plays and topic rotation.
  const labels = new Set(used.flatMap(q => q.options.map(option => option.label)));
  const repeats = q => q.options.filter(option => labels.has(option.label)).length;
  const least = Math.min(...rotated.map(repeats));
  return rotated.filter(q => repeats(q) === least);
}
