// Geography island and archipelago true/false, estimate and ordering facts.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `geo14i-${id}`,
    type,
    difficulty,
    prompt,
    answer: Array.isArray(answer) ? Object.freeze(answer) : answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    ...extra,
  });

const archipelago = 'https://education.nationalgeographic.org/resource/archipelago/';
const continent = 'https://education.nationalgeographic.org/resource/Continent/';
const japan = 'https://www.mofa.go.jp/territory/page1we_000006.html';

export const reviewedGeographyIslandsFormatsDecember14 = Object.freeze({
  geography: Object.freeze([
    reviewed('japan-smaller-islands-count', 'estimate', 3,
      'Approximately how many smaller islands does Japan have in addition to its four main islands?', 3000,
      archipelago,
      'National Geographic describes Japan as having more than 3,000 smaller islands beyond its four main islands.',
      { unit: 'islands', min: 1000, max: 10000, mayChange: true, factualScope: 'Approximate count of smaller Japanese islands' }),
    reviewed('japan-island-arc', 'boolean', 4,
      'Japan is an example of an island arc.', true, archipelago,
      'National Geographic identifies Japan as an island arc, a chain of islands formed by volcanic activity.',
      { factualScope: 'Geological classification of the Japanese archipelago' }),
    reviewed('japan-main-islands-north-to-south', 'order', 4,
      'Order Japan’s four main islands from north to south.',
      ['Hokkaido', 'Honshu', 'Shikoku', 'Kyushu'], japan,
      'The Japanese Ministry of Foreign Affairs identifies the four large islands; its official map places Hokkaido farthest north, followed by Honshu, Shikoku and Kyushu.',
      { sources: [japan, 'https://www.env.go.jp/content/000158608.pdf'], factualScope: 'Relative north-to-south position of the four main islands' }),
    reviewed('greenland-antarctica-only-ice-sheets', 'boolean', 6,
      'Greenland and Antarctica are the only places on Earth with ice sheets.', true, continent,
      'National Geographic explains that Greenland is the only place besides Antarctica that still has an ice sheet.',
      { factualScope: 'Present-day continental ice sheets' }),
    reviewed('hawaiian-chain-island-count', 'estimate', 6,
      'How many islands, reefs and atolls make up the Hawaiian island chain, according to National Geographic?', 137,
      archipelago,
      'National Geographic gives the Hawaiian island chain as 137 islands, reefs and atolls.',
      { unit: 'islands, reefs and atolls', min: 50, max: 250, factualScope: 'The full Hawaiian chain, not only the eight main islands' }),
    reviewed('finland-archipelago-sea-island-count', 'estimate', 6,
      'Approximately how many islands are found in Finland’s Archipelago Sea?', 50000,
      archipelago,
      'National Geographic describes Finland’s Archipelago Sea as containing more than 50,000 islands.',
      { unit: 'islands', min: 10000, max: 100000, mayChange: true, factualScope: 'Approximate island count in the Archipelago Sea' }),
  ]),
});
