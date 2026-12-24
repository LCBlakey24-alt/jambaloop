import { reviewedDepthDecember10 } from './verified-depth-2026-12-10.js';
import { reviewedGeographyDecember14 } from './verified-geography-2026-12-14.js';
import { reviewedBooksDecember14 } from './verified-books-2026-12-14.js';
import { reviewedBooksExtraDecember14 } from './verified-books-extra-2026-12-14.js';
import { reviewedBooksThirdDecember14 } from './verified-books-third-2026-12-14.js';
import { reviewedBooksFourthDecember14 } from './verified-books-fourth-2026-12-14.js';
import { reviewedBooksFifthDecember14 } from './verified-books-fifth-2026-12-14.js';
import { reviewedBooksSixthDecember14 } from './verified-books-sixth-2026-12-14.js';
import { reviewedBooksSeventhDecember14 } from './verified-books-seventh-2026-12-14.js';
import { reviewedBooksFinalDecember14 } from './verified-books-final-2026-12-14.js';
import { reviewedMusicDecember14 } from './verified-music-2026-12-14.js';
import { reviewedMusicSecondDecember14 } from './verified-music-2-2026-12-14.js';
import { reviewedMusicThirdDecember14 } from './verified-music-3-2026-12-14.js';
import { reviewedMusicFourthDecember14 } from './verified-music-4-2026-12-14.js';
import { reviewedMusicFifthDecember14 } from './verified-music-5-2026-12-14.js';
import { reviewedMusicSixthDecember14 } from './verified-music-6-2026-12-14.js';
import { reviewedMusicSeventhDecember14 } from './verified-music-7-2026-12-14.js';
import { reviewedScienceDecember14 } from './verified-science-2026-12-14.js';
import { reviewedScienceSecondDecember14 } from './verified-science-2-2026-12-14.js';
import { reviewedScienceThirdDecember14 } from './verified-science-3-2026-12-14.js';
import { reviewedScienceFourthDecember14 } from './verified-science-4-2026-12-14.js';
import { reviewedAnimalsDecember16 } from './verified-animals-2026-12-16.js';
import { reviewedFieldNotes } from './verified-field-notes-2026-12-20.js';
import { reviewedNbaDecember16 } from './verified-nba-2026-12-16.js';
import { reviewedLadderDecember23 } from './verified-ladder-2026-12-23.js';
import { openTriviaDecember23 } from './open-trivia-2026-12-23.js';
import { freshQuestionsDecember23 } from './fresh-questions-2026-12-23.js';
import { verifiedNewsNovember29 } from './verified-news-2026-11-29.js';
import { reviewedArtGames } from './verified-art-games-2026-11-29.js';
import { verifiedNovember28 } from './verified-pack-2026-11-28.js';
import { reviewedChoicesNovember30 } from './verified-supply-2026-11-30.js';
import { reviewedChoiceDepth2 } from './verified-choice-2-2026-12-01.js';
import { reviewedChoicesDepthOne } from './verified-choice-1-2026-12-01.js';
import { reviewedChoicesSports } from './verified-choice-sports-2026-12-01.js';
import { reviewedSportsChoicesDecember1 } from './verified-sports-2026-12-01.js';
import { reviewedThinTopicsDecember8 } from './verified-thin-topics-2026-12-08.js';
import { reviewedThinTopicsDecember8B } from './verified-thin-topics-2026-12-08b.js';

// New authored multiple-choice questions: answer and distractors independently
// reviewed against the primary reference URL on the listed verification date.
// Historical bank entries in questions.js are NOT covered by this status.
const catalogue = {
  "space": [
    {
      "id": "largest-solar-system-moon-ganymede",
      "difficulty": 5,
      "mayChange": false,
      "evidence": "NASA identifies Ganymede as the largest moon in the solar system.",
      "prompt": "Which moon is the largest in our solar system?",
      "answer": "Ganymede",
      "distractors": [
        "Titan",
        "Europa",
        "Callisto"
      ],
      "source": "https://science.nasa.gov/jupiter/jupiter-facts/",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    },
    {
      "id": "venus-hottest-terrestrial-surface",
      "difficulty": 2,
      "mayChange": false,
      "prompt": "Which planet has the hottest surface in our solar system?",
      "answer": "Venus",
      "distractors": [
        "Mercury",
        "Earth",
        "Mars"
      ],
      "source": "https://science.nasa.gov/venus/venus-facts/",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "NASA identifies Venus as the hottest planet, hotter than Mercury despite its greater distance from the Sun. All four choices have solid surfaces."
    },
    {
      "id": "moonless-planet-pair",
      "difficulty": 4,
      "mayChange": false,
      "evidence": "NASA names Mercury and Venus as the only planets without natural moons. Each alternative includes Earth or Mars.",
      "prompt": "Which pair of planets have no natural moons?",
      "answer": "Mercury and Venus",
      "distractors": [
        "Earth and Mars",
        "Venus and Mars",
        "Mercury and Earth"
      ],
      "source": "https://science.nasa.gov/solar-system/solar-system-facts/",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    },
    {
      "id": "saturn-lowest-planet-density",
      "difficulty": 4,
      "mayChange": false,
      "prompt": "Which planet is least dense?",
      "answer": "Saturn",
      "distractors": [
        "Jupiter",
        "Uranus",
        "Neptune"
      ],
      "source": "https://science.nasa.gov/mission/cassini/faq/",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "The Cassini FAQ identifies Saturn as the least dense of the Solar System planets. All four choices are giant planets."
    },
    {
      "id": "seventh-planet-uranus",
      "difficulty": 4,
      "mayChange": false,
      "evidence": "NASA places Uranus seventh in order of distance from the Sun.",
      "prompt": "Which planet is the seventh from the Sun?",
      "answer": "Uranus",
      "distractors": [
        "Neptune",
        "Saturn",
        "Jupiter"
      ],
      "source": "https://science.nasa.gov/uranus/facts/",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    },
    {
      "id": "solar-system-formation-age",
      "difficulty": 4,
      "mayChange": false,
      "prompt": "Approximately how long ago did the solar system form?",
      "answer": "4.6 billion years ago",
      "distractors": [
        "3.8 billion years ago",
        "5.4 billion years ago",
        "6.2 billion years ago"
      ],
      "source": "https://science.nasa.gov/solar-system/solar-system-facts/",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "NASA dates formation to about 4.6 billion years ago. All four options use the same units and precision."
    },
    {
      "id": "jupiter-roman-name",
      "difficulty": 4,
      "mayChange": false,
      "evidence": "NASA identifies Jupiter as the king of the gods in Roman mythology.",
      "prompt": "Jupiter is named after which figure in Roman mythology?",
      "answer": "The king of the gods",
      "distractors": [
        "The god of the sea",
        "The god of war",
        "The messenger of the gods"
      ],
      "source": "https://science.nasa.gov/jupiter/jupiter-facts/",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    },
    {
      "id": "venus-rotation-longer-than-orbit",
      "difficulty": 5,
      "mayChange": false,
      "evidence": "NASA gives Venus a rotation period of 243 Earth days and an orbital period of 225 Earth days.",
      "prompt": "Which of these planets spins so slowly that one full rotation takes longer than its year?",
      "answer": "Venus",
      "distractors": [
        "Earth",
        "Neptune",
        "Jupiter"
      ],
      "source": "https://science.nasa.gov/venus/venus-facts/",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    }
  ],
  "history": [
    {
      "id": "yellowstone-establishment-year",
      "difficulty": 5,
      "mayChange": false,
      "prompt": "In what year was Yellowstone National Park established?",
      "answer": "1872",
      "distractors": [
        "1868",
        "1876",
        "1880"
      ],
      "source": "https://www.nps.gov/articles/000/president-grant-and-the-yellowstone-national-park-protection-act.htm",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "The National Park Service dates the establishing Act to March 1, 1872. The alternative years bracket the same period."
    },
    {
      "id": "yellowstone-establishing-president",
      "difficulty": 4,
      "mayChange": false,
      "prompt": "Which US president signed the law establishing Yellowstone National Park?",
      "answer": "Ulysses S. Grant",
      "distractors": [
        "Andrew Johnson",
        "Rutherford B. Hayes",
        "Chester A. Arthur"
      ],
      "source": "https://www.nps.gov/articles/000/president-grant-and-the-yellowstone-national-park-protection-act.htm",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "The National Park Service identifies Ulysses S. Grant as the president who signed the Act on March 1, 1872."
    }
  ],
  "geography": [
    {
      "id": "greenwich-meridian-zero-longitude",
      "difficulty": 3,
      "mayChange": false,
      "evidence": "Royal Museums Greenwich places the historic Greenwich meridian at zero degrees longitude.",
      "prompt": "What longitude is assigned to the historic Greenwich meridian?",
      "answer": "0 degrees",
      "distractors": [
        "90 degrees east",
        "180 degrees",
        "45 degrees west"
      ],
      "source": "https://www.rmg.co.uk/stories/time/what-longitude",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    },
    {
      "id": "longitude-east-west-directions",
      "difficulty": 2,
      "mayChange": false,
      "evidence": "Royal Museums Greenwich defines longitude as the angular distance east or west of the reference meridian.",
      "prompt": "Longitude describes how far a place is in which directions?",
      "answer": "East or west",
      "distractors": [
        "North or south",
        "Up or down",
        "Clockwise or anticlockwise"
      ],
      "source": "https://www.rmg.co.uk/stories/time/what-longitude",
      "verifiedOn": "2026-11-29",
      "status": "verified"
    }
  ],
  "science": [
    {
      "id": "freshwater-in-ice-share",
      "difficulty": 4,
      "mayChange": true,
      "prompt": "Roughly how much of Earth's freshwater is stored in ice and glaciers?",
      "answer": "About 69%",
      "distractors": [
        "About 57%",
        "About 78%",
        "About 87%"
      ],
      "source": "https://www.usgs.gov/water-science-school/science/how-much-water-there-earth",
      "verifiedOn": "2026-11-28",
      "status": "verified",
      "evidence": "The USGS global water table gives 68.7% of freshwater for ice caps, glaciers and permanent snow, which rounds to 69%."
    }
  ]
};

for (const [category, entries] of Object.entries(verifiedNovember28)) {
  (catalogue[category] ??= []).push(...entries);
}
(catalogue.news ??= []).push(...verifiedNewsNovember29);
for (const [category, entries] of Object.entries(reviewedArtGames)) {
  (catalogue[category] ??= []).push(...entries.filter(entry => entry.type === 'choice'));
}
for (const [category, entries] of Object.entries(reviewedChoicesNovember30)) {
  (catalogue[category] ??= []).push(...entries);
}
// 1 December 2026, pack 2: source-verified choices only; derived maths rows join in questions.js.
for (const [category, entries] of Object.entries(reviewedChoiceDepth2)) {
  (catalogue[category] ??= []).push(...entries.filter(entry => entry.type === 'choice' && entry.status === 'verified'));
}
for (const [category, entries] of Object.entries(reviewedChoicesDepthOne)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedChoicesSports)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedSportsChoicesDecember1)) {
  (catalogue[category] ??= []).push(...entries);
}
// 8 December 2026: thin-topic depth pack, multiple choice only.
for (const [category, entries] of Object.entries(reviewedThinTopicsDecember8)) {
  (catalogue[category] ??= []).push(...entries);
}
// 8 December 2026, round two: art, games, general, space, maths, history, food
// and a broader entertainment set, multiple choice only.
for (const [category, entries] of Object.entries(reviewedThinTopicsDecember8B)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedDepthDecember10)) {
  (catalogue[category] ??= []).push(...entries.filter(entry => entry.type === 'choice'));
}
// 14 December 2026: source-checked Geography depth pack, balanced across six levels.
for (const [category, entries] of Object.entries(reviewedGeographyDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
// 14 December 2026: source-checked Books & Stories depth pack.
for (const [category, entries] of Object.entries(reviewedBooksDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksExtraDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksThirdDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksFourthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksFifthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksSixthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksSeventhDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedBooksFinalDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicSecondDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicThirdDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicFourthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicFifthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicSixthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedMusicSeventhDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedScienceDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedScienceSecondDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedScienceThirdDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
for (const [category, entries] of Object.entries(reviewedScienceFourthDecember14)) {
  (catalogue[category] ??= []).push(...entries);
}
// 16 December 2026: question bank batch 1 (issue #255), Animals and NBA. Their true/false
// and estimate rows join the bank through questions.js.
for (const [category, entries] of [reviewedAnimalsDecember16, reviewedNbaDecember16, reviewedLadderDecember23, openTriviaDecember23, freshQuestionsDecember23].flatMap(pack => Object.entries(pack))) {
  (catalogue[category] ??= []).push(...entries.filter(entry => entry.type === 'choice'));
}
for (const [category, entries] of Object.entries(reviewedFieldNotes)) {
  (catalogue[category] ??= []).push(...entries);
}
export const verifiedChoiceQuestions = Object.freeze(catalogue);

const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validSource(value) {
  try {
    return typeof value === 'string' && new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function questionAudit(questions = verifiedChoiceQuestions) {
  const errors = [];
  const prompts = new Set();
  const ids = new Set();
  for (const [category, rows] of Object.entries(questions)) {
    if (!category.trim() || !Array.isArray(rows)) {
      errors.push('Invalid category: ' + category);
      continue;
    }
    for (const [index, item] of rows.entries()) {
      if (typeof item?.prompt !== 'string' || !item.prompt.trim()) {
        errors.push(`Missing prompt: ${category} entry ${index + 1}`);
        continue;
      }
      const key = normalise(item.prompt);
      if (prompts.has(key)) errors.push('Duplicate prompt: ' + item.prompt);
      prompts.add(key);
      if (!key.endsWith('?')) errors.push('Missing question mark: ' + item.prompt);
      if (item.status !== 'verified' || !validSource(item.source) || !validDate(item.verifiedOn)) {
        errors.push('Unverified: ' + item.prompt);
      }
      const options = [item.answer, ...(Array.isArray(item.distractors) ? item.distractors : [])];
      if (options.length !== 4 || options.some(option => typeof option !== 'string' || !option.trim())
        || new Set(options.map(normalise)).size !== 4) {
        errors.push('Invalid answer options: ' + item.prompt);
      }
      // Earlier verified rows may predate editorial IDs and evidence notes.
      // Rows with any of the extended metadata must have a complete record.
      if (['id', 'difficulty', 'mayChange', 'evidence'].some(field => field in item)) {
        if (typeof item.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)
          || !Number.isInteger(item.difficulty) || item.difficulty < 1 || item.difficulty > 6
          || typeof item.mayChange !== 'boolean' || typeof item.evidence !== 'string' || !item.evidence.trim()) {
          errors.push('Incomplete review record: ' + item.prompt);
        }
        if (ids.has(item.id)) errors.push('Duplicate question ID: ' + item.id);
        ids.add(item.id);
      }
    }
  }
  return errors;
}
