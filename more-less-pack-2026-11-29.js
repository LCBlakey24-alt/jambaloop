// Values on the reveal are transcribed in a single unit from the linked
// primary records. The first option is not necessarily the correct one.
const met = id => `https://www.metmuseum.org/art/collection/search/${id}`;
const uefa = year => `https://www.uefa.com/uefaeuro/history/seasons/${year}/`;
const ipc = games => `https://www.paralympic.org/${games}`;

function comparison(id, difficulty, direction, prompt, first, second, unit, source, evidence) {
  return {id, difficulty, direction, prompt, options: [first, second].map(([label, value]) => ({label, value})),
    unit, source, reviewedOn: '2026-11-29', evidence};
}

export const comparisonsNovember29 = [
  comparison('art-met-vangogh-width', 6, 'more', 'Which of these Van Gogh canvases at the Met is slightly wider?',
    ['Irises', 92.1], ['Wheat Field with Cypresses', 93.4], 'cm', [met(436528), met(436535)],
    'The Met lists 73.7 × 92.1 cm for its Irises and 73.2 × 93.4 cm for its Wheat Field with Cypresses. Both widths are the second dimension.'),
  comparison('art-met-bonheur-leutze-height', 4, 'less', 'Which of these paintings in the Met’s collection is shorter from top to bottom?',
    ['The Horse Fair', 244.5], ['Washington Crossing the Delaware', 378.5], 'cm', [met(435702), met(11417)],
    'The Met gives heights of 244.5 cm for the Bonheur and 378.5 cm for the Leutze in the first dimension of each canvas.'),
  comparison('paralympics-london-paris-sports', 4, 'more', 'Which Summer Paralympics included more different sports?',
    ['London 2012', 20], ['Paris 2024', 22], 'sports', [ipc('london-2012'), ipc('paris-2024')],
    'The IPC names 20 sports in its London review and 22 sports in the Paris FAQ. These are sports, not medal events.'),
  comparison('mens-euros-2016-2024-goals', 4, 'less', 'Which men’s UEFA EURO finals tournament saw fewer goals?',
    ['EURO 2016', 108], ['EURO 2024', 117], 'goals', [uefa(2016), uefa(2024)],
    'UEFA’s two tournament histories give the tournament totals as 108 and 117.'),
  comparison('f1-2024-piastri-sainz-points', 5, 'more', 'Who scored more points in the final 2024 Formula One drivers’ standings?',
    ['Oscar Piastri', 292], ['Carlos Sainz', 290], 'points', 'https://www.formula1.com/en/results/2024/drivers',
    'The official season table puts Piastri fourth on 292 and Sainz fifth on 290.'),
  comparison('eu-election-2024-turnout-france-ireland', 5, 'less', 'Which country had lower turnout in the 2024 European Parliament elections?',
    ['France', 51.49], ['Ireland', 50.65], '% turnout', 'https://results.elections.europa.eu/en/',
    'The final country turnout table records 51.49% for France and 50.65% for Ireland.'),
  comparison('venus-spin-and-orbit', 3, 'more', 'Which takes longer on Venus, measured in Earth days?',
    ['One full spin on its axis', 243], ['One orbit of the Sun', 225], 'Earth days', 'https://science.nasa.gov/venus/venus-facts/',
    'NASA gives the rounded sidereal rotation period as 243 Earth days and the year as 225. A solar day would be a different comparison.'),
  comparison('statue-liberty-hand-and-head', 5, 'less', 'Which measurement of the Statue of Liberty is shorter?',
    ['Length of her hand', 5], ['Chin to top of her head', 5.26], 'm', 'https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm',
    'The National Park Service metric table gives the hand length as 5.00 m and the chin-to-cranium distance as 5.26 m.'),
  comparison('sherman-canopy-ground-girth', 6, 'more', 'In the National Park Service measurements of the General Sherman tree, which is greater?',
    ['Average crown spread', 106.5], ['Trunk circumference at ground level', 102.6], 'ft', 'https://www.nps.gov/seki/learn/nature/sherman.htm',
    'The National Park Service tree description gives 106.5 and 102.6 feet respectively. The comparison uses those published measurements.'),
  comparison('osaka-expo-venus-orbit-days', 2, 'less', 'Which lasted fewer days: Expo 2025 in Osaka or a single orbit of Venus around the Sun?',
    ['Expo 2025 Osaka', 184], ['A year on Venus', 225], 'Earth days',
    ['https://www.expo2025.or.jp/en/overview/', 'https://science.nasa.gov/venus/venus-facts/'],
    'Expo’s organiser gives the event duration as 184 days. NASA gives Venus’s orbital period as approximately 225 Earth days.'),
];
