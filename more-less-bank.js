import { cultureCloseCalls } from './more-less-culture-2026-12-20.js';
import { comparisonsDecember18, worldCloseCalls } from './more-less-statistics-2026-12-18.js';
import { comparisonsNovember29 } from './more-less-pack-2026-11-29.js';
import { comparisonsEasyNovember29 } from './more-less-pack-easy-2026-11-29.js';
import { comparisonsNovember30 } from './more-less-reviewed-2026-11-30.js';
import { comparisonsDecember06 } from './more-less-depth-2026-12-06.js';
// The values are published approximations, not live statistics. Question wording
// names the measurement and source where definitions can affect the comparison.
const nasa = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
const usgsRivers = 'https://www.usgs.gov/water-science-school/science/rivers-world-worlds-longest-rivers';
const atomicNumbers = 'https://physics.nist.gov/PhysRefData/Handbook/atomic_number.htm';
const riverSources = 'https://www2.census.gov/library/publications/2010/compendia/statab/129ed/tables/geo.pdf';
const newRiver = 'https://www.nps.gov/places/new-river-gorge-bridge.htm';
const brooklynRegister = 'https://npgallery.nps.gov/GetAsset/763eefb2-3e0e-44e3-be5e-c7bdd9608e7b/';
const brooklynDot = 'https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml';
const nistUnits = 'https://www.nist.gov/system/files/documents/2025/12/30/appc-26-HB44-20251222.pdf';
const reviewed = '2026-11-29';

export const authoredComparisons = [
  {id:'planet-day-earth-mars', difficulty:3, direction:'less', prompt:'Which planet has the shorter solar day?', options:[{label:'Earth',value:24},{label:'Mars',value:24.7}], unit:'hours', source:nasa, reviewedOn:reviewed},
  {id:'planet-day-jupiter-saturn', difficulty:5, direction:'more', prompt:'Which planet has the longer solar day?', options:[{label:'Jupiter',value:9.9},{label:'Saturn',value:10.7}], unit:'hours', source:nasa, reviewedOn:reviewed},
  {id:'planet-width-earth-venus', difficulty:3, direction:'more', prompt:'Which planet has the larger equatorial diameter?', options:[{label:'Earth',value:12756},{label:'Venus',value:12104}], unit:'km', source:nasa, reviewedOn:reviewed},
  {id:'planet-width-uranus-neptune', difficulty:5, direction:'less', prompt:'Which planet has the smaller equatorial diameter?', options:[{label:'Uranus',value:51118},{label:'Neptune',value:49528}], unit:'km', source:nasa, reviewedOn:reviewed},
  {id:'planet-orbit-earth-venus', difficulty:3, direction:'more', prompt:'Which planet takes longer to orbit the Sun?', options:[{label:'Venus',value:224.7},{label:'Earth',value:365.2}], unit:'Earth days', source:nasa, reviewedOn:reviewed},
  {id:'river-arkansas-ohio', difficulty:5, direction:'less', prompt:'Which river system has the shorter USGS source-to-mouth length?', options:[{label:'Arkansas River',value:1469},{label:'Ohio via the Allegheny',value:1310}], unit:'miles', source:[usgsRivers,riverSources], reviewedOn:reviewed},
  {id:'river-arkansas-colorado', difficulty:5, direction:'more', prompt:'Which river is longer, according to the USGS estimates?', options:[{label:'Arkansas River',value:1469},{label:'Colorado River',value:1450}], unit:'miles', source:usgsRivers, reviewedOn:reviewed},
  {id:'river-yukon-rio-grande', difficulty:4, direction:'less', prompt:'Which river is shorter, according to the USGS estimates?', options:[{label:'Yukon River',value:1980},{label:'Rio Grande',value:1900}], unit:'miles', source:usgsRivers, reviewedOn:reviewed},
  {id:'river-ohio-red', difficulty:6, direction:'more', prompt:'Which river system has the longer USGS source-to-mouth length?', options:[{label:'Ohio via the Allegheny',value:1310},{label:'Red River of the South',value:1290}], unit:'miles', source:[usgsRivers,riverSources], reviewedOn:reviewed},
  {id:'river-missouri-mississippi', difficulty:4, direction:'more', prompt:'Which river is longer, according to the USGS estimates?', options:[{label:'Missouri River',value:2540},{label:'Mississippi River',value:2340}], unit:'miles', source:usgsRivers, reviewedOn:reviewed},
  {id:'element-copper-cobalt', difficulty:4, direction:'less', prompt:'Which element has the lower atomic number?', options:[{label:'Copper',value:29},{label:'Cobalt',value:27}], unit:'protons', source:atomicNumbers, reviewedOn:reviewed},
  {id:'element-potassium-calcium', difficulty:3, direction:'more', prompt:'Which element has the higher atomic number?', options:[{label:'Potassium',value:19},{label:'Calcium',value:20}], unit:'protons', source:atomicNumbers, reviewedOn:reviewed},
  {id:'element-gold-platinum', difficulty:5, direction:'less', prompt:'Which element has the lower atomic number?', options:[{label:'Gold',value:79},{label:'Platinum',value:78}], unit:'protons', source:atomicNumbers, reviewedOn:reviewed},
  {id:'element-silver-cadmium', difficulty:5, direction:'more', prompt:'Which element has the higher atomic number?', options:[{label:'Silver',value:47},{label:'Cadmium',value:48}], unit:'protons', source:atomicNumbers, reviewedOn:reviewed},
  {id:'bridge-brooklyn-new-river', difficulty:5, direction:'more', prompt:'Which American bridge is longer overall?', options:[{label:'Brooklyn Bridge',value:5989},{label:'New River Gorge Bridge',value:3030.5}], unit:'feet', source:[brooklynRegister,newRiver], reviewedOn:reviewed},
  {id:'bridge-main-span-brooklyn-new-river', difficulty:6, direction:'more', prompt:'Which bridge crosses farther in a single main span?', options:[{label:'Brooklyn Bridge',value:1595.5},{label:'New River Gorge Bridge',value:1700}], unit:'feet', source:[brooklynDot,newRiver], reviewedOn:reviewed},
  {id:'planet-escape-earth-venus', difficulty:4, direction:'less', prompt:'Which planet has the lower escape speed at its surface?', options:[{label:'Venus',value:10.4},{label:'Earth',value:11.2}], unit:'km/s', source:nasa, reviewedOn:reviewed},
  {id:'volume-quarts-dry-liquid', difficulty:5, direction:'more', prompt:'Which US measure holds the larger volume?', options:[{label:'One dry quart',value:1.101},{label:'One liquid quart',value:0.946}], unit:'litres', source:nistUnits, reviewedOn:reviewed},
  {id:'mass-ounce-troy-ordinary', difficulty:5, direction:'less', prompt:'Which ounce weighs less on the same scale?', options:[{label:'One troy ounce',value:31.103},{label:'One avoirdupois ounce',value:28.350}], unit:'grams', source:nistUnits, reviewedOn:reviewed},
  ...comparisonsNovember29,
  ...comparisonsEasyNovember29,
  ...comparisonsNovember30,
  ...comparisonsDecember06,
  ...comparisonsDecember18,
  ...worldCloseCalls,
  ...cultureCloseCalls,
];

// Rested on 24 December 2026: no page or data file we could open proves both figures
// (docs/QUESTION_FACT_CHECK_2026-12-23.md). The rows stay in their packs.
export const restedComparisons = [
  'art-met-vangogh-width', 'art-met-bonheur-leutze-height', 'mens-euros-2016-2024-goals',
  'boys-2025-oliver-theodore', 'boys-2025-james-elijah', 'boys-2025-noah-liam', 'boys-2025-lucas-william',
  'girls-2025-mia-sophia', 'girls-2025-aurora-violet', 'girls-2025-charlotte-emma', 'girls-2025-chloe-luna',
];
export const comparisons = authoredComparisons.filter(row => !restedComparisons.includes(row.id));
