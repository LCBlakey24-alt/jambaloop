// Dated comparisons for Regular and Medium. Source rows and scope are in
// docs/MORE_LESS_CULTURE_2026-12-20.md. No external lookup during a game.
const checked = '2026-12-20';
const streaming = {
  topic: 'streaming', asOf: '2025-06-30', unit: 'views',
  source: 'https://about.netflix.com/en/news/what-we-watched-the-first-half-of-2025',
};
const names = {
  topic: 'names', asOf: '2025-12-31', unit: 'births',
  source: 'https://www.ssa.gov/oact/babynames/names.zip',
};
function worldBank(indicator, year, unit, measure) {
  return {
    indicator, asOf: year + '-12-31', unit, measure: 'World Bank, ' + measure,
    source: `https://api.worldbank.org/v2/country/all/indicator/${indicator}?date=${year}&format=json&per_page=400`
  };
}

const series = {
  films: {...streaming, measure: 'Netflix What We Watched, Movies, January–June 2025'},
  shows: {...streaming, measure: 'Netflix What We Watched, Shows, January–June 2025'},
  girls: {...names, measure: 'US Social Security, national baby names, 2025 births, female'},
  boys: {...names, measure: 'US Social Security, national baby names, 2025 births, male'},
  cities: {
    asOf: '2024-07-01', unit: 'people', measure: 'US Census Bureau, Vintage 2024 city population estimates for 1 July 2024',
    source: 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv',
  },
  alva: {
    topic: 'tourism', asOf: '2025-12-31', unit: 'visits', measure: 'ALVA member attractions, total visits in 2025',
    source: 'https://www.alva.org.uk/details.cfm?p=620'
  },
  rail: worldBank('IS.RRS.TOTL.KM', 2021, 'km', 'rail lines in route kilometres, 2021'),
  power: worldBank('EG.ELC.RNEW.ZS', 2021, '%', 'renewable share of total electricity output, 2021'),
  air: worldBank('IS.AIR.PSGR', 2023, 'passengers', 'air passengers carried by country of airline registration, 2023')
};

function pair(metric, key, difficulty, direction, prompt, a, b) {
  const {topic = metric, asOf, unit, measure, source, indicator} = series[metric];
  const options = [a, b].map(([label, raw]) => Object.freeze({label, value: Number(raw.toFixed(1))}));
  return Object.freeze({
    id: `${metric}-${asOf.slice(0, 4)}-${key}`, topic, regularTopic: topic, difficulty, direction, prompt,
    options: Object.freeze(options), unit, source, ...(indicator && {indicator}),
    evidence: `${measure}. ${a[0]} ${a[1]} and ${b[0]} ${b[1]} ${unit}.`,
    asOf, reviewedOn: checked, verifiedOn: checked, status: 'verified', mayChange: true,
  });
}

export const cultureCloseCalls = Object.freeze([
  pair('films', 'straw-list', 3, 'more', 'Which film got more Netflix views from January to June 2025?',
    ['STRAW', 102900000], ['The Life List', 95500000]),
  pair('films', 'despicable-minions', 3, 'less', 'Which film had fewer Netflix views in the first half of 2025?',
    ['Despicable Me 3', 49100000], ['Minions', 54100000]),
  pair('films', 'plankton-boss', 3, 'more', 'Which animated film got more Netflix views in the first half of 2025?',
    ['Plankton: The Movie', 50600000], ['The Boss Baby', 55200000]),
  pair('films', 'sing-croods', 3, 'less', 'Which film had fewer Netflix views from January to June 2025?',
    ['Sing (2016)', 41100000], ['The Croods', 38200000]),
  pair('films', 'mario-venom', 4, 'more', 'Which film logged more Netflix views in the first half of 2025?',
    ['The Super Mario Bros. Movie', 38900000], ['Venom: The Last Dance', 39600000]),
  pair('films', 'patrol-bee', 4, 'less', 'Which animated film had fewer Netflix views in the first half of 2025?',
    ['PAW Patrol: The Mighty Movie', 34600000], ['Bee Movie', 33400000]),
  pair('films', 'boots-uncharted', 4, 'more', 'Which film had more Netflix views from January to June 2025?',
    ['Puss in Boots: The Last Wish', 28000000], ['Uncharted (2022)', 27600000]),
  pair('films', 'shrek-despicable', 4, 'less', 'Which sequel logged fewer Netflix views in the first half of 2025?',
    ['Shrek 2', 44500000], ['Despicable Me 2', 45900000]),

  pair('shows', 'ginny-night', 3, 'less', 'Which season had fewer Netflix views from January to June 2025?',
    ['Ginny & Georgia S3', 48100000], ['The Night Agent S2', 53200000]),
  pair('shows', 'mirror-residence', 3, 'more', 'Which season got more Netflix views in the first half of 2025?',
    ['Black Mirror S7', 30500000], ['The Residence S1', 33300000]),
  pair('shows', 'squid-running', 4, 'more', 'Which first season had more Netflix views from January to June 2025?',
    ['Squid Game', 42000000], ['Running Point', 41300000]),
  pair('shows', 'cobra-doves', 4, 'less', 'Which season had fewer Netflix views in the first half of 2025?',
    ['Cobra Kai S6', 18400000], ['Black Doves S1', 17700000]),

  pair('boys', 'oliver-theodore', 3, 'more', 'Which name appears more often in US Social Security data for boys born in 2025?',
    ['Oliver', 14939], ['Theodore', 13355]),
  pair('boys', 'james-elijah', 3, 'less', 'Which name was less common for boys born in 2025 in US Social Security records?',
    ['James', 11945], ['Elijah', 11111]),
  pair('boys', 'noah-liam', 4, 'more', 'Which name was more common for boys born in 2025 in US Social Security records?',
    ['Noah', 20358], ['Liam', 20818]),
  pair('boys', 'lucas-william', 4, 'less', 'Which name appears less often in US Social Security data for boys born in 2025?',
    ['Lucas', 10219], ['William', 10545]),
  pair('girls', 'mia-sophia', 3, 'less', 'Which name was less common for girls born in 2025 in US Social Security records?',
    ['Mia', 11078], ['Sophia', 12561]),
  pair('girls', 'aurora-violet', 3, 'more', 'Which name appears more often in US Social Security data for girls born in 2025?',
    ['Aurora', 7065], ['Violet', 7546]),
  pair('girls', 'charlotte-emma', 4, 'more', 'Which name was more common for girls born in 2025 in US Social Security records?',
    ['Charlotte', 13400], ['Emma', 12754]),
  pair('girls', 'chloe-luna', 4, 'less', 'Which name appears less often in US Social Security data for girls born in 2025?',
    ['Chloe', 6203], ['Luna', 6076]),

  pair('cities', 'houston-chicago', 3, 'more', 'In the 2024 US Census estimates, which had more residents within city limits?',
    ['Houston, TX', 2390125], ['Chicago, IL', 2721308]),
  pair('cities', 'phoenix-philadelphia', 3, 'less', 'In the 2024 US Census estimates, which had fewer residents within city limits?',
    ['Phoenix, AZ', 1673164], ['Philadelphia, PA', 1573916]),
  pair('cities', 'seattle-denver', 3, 'more', 'In the 2024 US Census estimates, which had more residents within city limits?',
    ['Seattle, WA', 780995], ['Denver, CO', 729019]),
  pair('cities', 'miami-atlanta', 3, 'less', 'In the 2024 US Census estimates, which had fewer residents within city limits?',
    ['Miami, FL', 487014], ['Atlanta, GA', 520070]),
  pair('cities', 'austin-jacksonville', 4, 'less', 'In the 2024 US Census estimates, which had fewer residents within city limits?',
    ['Austin, TX', 993588], ['Jacksonville, FL', 1009833]),
  pair('cities', 'vegas-boston', 4, 'more', 'In the 2024 US Census estimates, which had more residents within city limits?',
    ['Las Vegas, NV', 678922], ['Boston, MA', 673458]),
  pair('cities', 'detroit-portland', 4, 'less', 'In the 2024 US Census estimates, which had fewer residents within city limits?',
    ['Detroit, MI', 645705], ['Portland, OR', 635749]),
  pair('cities', 'tampa-minneapolis', 4, 'more', 'In the 2024 US Census estimates, which had more residents within city limits?',
    ['Tampa, FL', 414547], ['Minneapolis, MN', 428579]),

  pair('alva', 'history-british', 3, 'more', 'Which London museum recorded more visits in 2025, according to ALVA?',
    ['Natural History Museum', 7116929], ['British Museum', 6440120]),
  pair('alva', 'national-tate', 3, 'less', 'Which London gallery recorded fewer visits in ALVA’s 2025 figures?',
    ['National Gallery', 4147544], ['Tate Modern', 4514266]),
  pair('alva', 'abbey-albert', 3, 'more', 'Which London landmark had more visits in 2025, according to ALVA?',
    ['Westminster Abbey', 1610182], ['Royal Albert Hall', 1719156]),
  pair('alva', 'ashmolean-blenheim', 3, 'less', 'Which UK attraction had fewer visits in 2025, according to ALVA?',
    ['Ashmolean Museum', 1072267], ['Blenheim Palace', 969323]),
  pair('alva', 'portrait-barbican', 4, 'more', 'Which London attraction recorded more visits in ALVA’s 2025 figures?',
    ['National Portrait Gallery', 1523447], ['Barbican Centre', 1587017]),
  pair('alva', 'greenwich-scotland', 4, 'less', 'Which entry had fewer total visits in ALVA’s 2025 UK attractions table?',
    ['Royal Museums Greenwich', 2364348], ['National Museum of Scotland', 2318305]),
  pair('alva', 'parliament-hampton', 4, 'more', 'Which site had more visits in 2025, according to ALVA?',
    ['UK Parliament', 823258], ['Hampton Court Palace', 782780]),
  pair('alva', 'whipsnade-liverpool', 4, 'less', 'Which UK attraction had fewer visits in 2025, according to ALVA?',
    ['Whipsnade Zoo', 923438], ['Museum of Liverpool', 949762]),

  pair('rail', 'zaf-pol', 3, 'more', 'Which country had more route kilometres of railway in 2021?',
    ['South Africa', 20953], ['Poland', 18620]),
  pair('rail', 'nor-bel', 3, 'less', 'Which country had fewer route kilometres of railway in 2021?',
    ['Norway', 3885], ['Belgium', 3612]),
  pair('rail', 'kaz-gbr', 4, 'more', 'Which country had a longer rail network by route length in 2021?',
    ['Kazakhstan', 16005.6], ['United Kingdom', 16178.56]),
  pair('rail', 'cze-swe', 4, 'less', 'Which country had a shorter rail network by route length in 2021?',
    ['Czechia', 9357], ['Sweden', 9714]),

  pair('power', 'esp-fin', 3, 'more', 'Which country generated a higher share of its electricity from renewables in 2021?',
    ['Spain', 47.0149136749395], ['Finland', 52.9302986606029]),
  pair('power', 'irl-ita', 3, 'less', 'Which country generated a lower share of its electricity from renewables in 2021?',
    ['Ireland', 37.1541775946047], ['Italy', 40.9735703240403]),
  pair('power', 'jpn-usa', 4, 'more', 'Which country got a larger share of its electricity generation from renewables in 2021?',
    ['Japan', 21.1013762201952], ['United States', 20.2733089261925]),
  pair('power', 'swe-prt', 4, 'less', 'Which country got a smaller share of its electricity generation from renewables in 2021?',
    ['Sweden', 67.3919370423404], ['Portugal', 64.9061770532965]),

  pair('air', 'can-deu', 3, 'less', 'Airlines registered in which country carried fewer passengers worldwide in 2023?',
    ['Canada', 88618000], ['Germany', 80199572]),
  pair('air', 'tha-sau', 3, 'more', 'Airlines registered in which country carried more passengers worldwide in 2023?',
    ['Thailand', 51920692], ['Saudi Arabia', 47979994]),
  pair('air', 'gbr-jpn', 4, 'less', 'Which country’s registered airlines carried fewer passengers worldwide in 2023?',
    ['United Kingdom', 118945920], ['Japan', 120305972]),
  pair('air', 'prt-grc', 4, 'more', 'Which country’s registered airlines carried more passengers worldwide in 2023?',
    ['Portugal', 18288977], ['Greece', 19090513]),
]);
