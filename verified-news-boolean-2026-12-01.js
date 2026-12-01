// Hard World News true/false questions (grades 5–6), added 1 December 2026 to
// fill the last thin category × format × band cell. Every statement names the
// year of a completed event, so its answer cannot change later. Each record
// names the page read on 1 December 2026; this per-record date does not claim a
// review of the whole library, and public/content-date.js is unchanged.
const reviewed = (id, difficulty, prompt, answer, source, evidence, factualScope) =>
  Object.freeze({id, type: 'boolean', difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false});

const news = [
  reviewed('news-dec1-world-cup-2026-final-shootout', 5,
    'The 2026 men’s FIFA World Cup final was decided by a penalty shoot-out.', false,
    'https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey',
    'FIFA: Spain beat Argentina 1–0; it was 0–0 after 90 minutes and Ferran Torres scored in the 106th minute of extra time.',
    'Completed 19 July 2026 final; extra time is not a shoot-out'),
  reviewed('news-dec1-ucl-2026-final-arsenal', 5,
    'Arsenal won the 2026 UEFA Champions League final in Budapest.', false,
    'https://www.uefa.com/uefachampionsleague/news/02a5-20c02e59f219-15e92acdc717-1000/',
    'UEFA: Paris Saint-Germain drew 1–1 with Arsenal at the Puskás Aréna on 30 May 2026 and won the shoot-out 4–3.',
    'Completed 2026 men’s final'),
  reviewed('news-dec1-stanley-cup-2026-carolina', 5,
    'The Carolina Hurricanes won the 2026 Stanley Cup.', true,
    'https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final',
    'NHL.com: Carolina beat the Vegas Golden Knights 4–2 in the Final, clinching with a 3–0 win in Game 6.',
    'Completed 2026 Stanley Cup Final'),
  reviewed('news-dec1-olympic-hockey-2026-canada', 5,
    'At the 2026 Winter Olympics, Canada beat the United States in the men’s ice hockey final.', false,
    'https://www.nhl.com/news/topic/olympics/united-states-canada-2026-olympics-gold-medal-game-recap-february-22-2026',
    'NHL.com: the United States beat Canada 2–1 in overtime on 22 February 2026; Jack Hughes scored after 1:41 of overtime.',
    'Milano Cortina 2026 men’s gold medal game'),
  reviewed('news-dec1-mercedes-2026-constructors-brazil', 6,
    'Mercedes clinched the 2026 Formula 1 constructors’ title at the São Paulo Grand Prix.', true,
    'https://www.aljazeera.com/sports/2026/11/9/lando-norris-wins-sao-palo-grand-prix-but-mercedes-seal-constructors-title',
    'Al Jazeera and Formula 1 report that Mercedes sealed its ninth constructors’ title at the São Paulo Grand Prix on 8 November 2026.',
    'The race at which the 2026 constructors’ title was decided'),
  reviewed('news-dec1-leo-xiv-first-us-pope', 5,
    'Pope Leo XIV, elected in 2025, is the first pope from the United States.', true,
    'https://www.vatican.va/content/leo-xiv/en/biography/documents/biografia_leone-xiv.html',
    'The Vatican biography: born in Chicago on 14 September 1955, elected on 8 May 2025, “the first Pope from the United States of America”.',
    'Papal election of May 2025'),
  reviewed('news-dec1-merz-first-ballot-2025', 6,
    'In May 2025, Friedrich Merz was elected German chancellor at the Bundestag’s first vote.', false,
    'https://www.aljazeera.com/news/2025/5/6/merz-fails-to-be-elected-germanys-chancellor-in-first-parliament-vote',
    'Al Jazeera: on 6 May 2025 Merz won 310 votes, six short of the 316 needed, in the first round; he was elected in a second vote later that day.',
    'Bundestag chancellor votes of 6 May 2025'),
  reviewed('news-dec1-eurovision-2025-austria', 5,
    'Austria won the 2025 Eurovision Song Contest.', true,
    'https://www.ebu.ch/news/2025/05/eurovision-song-contest-winner',
    'EBU: JJ won for Austria with “Wasted Love”, scoring 436 points at the 69th contest.',
    'Completed May 2025 contest'),
  reviewed('news-dec1-super-bowl-lx-patriots', 5,
    'The New England Patriots won Super Bowl LX in February 2026.', false,
    'https://africa.espn.com/nfl/story/_/id/47822193/2026-super-bowl-lx-patriots-seahawks-live-highlights-results',
    'ESPN and the Pro Football Reference box score record a 29–13 Seattle Seahawks win over New England on 8 February 2026.',
    'Super Bowl LX, played 8 February 2026'),
  reviewed('news-dec1-norway-2026-medal-table', 5,
    'Norway topped the medal table at the 2026 Winter Olympics.', true,
    'https://www.euronews.com/2026/02/23/norway-tops-the-medals-count-as-milan-cortina-olympics-close-in-verona-arena',
    'Euronews: Norway finished first with 18 gold and 41 medals in total; the United States were second.',
    'Final Milano Cortina 2026 medal table, ranked by golds'),
];

export const reviewedNewsBooleanDecember1 = {news};
