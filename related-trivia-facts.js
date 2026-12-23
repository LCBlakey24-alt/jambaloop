import { questionHistoryId } from './public/question-history.js';
import { questionCorrections } from './question-corrections-2026-12-23.js';
import { sameFactPrompts } from './same-fact-prompts-2026-12-23.js';

// Reviewed against FIDE Laws of Chess, articles 3.2, 3.6 and 3.8.2.
// Keep exact variants server-side. Each family designates an existing opaque
// ID so older phones, live rooms and restored sessions need no migration.
const chessSource = 'https://handbook.fide.com/chapter/E012023';
const chessFamilies = [
  [
    'Which chess piece moves in an L shape?',
    'Which chess piece moves in an L-shape?',
    'In chess, which piece moves in an L shape?',
    'A knight in chess moves in an L shape.',
  ],
  [
    'In chess, which piece moves only diagonally?',
    'Which chess piece can only ever move diagonally?',
    'Which chess piece slides diagonally and can never move along a rank or file?',
    // Retired wording also described the queen. Accept its previously issued hash.
    'In chess, which piece can move diagonally any number of unobstructed squares?',
  ],
  [
    'In chess, what is the special move involving the king and a rook called?',
    'What is the chess move called in which the king and a rook move in the same turn?',
  ],
];

// Bounded review, 10 December 2026: these are rewordings of the same fact,
// not merely questions sharing a performer or instrument. Keep unrelated facts separate.
const musicFamilies = [
  {
    source: 'https://philharmonia.co.uk/resources/instruments/violin/',
    prompts: [
      'How many strings does a standard violin have?',
      'How many strings does a violin have?',
      'A standard violin has how many strings?',
    ],
  },
  {
    source: 'https://www.britannica.com/topic/The-Four-Seasons-by-Vivaldi',
    prompts: [
      'Who composed The Four Seasons?',
      'Which composer wrote The Four Seasons?',
      'Which Italian composer wrote the set of violin concertos known as The Four Seasons?',
    ],
  },
  {
    source: 'https://www.queenonline.com/freddie_mercury',
    prompts: [
      'Which singer fronted the rock band Queen until his death in 1991?',
      'Who was the lead singer of Queen?',
    ],
  },
  {
    source: 'https://www.britannica.com/biography/the-Beatles',
    prompts: [
      'Which English city did the Beatles come from?',
      'In which city were the Beatles formed?',
    ],
  },
];
// Question bank batch 1, 16 December 2026 (docs/QUESTION_BANK_BATCH_1_2026-12-16.md):
// Animals rewordings of one fact, each at the same level and format. Linking them
// lets the inventory count the fact once and lets history treat them as one card.
// Rewordings at different levels or formats are listed in that record, not linked.
const animalFamilies = [
  {
    source: 'https://animals.sandiegozoo.org/animals/lion',
    prompts: [
      'What is a group of lions called?',
      'What is a family group of lions called?',
      'What is a group of lions commonly called?',
      'What is the collective name commonly used for a group of lions?',
    ],
  },
  {
    source: 'https://animals.sandiegozoo.org/animals/bat',
    prompts: [
      'Which is the only mammal capable of true flight?',
      'Which is the only mammal capable of true powered flight?',
      'What is the only group of mammals capable of sustained powered flight?',
    ],
  },
  {
    source: 'https://www.bas.ac.uk/about/antarctica/wildlife/penguins/',
    prompts: [
      'Which large flightless bird lives in Antarctica?',
      'Which bird cannot fly and is native to Antarctica?',
    ],
  },
  {
    source: 'https://animals.sandiegozoo.org/animals/zebra',
    prompts: [
      'Which animal is covered in black and white stripes?',
      'Which African animal has black and white stripes?',
    ],
  },
];
// 20 December 2026. The NHLBI describes the heart as the pump, and traces
// flow through both atria and ventricles. NASA gives nitrogen's share as 78%.
// These are same-level, same-format repeats, including two numerical cards.
const scienceFamilies = [
  {
    source: 'https://www.nhlbi.nih.gov/health/heart',
    prompts: [
      'Which organ pumps blood around the human body?',
      'Which organ pumps blood through the human body?',
      'Which organ pumps blood around the body?',
      'Which part of your body pumps blood all the way round it?',
    ],
  },
  {
    source: 'https://www.nhlbi.nih.gov/health/heart/blood-flow',
    prompts: [
      'How many chambers does a healthy human heart have?',
      'How many chambers does a human heart have?',
    ],
  },
  {
    source: 'https://science.nasa.gov/earth/facts/',
    prompts: [
      'What is the most abundant gas in the Earth’s atmosphere?',
      'Which gas makes up most of Earth’s atmosphere?',
      'Which gas makes up most of the air around us?',
    ],
  },
];
const reviewed = [...chessFamilies.map(prompts => ({prompts, source: chessSource})), ...musicFamilies, ...animalFamilies, ...scienceFamilies];
// A corrected question keeps the old wording's place in a phone's history.
const reworded = Object.values(questionCorrections).flatMap(formats => Object.values(formats).flat())
  .filter(({was, now}) => was !== now[0]).map(({was, now}) => ({prompts: [was, now[0]]}));
// Join lists that share a wording, so each fact ends up as one family with the oldest ID.
const groups = new Map();
for (const {prompts, source} of [...reviewed, ...reworded, ...sameFactPrompts.map(prompts => ({prompts}))]) {
  const joined = [...new Set(prompts.map(prompt => groups.get(prompt)).filter(Boolean))].sort((a, b) => a.order - b.order);
  const group = {order: joined[0]?.order ?? groups.size, source: joined.find(one => one.source)?.source ?? source,
    prompts: [...new Set([...joined.flatMap(one => one.prompts), ...prompts])]};
  for (const prompt of group.prompts) groups.set(prompt, group);
}
const byPrompt = new Map();
for (const {prompts, source} of new Set(groups.values())) {
  const ids = prompts.map(questionHistoryId);
  const family = { id: ids[0], source, keys: [...prompts, ...ids] };
  for (const prompt of prompts) byPrompt.set(prompt, family);
}

export function triviaFactId(prompt) {
  return byPrompt.get(prompt)?.id ?? questionHistoryId(prompt);
}

export function hasSeenTriviaFact(seen, prompt) {
  const family = byPrompt.get(prompt);
  return family ? family.keys.some(key => seen.has(key)) : seen.has(prompt) || seen.has(questionHistoryId(prompt));
}

// Histories arrive oldest first, as opaque browser IDs or raw prompts from
// older live rooms. A recent rewording makes its whole reviewed fact recent.
// Build the index once per draw; selection itself never records unasked cards.
export function triviaHistoryRank(seen = new Set(), candidatePrompts) {
  if (seen.size === 0 || seen.length === 0) return () => -1;
  // A room can combine many devices' histories. Keep only this draw's keys,
  // while counting every entry so their original relative ages are unchanged.
  // The default API still snapshots all keys for callers without a known pool.
  const wanted = candidatePrompts === undefined ? undefined : new Set();
  const promptKeys = new Map();
  if (wanted) for (const prompt of candidatePrompts) {
    if (promptKeys.has(prompt)) continue;
    const keys = byPrompt.get(prompt)?.keys ?? [prompt, questionHistoryId(prompt)];
    promptKeys.set(prompt, keys);
    for (const key of keys) wanted.add(key);
  }
  const positions = new Map();
  let index = 0;
  if (!wanted || wanted.size) for (const key of seen) {
    if (!wanted || wanted.has(key)) positions.set(key, index);
    index++;
  }
  if (!positions.size) return () => -1;
  // A draw compares the same prompts repeatedly while sorting. Their ranks
  // cannot change within this snapshot, so resolve each prompt's rank once.
  const ranks = new Map();
  for (const [prompt, keys] of promptKeys) {
    ranks.set(prompt, Math.max(-1, ...keys.map(key => positions.get(key) ?? -1)));
  }
  return prompt => {
    if (ranks.has(prompt)) return ranks.get(prompt);
    const keys = byPrompt.get(prompt)?.keys ?? [prompt, questionHistoryId(prompt)];
    const rank = Math.max(-1, ...keys.map(key => positions.get(key) ?? -1));
    ranks.set(prompt, rank);
    return rank;
  };
}

// Call only when a question is issued, not when preparing a deck. Keep the
// existing canonical ID and consolidate aliases so replay moves it to the end.
export function rememberTriviaFact(seen, prompt) {
  const keys = byPrompt.get(prompt)?.keys ?? [prompt, questionHistoryId(prompt)];
  for (const key of keys) seen.delete(key);
  const id = triviaFactId(prompt);
  seen.add(id);
  return id;
}

export function reviewedChessSourceFor(prompt) {
  return byPrompt.get(prompt)?.source === chessSource ? chessSource : undefined;
}

export function reviewedFactSourceFor(prompt) {
  return byPrompt.get(prompt)?.source;
}
