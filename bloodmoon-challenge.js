// Optional private warm-ups. All solutions follow from the clue itself. The
// town never receives another player's prompt, submission or bonus.
import { randomInt } from 'node:crypto';

const award = 5;
const cap = 15;
const runes = ['Oak', 'Ash', 'Yew', 'Elm', 'Ivy', 'Thorn'];
const puzzles = [];

function numberPuzzle(id, prompt, solution) {
  puzzles.push({ id, prompt, solution: String(solution), options: [solution - 1, solution, solution + 1].map(String) });
}

for (let seed = 0; seed < 12; seed++) {
  const first = 2 + seed;
  const step = 2 + seed % 4;
  const bells = Array.from({ length: 4 }, (_, index) => first + step * index);
  numberPuzzle('bells-' + seed, 'The bell count rises by the same amount each hour: ' + bells.join(', ') + '. What comes next?', first + step * 4);

  const windows = 2 + seed % 4;
  const candles = 2 + Math.floor(seed / 4);
  const dark = 1 + seed % 3;
  numberPuzzle('candles-' + seed, windows + ' windows each hold ' + candles + ' lit candles. ' + dark +
    (dark === 1 ? ' flame goes' : ' flames go') + ' out. How many candles are still lit?', windows * candles - dark);

  const ring = Array.from({ length: 3 }, (_, index) => runes[(seed % 6 + (seed < 6 ? index : 6 - index)) % 6]);
  const turns = 4 + seed % 4;
  puzzles.push({ id: 'runes-' + seed, prompt: 'A dial repeats ' + ring.join(' → ') + '. Starting at ' + ring[0] +
    ', which rune do you reach after ' + turns + ' clicks forward?', solution: ring[turns % ring.length], options: ring });
}

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const faction = (party, key) => party.roles.get(key) === 'vampire' ? 'vampires' : 'village';

export function dealNightCiphers(party, eligibleKeys) {
  party.cipherDecks ??= new Map();
  party.cipherBank ??= { vampires: 0, village: 0 };
  party.cipherCohort = new Set(eligibleKeys);
  party.cipherSettled = false;
  const previous = party.ciphers;
  party.ciphers = new Map();
  for (const key of party.alive) {
    let deck = party.cipherDecks.get(key);
    if (!deck?.length) {
      deck = shuffle(puzzles);
      // Avoid an immediate repeat even at the boundary between two full packs.
      if (deck.at(-1) === previous?.get(key)?.puzzle) {
        [deck[0], deck[deck.length - 1]] = [deck.at(-1), deck[0]];
      }
      party.cipherDecks.set(key, deck);
    }
    const puzzle = deck.pop();
    party.ciphers.set(key, { puzzle, options: shuffle(puzzle.options) });
  }
}

export function nightCipherBonus(party, key) {
  return party.roles.has(key) ? party.cipherBank?.[faction(party, key)] ?? 0 : 0;
}

export function privateNightCipher(party, key) {
  const draw = party.ciphers?.get(key);
  if (!draw || !party.alive.has(key)) return undefined;
  const locked = draw.correct !== undefined;
  return { prompt: draw.puzzle.prompt, options: [...draw.options], locked, eligible: party.cipherCohort.has(key),
    ...(locked ? { correct: draw.correct, solution: draw.puzzle.solution } : {}) };
}

export function answerNightCipher(party, key, option) {
  const draw = party.ciphers?.get(key);
  if (!draw || !party.alive.has(key)) return [403, 'Only living players can attempt a night cipher.'];
  if (draw.correct !== undefined) return [409, 'Your cipher answer is already locked.'];
  if (!Number.isInteger(option) || option < 0 || option >= draw.options.length) return [400, 'Choose one of the three answers.'];
  draw.correct = draw.options[option] === draw.puzzle.solution;
  return [204];
}

export function settleNightCiphers(party) {
  if (!party.ciphers || party.cipherSettled) return;
  party.cipherSettled = true;
  for (const side of ['village', 'vampires']) {
    const cohort = [...party.cipherCohort].filter(key => faction(party, key) === side);
    const solved = cohort.filter(key => party.ciphers.get(key)?.correct).length;
    if (cohort.length && solved >= Math.ceil(cohort.length / 2)) {
      party.cipherBank[side] = Math.min(cap, party.cipherBank[side] + award);
    }
  }
}
