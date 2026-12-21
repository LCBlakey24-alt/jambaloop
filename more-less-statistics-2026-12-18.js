// Original close calls based on dated observations. All source data stays on
// the server. See docs/MORE_LESS_STATISTICS_2026-12-18.md for the review.
const checked = '2026-12-18';
const wdi = (indicator, unit, measure, year = '2024') => ({
  indicator, unit, year, measure: 'World Bank, World Development Indicators, ' + measure,
  source: `https://api.worldbank.org/v2/country/all/indicator/${indicator}?date=${year}&format=json&per_page=400`
});

const series = {
  population: wdi('SP.POP.TOTL', 'people', 'total population'),
  density: wdi('EN.POP.DNST', 'people/km²', 'population per square kilometre of land'),
  farmland: wdi('AG.LND.AGRI.ZS', '%', 'agricultural land as a share of land area'),
  yield: wdi('AG.YLD.CREL.KG', 'kg/ha', 'cereal yield per hectare'),
  woodland: wdi('AG.LND.FRST.K2', 'km²', 'forest area in square kilometres'),
  internet: wdi('IT.NET.USER.ZS', '%', 'individuals using the internet as a share of the population', '2023'),
  land: wdi('AG.SRF.TOTL.K2', 'km²', 'surface area including inland waters'),
  forest: wdi('AG.LND.FRST.ZS', '%', 'forest area as a share of land area'),
  urban: wdi('SP.URB.TOTL.IN.ZS', '%', 'urban share of the population under national definitions'),
  life: wdi('SP.DYN.LE00.IN', 'years', 'life expectancy at birth, both sexes'),
  seniors: wdi('SP.POP.65UP.TO.ZS', '%', 'population share aged 65 and above'),
  children: wdi('SP.POP.0014.TO.ZS', '%', 'population share aged 0 to 14'),
  mobile: wdi('IT.CEL.SETS.P2', 'per 100', 'mobile cellular subscriptions per 100 people'),
  grain: wdi('AG.PRD.CREL.MT', 'tonnes', 'cereal production in metric tonnes'),
  tourism: {
    unit: 'visits', year: '2025', measure: 'ALVA member attractions, total visits',
    source: 'https://www.alva.org.uk/details.cfm?p=620'
  },
  racing: {
    unit: 'points', year: '2025', measure: 'Formula 1 final drivers’ standings, points',
    source: 'https://www.formula1.com/en/results/2025/drivers'
  }
};

// Keep the source precision in the evidence. Display at most one decimal
// place for estimates, preserving both the order and the gap in each pair.
function pair(metric, code, difficulty, direction, prompt, first, second) {
  const {indicator, unit, year, measure, source} = series[metric];
  const regularTopic = metric === 'seniors' || metric === 'children' ? 'age' : metric;
  const prefix = indicator ? 'wdi-' + metric : metric === 'tourism' ? 'alva' : 'f1';
  const options = [first, second].map(([label, raw]) => Object.freeze({label, value: Number(raw.toFixed(1))}));
  const evidence = `${measure} (${year}). ${first[0]} ${first[1]} and ${second[0]} ${second[1]} ${unit}.`;
  return Object.freeze({
    id: `${prefix}-${year}-${code}`, difficulty, direction, prompt, options: Object.freeze(options),
    unit, source, evidence, topic: regularTopic, regularTopic, ...(indicator && {indicator}),
    // The reference period is a complete calendar year, distinct from the source review.
    reviewedOn: checked, verifiedOn: checked, status: 'verified', mayChange: true, asOf: `${year}-12-31`
  });
}

export const comparisonsDecember18 = Object.freeze([
  pair('population', 'aus-npl', 3, 'more', 'Where did more people live in 2024?',
    ['Australia', 27194286], ['Nepal', 29651054]),
  pair('population', 'mex-jpn', 3, 'less', 'Which country had fewer residents in 2024?',
    ['Mexico', 130861007], ['Japan', 123975371]),
  pair('population', 'can-arg', 3, 'more', 'Which country had more residents in 2024?',
    ['Canada', 41262329], ['Argentina', 45696159]),
  pair('population', 'bra-nga', 3, 'less', 'Where did fewer people live in 2024?',
    ['Brazil', 211998573], ['Nigeria', 232679478]),
  pair('population', 'nzl-irl', 4, 'less', 'Which country had the smaller population in 2024?',
    ['New Zealand', 5290000], ['Ireland', 5395980]),
  pair('population', 'dnk-sgp', 4, 'more', 'Which country had the larger population in 2024?',
    ['Denmark', 5976992], ['Singapore', 6036860]),
  pair('population', 'swe-grc', 4, 'less', 'Which country had fewer residents in 2024?',
    ['Sweden', 10569709], ['Greece', 10374050]),
  pair('population', 'gbr-tha', 4, 'more', 'Where did more people live in 2024?',
    ['United Kingdom', 69281000], ['Thailand', 71668011]),

  pair('land', 'nzl-gbr', 3, 'more', 'Which had a larger total surface area in 2024?',
    ['New Zealand', 267710], ['United Kingdom', 243610]),
  pair('land', 'bra-aus', 3, 'less', 'Which had a smaller total surface area in 2024?',
    ['Brazil', 8510420], ['Australia', 7741220]),
  pair('land', 'ita-pol', 4, 'more', 'Which covered more km² in 2024, including inland water?',
    ['Italy', 302070], ['Poland', 313940]),
  pair('land', 'chl-tur', 4, 'less', 'Which covered fewer km² in 2024, including inland water?',
    ['Chile', 756556.4], ['Türkiye', 785350]),

  pair('forest', 'gbr-irl', 3, 'less', 'Which had a lower percentage of forested land in 2024?',
    ['United Kingdom', 13.4972926052991], ['Ireland', 11.9747423428654]),
  pair('forest', 'can-nzl', 3, 'more', 'Where did forest cover a larger share of land in 2024?',
    ['Canada', 41.9662373274773], ['New Zealand', 38.8723557783601]),
  pair('forest', 'swe-fin', 4, 'more', 'Which had a higher percentage of forested land in 2024?',
    ['Sweden', 68.5884057259312], ['Finland', 74.1546052631579]),
  pair('forest', 'kor-jpn', 4, 'less', 'Where did forest cover a smaller share of land in 2024?',
    ['South Korea', 64.3739754098361], ['Japan', 68.3407407407407]),

  pair('urban', 'can-bra', 3, 'more', 'Where did a larger share live in urban areas in 2024?',
    ['Canada', 82.7002565766633], ['Brazil', 87.8958549533146]),
  pair('urban', 'fra-usa', 4, 'less', 'Where did a smaller share live in urban areas in 2024?',
    ['France', 78.7999750964116], ['United States', 80.1247798047184]),
  pair('life', 'usa-gbr', 3, 'less', 'Where was life expectancy at birth lower in 2024?',
    ['United States', 78.890243902439], ['United Kingdom', 81.3868536585366]),
  pair('life', 'jpn-nor', 4, 'more', 'Where was life expectancy at birth higher in 2024?',
    ['Japan', 84.0363414634146], ['Norway', 83.1609756097561]),
  pair('seniors', 'deu-swe', 3, 'less', 'Where was the share of people aged 65+ lower in 2024?',
    ['Germany', 23.1955871731941], ['Sweden', 20.7467682423653]),
  pair('children', 'fra-can', 4, 'more', 'Which had a higher percentage of under-15s in 2024?',
    ['France', 16.5051210259256], ['Canada', 15.1113205709867]),
  pair('mobile', 'gbr-ita', 3, 'less', 'Which had fewer mobile subscriptions per 100 people in 2024?',
    ['United Kingdom', 122.88721695239], ['Italy', 132.575141676252]),
  pair('mobile', 'nor-irl', 4, 'more', 'Which had more mobile subscriptions per 100 people in 2024?',
    ['Norway', 109.348606513576], ['Ireland', 112.638817343502]),
  pair('grain', 'esp-gbr', 3, 'more', 'Which grew more tonnes of cereal crops in 2024?',
    ['Spain', 20862990], ['United Kingdom', 19441252]),
  pair('grain', 'fra-aus', 4, 'less', 'Which grew fewer tonnes of cereal crops in 2024?',
    ['France', 53553470], ['Australia', 52350446.71]),

  pair('tourism', 'tower-science', 3, 'more', 'Which London attraction logged more visits in 2025?',
    ['Tower of London', 2817852], ['Science Museum', 2640417]),
  pair('tourism', 'kew-edinburgh', 3, 'less', 'Which UK attraction logged fewer visits in 2025?',
    ['Kew Gardens', 2250355], ['Edinburgh Castle', 2044963]),
  pair('tourism', 'zoo-tate', 3, 'more', 'Which London attraction logged more visits in 2025?',
    ['London Zoo', 1213187], ['Tate Britain', 1149325]),
  pair('tourism', 'windsor-stonehenge', 4, 'less', 'Which landmark logged fewer visits in 2025?',
    ['Windsor Castle', 1259964], ['Stonehenge', 1253397]),
  pair('tourism', 'titanic-bridge', 4, 'more', 'Which UK attraction logged more visits in 2025?',
    ['Titanic Belfast', 953554], ['Tower Bridge', 913247]),
  pair('tourism', 'pauls-library', 4, 'less', 'Which London landmark logged fewer visits in 2025?',
    ['St Paul’s Cathedral', 1469897], ['British Library', 1398646]),

  pair('racing', 'hamilton-antonelli', 3, 'more', 'Who scored more points in the 2025 F1 season?',
    ['Lewis Hamilton', 156], ['Kimi Antonelli', 150]),
  pair('racing', 'alonso-sainz', 3, 'less', 'Who scored fewer points in the 2025 F1 season?',
    ['Fernando Alonso', 56], ['Carlos Sainz', 64]),
  pair('racing', 'bearman-lawson', 4, 'more', 'Who scored more points in the 2025 F1 season?',
    ['Oliver Bearman', 41], ['Liam Lawson', 38]),
  pair('racing', 'verstappen-piastri', 4, 'less', 'Who scored fewer points in the 2025 F1 season?',
    ['Max Verstappen', 421], ['Oscar Piastri', 410])
]);

// Extra round of checked pairs. The internet series uses a different year.
export const worldCloseCalls = Object.freeze([
  pair('population', 'esp-col', 3, 'more', 'Which country had more residents in 2024?',
    ['Spain', 48873996], ['Colombia', 52886363]),
  pair('population', 'bel-cze', 3, 'less', 'Which country had fewer residents in 2024?',
    ['Belgium', 11850296], ['Czechia', 10905028]),
  pair('population', 'che-aut', 4, 'more', 'Which country had more residents in 2024?',
    ['Switzerland', 9006644], ['Austria', 9177982]),
  pair('population', 'rou-nld', 4, 'less', 'Which country had fewer residents in 2024?',
    ['Romania', 19055364], ['Netherlands', 17993485]),

  pair('density', 'aus-isl', 3, 'more', 'Which had more people per km² of land in 2024?',
    ['Australia', 3.53710598992988], ['Iceland', 3.83324407418427]),
  pair('density', 'nzl-fin', 3, 'less', 'Which had fewer people per km² of land in 2024?',
    ['New Zealand', 20.0903877558771], ['Finland', 18.4865493421053]),
  pair('density', 'deu-che', 4, 'more', 'Which had more people per km² of land in 2024?',
    ['Germany', 239.008078871305], ['Switzerland', 227.960727549208]),
  pair('density', 'vnm-jpn', 4, 'less', 'Which had fewer people per km² of land in 2024?',
    ['Vietnam', 322.202750862237], ['Japan', 340.124474622771]),

  pair('farmland', 'gbr-irl', 3, 'more', 'Where was a larger share of land agricultural in 2024?',
    ['United Kingdom', 69.2119146033977], ['Ireland', 65.1473363332849]),
  pair('farmland', 'esp-fra', 3, 'less', 'Where was a smaller share of land agricultural in 2024?',
    ['Spain', 49.2979367148308], ['France', 52.7739957324427]),
  pair('farmland', 'arg-bra', 4, 'more', 'Where was a larger share of land agricultural in 2024?',
    ['Argentina', 29.5243695851558], ['Brazil', 28.3664427731529]),
  pair('farmland', 'chn-ita', 4, 'less', 'Where was a smaller share of land agricultural in 2024?',
    ['China', 41.7356450271138], ['Italy', 43.6275192749899]),

  pair('yield', 'nzl-usa', 3, 'more', 'Which had the higher cereal yield per hectare in 2024?',
    ['New Zealand', 9101.9], ['United States', 8413.5]),
  pair('yield', 'ita-swe', 3, 'less', 'Which had the lower cereal yield per hectare in 2024?',
    ['Italy', 4981.8], ['Sweden', 5242.3]),
  pair('yield', 'jpn-chn', 4, 'more', 'Which had the higher cereal yield per hectare in 2024?',
    ['Japan', 6247.7], ['China', 6494.7]),
  pair('yield', 'gbr-fra', 4, 'less', 'Which had the lower cereal yield per hectare in 2024?',
    ['United Kingdom', 6558.2], ['France', 6280.8]),

  pair('woodland', 'jpn-swe', 3, 'more', 'Which country had more square kilometres of forest in 2024?',
    ['Japan', 249102], ['Sweden', 279340]),
  pair('woodland', 'nor-deu', 3, 'less', 'Which country had fewer square kilometres of forest in 2024?',
    ['Norway', 121110.7], ['Germany', 114766]),
  pair('woodland', 'chl-fra', 4, 'more', 'Which country had more square kilometres of forest in 2024?',
    ['Chile', 181667.8], ['France', 177056]),
  pair('woodland', 'gbr-prt', 4, 'less', 'Which country had fewer square kilometres of forest in 2024?',
    ['United Kingdom', 32654], ['Portugal', 33569.8]),

  pair('internet', 'idn-ind', 3, 'more', 'Where did a larger share of people use the internet in 2023?',
    ['Indonesia', 69.20836554], ['India', 60.25230026]),
  pair('internet', 'fra-can', 3, 'less', 'Where did a smaller share of people use the internet in 2023?',
    ['France', 86.83635789], ['Canada', 94.14530182]),
  pair('internet', 'aus-tha', 4, 'more', 'Where did a larger share of people use the internet in 2023?',
    ['Australia', 96.1160965], ['Thailand', 89.53525238]),
  pair('internet', 'bra-mex', 4, 'less', 'Where did a smaller share of people use the internet in 2023?',
    ['Brazil', 84.15060238], ['Mexico', 81.18318755]),
]);
