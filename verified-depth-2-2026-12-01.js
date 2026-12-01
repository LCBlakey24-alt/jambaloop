// Source-reviewed estimate and ordering questions that deepen the shared
// trivia cells to ten per band (depth batch 2: animals, space, language, maths,
// sports, football, NBA, NFL, NHL, F1, Olympics, Disney and superheroes).
// Each record names the page or rulebook read on 1 December 2026. Original
// calculations are marked as derived and carry their working. Rules and records
// that can change carry mayChange/asOf. Per-record review dates do not claim a
// review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);
const derived = derivation => ({status: 'derived', derivation});
const edition = {mayChange: true, asOf: '2026-12-01'};
const derivedEdition = derivation => ({...edition, ...derived(derivation)});

// Maths method references (OpenStax Contemporary Mathematics).
const openstax = slug => `https://openstax.org/books/contemporary-mathematics/pages/${slug}`;

export const reviewedDepth2December1 = {
  maths: [
    // Estimates, easy
    number('depth2-maths-eight-times-six', 1, 'What is 8 multiplied by 6?', 48, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 8 × 6 = 48.', 'Whole-number multiplication', derived('8 * 6 = 48')),
    number('depth2-maths-fifty-six-plus-thirty-seven', 1, 'What is 56 added to 37?', 93, '', 0, 200,
      openstax('3-2-the-integers'), 'Original calculation: 56 + 37 = 93.', 'Whole-number addition', derived('56 + 37 = 93')),
    number('depth2-maths-half-of-250', 2, 'What is half of 250?', 125, '', 0, 250,
      openstax('3-4-rational-numbers'), 'Original calculation: 250 ÷ 2 = 125.', 'Exact halving of a whole number', derived('250 / 2 = 125')),
    number('depth2-maths-egg-boxes', 2, 'A box holds 6 eggs. How many eggs are in 9 full boxes?', 54, 'eggs', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 9 boxes × 6 eggs = 54 eggs.', 'Full boxes only; whole eggs', derived('9 * 6 = 54')),
    number('depth2-maths-sixty-four-minus-twenty-nine', 2, 'What is 64 take away 29?', 35, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 64 − 29 = 35.', 'Whole-number subtraction', derived('64 - 29 = 35')),
    // Estimates, medium
    number('depth2-maths-fifteen-percent-of-240', 3, 'What is 15 percent of 240?', 36, '', 0, 240,
      openstax('6-1-understanding-percent'), 'OpenStax: part = percent × total, with the percent in decimal form; 0.15 × 240 = 36.', 'Exact percentage of a whole number', derived('0.15 * 240 = 36')),
    number('depth2-maths-252-divided-by-seven', 3, 'What is 252 divided by 7?', 36, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 7 × 36 = 252, so 252 ÷ 7 = 36.', 'Exact whole-number division', derived('252 / 7 = 36')),
    number('depth2-maths-thirteen-times-fourteen', 4, 'What is 13 multiplied by 14?', 182, '', 0, 400,
      openstax('3-2-the-integers'), 'Original calculation: 13 × 14 = 130 + 52 = 182.', 'Whole-number multiplication', derived('13 * 14 = 13 * 10 + 13 * 4 = 130 + 52 = 182')),
    number('depth2-maths-mean-of-four-scores', 4, 'What is the mean of 12, 15, 18 and 27?', 18, '', 0, 50,
      openstax('8-3-mean-median-and-mode'), 'OpenStax defines the mean as the sum of the values divided by how many there are: 72 ÷ 4 = 18.', 'Arithmetic mean of four whole numbers', derived('(12 + 15 + 18 + 27) / 4 = 72 / 4 = 18')),
    // Estimates, hard
    number('depth2-maths-fifteenth-fibonacci', 6, 'In the Fibonacci sequence that begins 1, 1, 2, 3, 5, what is the 15th term?', 610, '', 0, 2000,
      openstax('3-10-arithmetic-sequences'), 'OpenStax describes the Fibonacci sequence as starting 1 and 1, each later term being the sum of the previous two.', 'Terms counted from the first 1', derived('1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610')),
    number('depth2-maths-primes-below-fifty', 5, 'How many prime numbers are less than 50?', 15, 'primes', 0, 50,
      openstax('3-1-prime-and-composite-numbers'), 'Primes below 50: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47.', 'Positive primes; 1 is not prime', derived('count of {2,3,5,7,11,13,17,19,23,29,31,37,41,43,47} = 15')),
    number('depth2-maths-podium-arrangements', 6, 'Eight runners race. In how many different ways can gold, silver and bronze be awarded?', 336, 'ways', 0, 1000,
      openstax('7-2-permutations'), 'OpenStax Example 7.4: 8 possibilities for first, 7 for second and 6 for third gives 8 × 7 × 6.', 'No ties; each medal goes to a different runner', derived('8 * 7 * 6 = 336')),
    number('depth2-maths-square-root-1764', 5, 'What is the square root of 1,764?', 42, '', 0, 100,
      openstax('3-5-irrational-numbers'), 'Original calculation: 42 × 42 = 1,764.', 'Positive square root', derived('42^2 = 1764')),
    number('depth2-maths-rise-then-fall', 6, 'A £80 price rises by 25%, then the new price falls by 20%. What is the final price in pounds?', 80, 'pounds', 0, 200,
      openstax('6-1-understanding-percent'), 'Using part = percent × total: 80 × 1.25 = 100, then 100 − 20% of 100 = 80.', 'Each percentage applies to the price at that moment', derived('80 * 1.25 = 100; 100 * 0.8 = 80')),
    // Orders, easy
    order('depth2-maths-digit-swap-order', 1, 'Order these look-alike numbers from smallest to largest.', ['19', '91', '109', '190'],
      openstax('3-2-the-integers'), 'Two-digit numbers are smaller than three-digit numbers; 19 < 91 and 109 < 190.', 'Whole numbers', derived('19 < 91 < 109 < 190')),
    order('depth2-maths-addition-answers', 1, 'Order these additions by their answers, smallest first.', ['6 + 3', '5 + 5', '8 + 4', '7 + 7'],
      openstax('3-2-the-integers'), 'Original calculation: 9, 10, 12 and 14.', 'Whole-number sums', derived('9 < 10 < 12 < 14')),
    order('depth2-maths-subtraction-answers', 2, 'Order these subtractions by their answers, smallest first.', ['20 − 13', '15 − 7', '18 − 9', '30 − 19'],
      openstax('3-2-the-integers'), 'Original calculation: 7, 8, 9 and 11.', 'Whole-number differences', derived('7 < 8 < 9 < 11')),
    order('depth2-maths-money-amounts', 2, 'Order these amounts of money, smallest first.', ['£0.45', '£0.54', '£1.05', '£1.50'],
      openstax('3-4-rational-numbers'), 'Compare the pounds first, then the decimal places: 0.45, 0.54, 1.05 and 1.50.', 'Amounts in pounds written as decimals', derived('0.45 < 0.54 < 1.05 < 1.50')),
    order('depth2-maths-doubles-order', 2, 'Order these by their answers, smallest first.', ['Double 15', 'Double 18', 'Double 21', 'Double 25'],
      openstax('3-2-the-integers'), 'Doubling multiplies by two: 30, 36, 42 and 50.', 'Whole numbers', derived('30 < 36 < 42 < 50')),
    // Orders, medium
    order('depth2-maths-small-decimals', 3, 'Order these decimals from smallest to largest.', ['0.09', '0.2', '0.25', '0.3'],
      openstax('3-4-rational-numbers'), 'Written to two places: 0.09, 0.20, 0.25 and 0.30.', 'Exact decimals', derived('0.09 < 0.20 < 0.25 < 0.30')),
    order('depth2-maths-angle-sizes', 3, 'Order these angles by size, smallest first.', ['Half a right angle', 'Right angle', 'Straight angle', 'Full turn'],
      openstax('10-2-angles'), 'OpenStax: a right angle is 90°, a straight angle 180° and a full rotation 360°; half a right angle is 45°.', 'Angles in degrees', derived('45 < 90 < 180 < 360')),
    order('depth2-maths-mixed-operation-answers', 3, 'Order these calculations by their answers, smallest first.', ['100 ÷ 4', '3 × 9', '6²', '120 ÷ 3'],
      openstax('3-3-order-of-operations'), 'Original calculation: 25, 27, 36 and 40.', 'Exact whole-number answers', derived('25 < 27 < 36 < 40')),
    order('depth2-maths-negative-decimals', 4, 'Order these positive and negative decimals from smallest to largest.', ['−2.5', '−1.75', '−0.5', '0.25'],
      openstax('3-2-the-integers'), 'On a number line, the further left a negative number sits, the smaller it is.', 'Signed decimals', derived('-2.5 < -1.75 < -0.5 < 0.25')),
    order('depth2-maths-near-one-fractions', 4, 'Order these fractions, each one part short of a whole, from smallest to largest.', ['2/3', '3/4', '4/5', '5/6'],
      openstax('3-4-rational-numbers'), 'As decimals: 0.667, 0.75, 0.8 and 0.833.', 'Exact values', derived('0.666... < 0.75 < 0.8 < 0.833...')),
    // Orders, hard
    order('depth2-maths-small-value-mix', 5, 'Order these values from smallest to largest.', ['0.1²', '1/8', '15%', '0.2'],
      openstax('3-4-rational-numbers'), 'As decimals: 0.01, 0.125, 0.15 and 0.2.', 'Exact values', derived('0.01 < 0.125 < 0.15 < 0.2')),
    order('depth2-maths-root-fifty-mix', 6, 'Order these numbers, all greater than 7, from smallest to largest.', ['√50', '7.2', '22/3', '2³'],
      openstax('3-5-irrational-numbers'), '√50 ≈ 7.071, 22/3 ≈ 7.333 and 2³ = 8.', 'Exact values, not rounded', derived('7.071... < 7.2 < 7.333... < 8')),
    order('depth2-maths-near-125-order', 6, 'Order these by value, smallest first.', ['5!', '11²', '5³', '2⁷'],
      openstax('3-8-exponents'), 'Original calculation: 120, 121, 125 and 128.', 'Whole-number factorials and powers', derived('5! = 120 < 11^2 = 121 < 5^3 = 125 < 2^7 = 128')),
    order('depth2-maths-divisor-counts', 5, 'Order these numbers by how many whole-number divisors they have, fewest first.', ['13', '9', '8', '12'],
      openstax('3-1-prime-and-composite-numbers'), '13 has 2 divisors (1, 13); 9 has 3; 8 has 4; 12 has 6 (1, 2, 3, 4, 6, 12).', 'Positive divisors including 1 and the number', derived('2 < 3 < 4 < 6')),
    order('depth2-maths-probability-order', 5, 'Order these events by probability, least likely first.',
      ['Two dice total 12', 'One die shows 6', 'A card drawn from a full deck is a heart', 'One coin lands heads'],
      openstax('7-5-basic-concepts-of-probability'), 'Favourable over total outcomes: 1/36, 1/6, 13/52 = 1/4 and 1/2.', 'Fair dice and coin; standard 52-card deck without jokers', derived('1/36 < 1/6 < 1/4 < 1/2')),
  ],
};

for (const entries of Object.values(reviewedDepth2December1)) Object.freeze(entries);
Object.freeze(reviewedDepth2December1);
