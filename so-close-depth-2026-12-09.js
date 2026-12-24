// So Close and Way Off: Easy-band depth for three everyday topics, 9 December 2026.
//
// Every topic held exactly ten Easy (level 1–2) estimates, so a family that
// picked one topic on Easy saw the same ten numbers from its third game on.
// These 14 rows add eleven Easy and three Medium questions to space, animals
// and geography (one, the space station's orbit, took a dropped row's place on
// 24 December 2026). Each source page was fetched on 9 December 2026 and the
// evidence line repeats what it says. The status stays the bank's conservative
// 'sourced': one page was read for each fact, not two.
const measurement = (id, category, difficulty, prompt, answer, unit, min, max, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, category, difficulty, prompt, answer, unit, min, max, source, evidence, factualScope,
    reviewedOn: '2026-12-09', status: 'sourced', mayChange: false, ...extra});

const dino = name => `https://www.nhm.ac.uk/discover/dino-directory/${name}.html`;

export const measurementsDecember09 = Object.freeze([
  // Space
  measurement('earth-moon-count', 'space', 1,
    'How many moons does Earth have?', 1, 'moon', 0, 12,
    'https://science.nasa.gov/earth/facts/',
    'NASA: Earth is the only planet in our solar system with only one moon.',
    'Natural moons; artificial satellites and temporary captured objects excluded'),
  measurement('earth-year-whole-days', 'space', 2,
    'How many days does Earth take to travel once around the Sun, to the nearest whole day?', 365, 'days', 100, 700,
    'https://science.nasa.gov/earth/facts/',
    'NASA gives 365.25 days for one trip around the Sun, which rounds to 365.',
    'One orbit rounded to a whole day; leap years exist because of the extra quarter day',
    {derivation: 'Math.round(365.25) = 365'}),
  measurement('space-station-orbit-minutes', 'space', 2,
    'About how many minutes does the International Space Station take to fly once around Earth?', 90, 'minutes', 10, 240,
    'https://www.nasa.gov/international-space-station/space-station-facts-and-figures/',
    'NASA: the space station travels at five miles per second, orbiting Earth about every 90 minutes.',
    'NASA’s rounded figure for one orbit', {reviewedOn: '2026-12-24'}),
  measurement('galileo-jupiter-moons-1610', 'space', 2,
    'How many of Jupiter’s moons did Galileo first see through his telescope in 1610?', 4, 'moons', 0, 20,
    'https://science.nasa.gov/jupiter/jupiter-moons/',
    'NASA: the four largest moons, Io, Europa, Ganymede and Callisto, were first observed by Galileo Galilei in 1610.',
    'Galileo’s 1610 observations only; Jupiter has many more known moons'),
  measurement('planets-without-moons', 'space', 2,
    'How many planets in our Solar System have no moons at all?', 2, 'planets', 0, 8,
    'https://science.nasa.gov/venus/venus-facts/',
    'NASA: Venus is one of only two planets in our solar system without a moon; its Mercury page says Mercury has none.',
    'The eight planets; dwarf planets excluded',
    {secondSource: 'https://science.nasa.gov/mercury/facts/'}),
  // Animals
  measurement('octopus-arm-count', 'animals', 1,
    'How many arms does an octopus have?', 8, 'arms', 0, 20,
    'https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html',
    'Natural History Museum: it is a well-known fact that octopuses have eight arms.',
    'A whole, uninjured octopus'),
  measurement('triceratops-horn-count', 'animals', 1,
    'How many horns did the dinosaur Triceratops have on its head?', 3, 'horns', 0, 10,
    dino('triceratops'),
    'The Natural History Museum’s Dino Directory describes Triceratops "with its three horns"; the name means three-horned face.',
    'Adult Triceratops: two brow horns and one nose horn'),
  measurement('bactrian-camel-humps', 'animals', 2,
    'How many humps does a Bactrian camel have?', 2, 'humps', 0, 6,
    'https://www.nationalgeographic.com/animals/mammals/facts/bactrian-camel',
    'National Geographic: Bactrian camels have two humps rather than the single hump of their Arabian relatives.',
    'Bactrian camels, not the one-humped dromedary'),
  measurement('tyrannosaurus-length-metres', 'animals', 3,
    'According to the Natural History Museum, how long was Tyrannosaurus, in metres?', 12, 'metres', 0, 40,
    dino('tyrannosaurus'),
    'The Dino Directory entry gives a length of 12.0 m.',
    'The museum’s published body length, nose to tail'),
  measurement('diplodocus-length-metres', 'animals', 3,
    'According to the Natural History Museum, how long was Diplodocus, in metres?', 26, 'metres', 0, 60,
    dino('diplodocus'),
    'The Dino Directory entry gives a length of 26.0 m.',
    'The museum’s published body length, nose to tail'),
  // Geography
  measurement('england-national-parks', 'geography', 2,
    'In 2026, how many of the UK’s National Parks were in England?', 10, 'National Parks', 0, 30,
    'https://www.nationalparks.uk/parks/',
    'National Parks UK lists ten in England: Broads, Dartmoor, Exmoor, Lake District, New Forest, North York Moors, Northumberland, Peak District, South Downs and Yorkshire Dales.',
    'The 15 members of the UK National Parks family as listed on 9 December 2026; the prompt names the year, so a later designation cannot make it wrong'),
  measurement('scotland-national-parks', 'geography', 2,
    'In 2026, how many National Parks were there in Scotland?', 2, 'National Parks', 0, 15,
    'https://www.nationalparks.uk/parks/',
    'National Parks UK lists two in Scotland: Cairngorms, and Loch Lomond & The Trossachs.',
    'National Parks designated in Scotland as listed on 9 December 2026; the prompt names the year, so a later designation cannot make it wrong'),
  measurement('named-oceans-with-southern', 'geography', 2,
    'Counting the Southern Ocean around Antarctica, how many named oceans do most countries recognise?', 5, 'oceans', 0, 12,
    'https://oceanservice.noaa.gov/facts/howmanyoceans.html',
    'NOAA: historically four named oceans (Atlantic, Pacific, Indian, Arctic); most countries now recognise the Southern as the fifth.',
    'Named ocean basins of the one global ocean; seas are not counted'),
  measurement('lake-district-official-lakes', 'geography', 3,
    'In the Lake District, how many of the 16 main bodies of water are officially called a lake?', 1, 'lake', 0, 16,
    'https://www.lakedistrict.gov.uk/learning/factsandfigures',
    'The National Park’s facts page: there is only one official lake, Bassenthwaite Lake; all the others are meres or waters.',
    'Names of the 16 main bodies of water in the Lake District National Park'),
]);
