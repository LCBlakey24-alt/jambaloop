// Primary sources read on 29 November 2026. Years refer to the event or
// ceremony, rather than the film release year or a mission's announcement.
const academy = year => `https://www.oscars.org/oscars/ceremonies/${year}`;
const nasa = mission => `https://science.nasa.gov/mission/${mission}/`;
const football = 'https://www.uefa.com/uefaeuro/history/news/028f-1b5e5c2b7b67-d5faab9be20b-1000--spain-2-1-england-late-oyarzabal-winner-earns-la-roja-reco/';
const paralympics = 'https://www.paralympic.org/paris-2024';
const expo = 'https://www.expo2025.or.jp/en/overview/';
const parliament = 'https://results.elections.europa.eu/en/';
const artemis = 'https://www.nasa.gov/mission/artemis-ii/';

function reviewed(id, difficulty, prompt, answer, distractors, source, evidence) {
  return { id, difficulty, prompt, answer, distractors, source, evidence,
    status: 'verified', verifiedOn: '2026-11-29', mayChange: false };
}

export const verifiedNewsNovember29 = [
  reviewed('news-euro-final-2024', 2, 'Which side beat England to win the men’s UEFA EURO 2024 final?', 'Spain',
    ['France', 'Italy', 'Portugal'], football, 'UEFA records Spain’s 2–1 final victory over England.'),
  reviewed('news-euro-winning-goal-2024', 5, 'Who scored Spain’s winning goal in the men’s EURO 2024 final?', 'Mikel Oyarzabal',
    ['Álvaro Morata', 'Lamine Yamal', 'Dani Olmo'], football, 'UEFA’s match report names Mikel Oyarzabal as the scorer of the winning goal four minutes from time.'),
  reviewed('news-paris-sitting-volleyball-2024', 5, 'Which nation won its eighth men’s sitting volleyball title at the 2024 Paralympics?', 'Iran',
    ['Brazil', 'Egypt', 'Germany'], paralympics, 'The organisers identify Iran as the winner of its eighth men’s sitting volleyball gold.'),
  reviewed('news-paris-bolaji-2024', 6, 'At Paris 2024, Mariam Eniola Bolaji became the first African player to win a Paralympic medal in which sport?', 'Badminton',
    ['Table tennis', 'Wheelchair tennis', 'Boccia'], paralympics, 'The IPC identifies Bolaji’s medal as Africa’s first in either Olympic or Paralympic badminton.'),
  reviewed('news-paris-wheelchair-basketball-2024', 4, 'Who beat the USA to retain the women’s wheelchair basketball title at Paris 2024?', 'The Netherlands',
    ['Germany', 'Canada', 'Great Britain'], paralympics, 'The IPC identifies the Dutch women as repeat champions after defeating the USA.'),
  reviewed('news-nato-31st-2023', 3, 'Which Nordic country became NATO’s 31st member in April 2023?', 'Finland',
    ['Sweden', 'Norway', 'Denmark'], 'https://www.nato.int/en/about-us/organization/nato-member-countries',
    'NATO dates Finland’s admission as its 31st member to 4 April 2023. Sweden became the 32nd member in 2024.'),
  reviewed('news-eu-turnout-2024', 4, 'Across the EU, roughly what share of eligible voters turned out for the 2024 European elections?', '51%',
    ['43%', '58%', '66%'], parliament, 'The European Parliament’s final results put total turnout at 50.74%, rounding to 51%.'),
  reviewed('news-eu-belgian-turnout-2024', 5, 'Which of these countries recorded turnout above 85% in the 2024 European elections?', 'Belgium',
    ['Germany', 'France', 'Austria'], parliament, 'The final results list Belgium at 89.01%, Germany at 64.74%, France at 51.49% and Austria at 56.25%.'),
  reviewed('news-osaka-expo-island-2025', 6, 'On which island was the Osaka World Expo held in 2025?', 'Yumeshima',
    ['Odaiba', 'Awaji', 'Naoshima'], expo, 'The official overview names Yumeshima in Osaka as the single venue.'),
  reviewed('news-osaka-expo-duration-2025', 3, 'Approximately how long did Expo 2025 in Osaka run?', 'Six months',
    ['Three months', 'Nine months', 'Twelve months'], expo, 'The organisers give 184 days from 13 April to 13 October 2025.'),
  reviewed('news-oscars-original-song-2023', 4, 'The song Naatu Naatu won an Oscar in 2023. Which film was it written for?', 'RRR',
    ['Pathaan', 'Baahubali: The Beginning', 'Dangal'], academy(2023), 'The Academy lists Naatu Naatu from RRR as the original song winner at its 95th ceremony.'),
  reviewed('news-oscars-yeoh-2023', 3, 'Who won the leading actress Oscar for Everything Everywhere All at Once in 2023?', 'Michelle Yeoh',
    ['Cate Blanchett', 'Ana de Armas', 'Michelle Williams'], academy(2023), 'The Academy lists Yeoh as the winner and all three alternatives as nominees.'),
  reviewed('news-oscars-animation-2024', 4, 'Which animated film won the feature animation Oscar at the 2024 ceremony?', 'The Boy and the Heron',
    ['Elemental', 'Nimona', 'Robot Dreams'], academy(2024), 'The 96th Academy Awards list the Studio Ghibli film as the winner and the other films as nominees.'),
  reviewed('news-oscars-international-2024', 5, 'Which country won the international feature Oscar with The Zone of Interest in 2024?', 'United Kingdom',
    ['Germany', 'Poland', 'France'], academy(2024), 'The Academy credits the UK with the international feature win, regardless of the film’s language or locations.'),
  reviewed('news-oscars-animation-2026', 2, 'Which animated feature won the Oscar at the 2026 Academy Awards?', 'KPop Demon Hunters',
    ['Elio', 'Arco', 'Zootopia 2'], academy(2026), 'The Academy lists KPop Demon Hunters as the animated feature winner at its 98th ceremony.'),
  reviewed('news-oscars-buckley-2026', 3, 'At the 2026 Oscars, Jessie Buckley won the leading actress award for which film?', 'Hamnet',
    ['Bugonia', 'Sentimental Value', 'Song Sung Blue'], academy(2026), 'The Academy lists Buckley with Hamnet and identifies different lead nominees for each alternative.'),
  reviewed('news-bennu-delivery-2023', 4, 'The OSIRIS-REx capsule delivered material from which asteroid to Earth in September 2023?', 'Bennu',
    ['Ryugu', 'Eros', 'Vesta'], nasa('osiris-rex'), 'NASA’s mission account identifies Bennu as the source of the grains delivered on 24 September 2023.'),
  reviewed('news-bennu-capsule-state-2023', 5, 'In which US state did the OSIRIS-REx asteroid sample capsule land in 2023?', 'Utah',
    ['Arizona', 'Nevada', 'New Mexico'], nasa('osiris-rex'), 'NASA identifies the Utah Test and Training Range as the capsule’s parachute landing site.'),
  reviewed('news-psyche-target-2023', 3, 'What kind of object did NASA launch the Psyche spacecraft to study in October 2023?', 'A metal-rich asteroid',
    ['An icy comet', 'A dwarf planet', 'A volcanic moon'], nasa('psyche'), 'NASA identifies the mission target as a metal-rich asteroid bearing the same name.'),
  reviewed('news-juice-agency-2023', 4, 'Which agency led the JUICE mission to Jupiter that launched in April 2023?', 'European Space Agency',
    ['NASA', 'Japan Aerospace Exploration Agency', 'Indian Space Research Organisation'], nasa('juice'),
    'NASA identifies JUICE as an ESA-led mission and distinguishes NASA’s participation from mission leadership.'),
  reviewed('news-juice-moons-2023', 6, 'Which moon joined Callisto and Europa on the target list for the JUICE mission launched in 2023?', 'Ganymede',
    ['Io', 'Triton', 'Enceladus'], nasa('juice'), 'The mission’s three named target moons are Ganymede, Callisto and Europa.'),
  reviewed('news-clipper-rocket-2024', 5, 'Which rocket launched Europa Clipper in October 2024?', 'Falcon Heavy',
    ['Atlas V', 'Ariane 6', 'Falcon 9'], nasa('europa-clipper'), 'NASA identifies the launcher as a SpaceX Falcon Heavy on 14 October 2024.'),
  reviewed('news-clipper-flyby-2025', 5, 'Which planet did Europa Clipper fly past in 2025 on its way to Jupiter?', 'Mars',
    ['Earth', 'Venus', 'Mercury'], nasa('europa-clipper'), 'NASA distinguishes the 2025 Mars flyby from the later Earth flyby.'),
  reviewed('news-starliner-crew-2024', 3, 'Which spacecraft carried Suni Williams and Butch Wilmore to the International Space Station in June 2024?', 'Starliner',
    ['Crew Dragon', 'Soyuz', 'Orion'], 'https://www.nasa.gov/mission/boeing-crewflighttest/',
    'NASA identifies both astronauts as the crew on Boeing Starliner’s first crewed flight to the station.'),
  reviewed('news-artemis-ii-destination-2026', 1, 'Which body did the Artemis II astronauts fly around in April 2026?', 'The Moon',
    ['Mars', 'Venus', 'Mercury'], artemis, 'NASA identifies Artemis II as a crewed lunar flyby launched on 1 April 2026.'),
  reviewed('news-artemis-ii-canadian-2026', 5, 'Which member of the April 2026 Artemis II crew represented the Canadian Space Agency?', 'Jeremy Hansen',
    ['Victor Glover', 'Reid Wiseman', 'Christina Koch'], artemis, 'NASA lists Hansen as the CSA astronaut and all three other crew members as NASA astronauts.'),
];
