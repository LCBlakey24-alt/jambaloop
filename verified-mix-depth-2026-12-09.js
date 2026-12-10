// Depth pack for the two curated quiz mixes, 9 December 2026.
//
// "Family mix · ages 8+" and "Challenge mix" are whole question pools of their
// own (difficulty-questions.js): a room on either mix is served nothing else,
// whatever topic or format it picked. They held 32 and 28 questions, so a
// fifteen-question Classic Quiz repeated in its third game. This pack adds 66
// Family rows and 37 Challenge rows.
//
// Each record names the page that was opened on 9 December 2026 and a short
// note of what that page states. Nothing came from memory. These per-record
// dates do not claim a review of the whole library, and
// public/content-date.js is unchanged. Record ids start with "mix9-".
//
// Levels: Family rows are levels 1-3 and Challenge rows are levels 4-5. No
// Challenge row is level 6, because Board Race shows the whole level-6 pool
// of a topic inside one twelve-question board and Challenge rows join it.
// Nothing here is phrased as a current state: anything that could change
// names its year, so every record is mayChange: false.
const reviewed = (id, category, difficulty, prompt, answer, distractors, source, evidence, factualScope) =>
  Object.freeze({id: `mix9-${id}`, type: 'choice', category, difficulty, prompt, answer,
    distractors: Object.freeze(distractors), source, evidence, factualScope,
    verifiedOn: '2026-12-09', reviewedOn: '2026-12-09', status: 'verified', mayChange: false});

const spacePlace = slug => `https://spaceplace.nasa.gov/${slug}/en/`;
const nasa = path => `https://science.nasa.gov/${path}/`;
const iss = 'https://www.nasa.gov/international-space-station/space-station-facts-and-figures/';
const dino = name => `https://www.nhm.ac.uk/discover/dino-directory/${name}.html`;
const mammal = name => `https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/${name}/`;
const tree = name => `https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/${name}/`;
const rspb = name => `https://www.rspb.org.uk/birds-and-wildlife/${name}`;
const gallery = slug => `https://www.nationalgallery.org.uk/paintings/${slug}`;
const hadrian = 'https://www.english-heritage.org.uk/visit/places/hadrians-wall/hadrians-wall-history-and-stories/history/';
const stonehenge = 'https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/history/';
const greatFire = 'https://www.london-fire.gov.uk/museum/history-and-stories/the-great-fire-of-london/';
const lakes = 'https://www.lakedistrict.gov.uk/learning/factsandfigures';
const parks = 'https://www.nationalparks.uk/parks/';
const potter = 'https://www.vam.ac.uk/articles/introducing-beatrix-potter';
const fiveADay = 'https://www.nhs.uk/live-well/eat-well/5-a-day/why-5-a-day/';
const rubik = 'https://www.museumofplay.org/toys/rubiks-cube/';
const lego = 'https://www.museumofplay.org/toys/lego/';
const orchestra = 'https://philharmonia.co.uk/resources/instruments/';
const marathon = 'https://worldathletics.org/disciplines/road-running/marathon';
const royalSociety = 'https://royalsociety.org/about-us/who-we-are/history/';
const siUnits = 'https://www.bipm.org/en/measurement-units/si-base-units';
const shakespeare = 'https://www.shakespeare.org.uk/explore-shakespeare/shakespedia/william-shakespeare/william-shakespeare-biography/';

const family = [
  // ---------------------------------------------------------------- Space
  reviewed('jupiter-red-spot', 'space', 2, 'What is the Great Red Spot on Jupiter?',
    'A giant storm', ['A huge volcano', 'A sea of lava', 'A red moon'], spacePlace('all-about-jupiter'),
    'NASA Space Place: “The giant planet’s Great Red Spot is a centuries-old storm bigger than Earth.”', 'Jupiter’s Great Red Spot'),
  reviewed('jupiter-gases', 'space', 3, 'Jupiter is a gas giant. Which two gases is it mostly made of?',
    'Hydrogen and helium', ['Oxygen and nitrogen', 'Steam and smoke', 'Neon and argon'], spacePlace('all-about-jupiter'),
    'NASA Space Place: “Jupiter is a gas giant. It is made mostly of hydrogen and helium.”', 'Composition of Jupiter'),
  reviewed('saturn-rings', 'space', 2, 'What are Saturn’s rings made of?',
    'Chunks of ice and rock', ['Thick clouds of gas', 'Rivers of lava', 'Beams of light'], spacePlace('all-about-saturn'),
    'NASA Space Place, on Saturn’s rings: “They’re made of chunks of ice and rock.”', 'Saturn’s rings'),
  reviewed('mars-fourth', 'space', 2, 'Counting out from the Sun, which planet is Mars?',
    'The fourth', ['The second', 'The third', 'The sixth'], spacePlace('all-about-mars'),
    'NASA Space Place: “Mars is the fourth planet from the Sun.”', 'Position of Mars'),
  reviewed('mars-moon-names', 'space', 3, 'Mars has two small moons. What are they called?',
    'Phobos and Deimos', ['Titan and Rhea', 'Io and Europa', 'Ariel and Oberon'], spacePlace('all-about-mars'),
    'NASA Space Place: “Mars has two moons.” “Their names are Phobos and Deimos.”', 'Moons of Mars'),
  reviewed('moon-first-walkers', 'space', 2, 'Who were the first two people to set foot on the Moon?',
    'Neil Armstrong and Buzz Aldrin', ['Yuri Gagarin and Alan Shepard', 'John Glenn and Michael Collins', 'Jim Lovell and Gene Cernan'], spacePlace('all-about-the-moon'),
    'NASA Space Place: “Neil Armstrong and Buzz Aldrin were the first people to set foot on the dusty surface of the Moon.”', 'Apollo 11 moonwalkers'),
  reviewed('moon-craters-lava', 'space', 3, 'The dark patches on the Moon are craters that filled up with what, billions of years ago?',
    'Lava', ['Sea water', 'Black sand', 'Ice'], spacePlace('all-about-the-moon'),
    'NASA Space Place, on the dark areas: “they are craters that lava seeped into billions of years ago.”', 'Lunar maria'),
  reviewed('sunlight-minutes', 'space', 3, 'About how long does light from the Sun take to reach us on Earth?',
    'About 8 minutes', ['About 8 seconds', 'About 8 hours', 'About 8 days'], spacePlace('all-about-the-sun'),
    'NASA Space Place: “it takes light about 8 minutes and 20 seconds for it to get to us.”', 'Light travel time from the Sun'),
  reviewed('star-ball-of-gas', 'space', 1, 'What is a star?',
    'A hot, glowing ball of gas', ['A giant frozen rock', 'A planet with rings', 'A mirror in space'], spacePlace('all-about-the-sun'),
    'NASA Space Place: “A star is a hot, glowing ball of gas.”', 'Definition of a star'),
  reviewed('seasons-tilt', 'space', 3, 'What causes the seasons on Earth?',
    'Earth’s tilted axis', ['Earth’s distance from the Sun', 'The pull of the Moon', 'Clouds hiding the Sun'], spacePlace('seasons'),
    'NASA Space Place: “Earth’s tilted axis causes the seasons.” It adds that “Earth’s distance from the Sun is not the cause of the seasons.”', 'Cause of the seasons'),
  reviewed('earth-third', 'space', 1, 'Counting out from the Sun, which planet is Earth?',
    'The third', ['The first', 'The second', 'The fifth'], nasa('earth/facts'),
    'NASA: Earth is “the third planet from the Sun.”', 'Earth’s position'),
  reviewed('earth-ocean-share', 'space', 3, 'About how much of Earth’s surface is covered by ocean?',
    'About 71%', ['About 29%', 'About 50%', 'About 95%'], nasa('earth/facts'),
    'NASA: the ocean “covers about 71% of the planet’s surface”.', 'Ocean share of Earth’s surface'),
  reviewed('iss-orbit-time', 'space', 3, 'About how long does the International Space Station take to circle the Earth once?',
    'About 90 minutes', ['About 24 hours', 'About a week', 'About a month'], iss,
    'NASA: the station circles Earth roughly every ninety minutes, 16 times a day.', 'ISS orbital period'),
  reviewed('mercury-moon-size', 'space', 3, 'Which planet is only slightly larger than Earth’s Moon?',
    'Mercury', ['Mars', 'Venus', 'Neptune'], nasa('mercury/facts'),
    'NASA, on Mercury: “It’s only slightly larger than Earth’s Moon.”', 'Size of Mercury'),

  // -------------------------------------------------------------- Animals
  reviewed('hoglet', 'animals', 2, 'What is a young hedgehog called?',
    'A hoglet', ['A hedgelet', 'A pup', 'A kit'], mammal('hedgehog'),
    'Woodland Trust: “Juveniles are known as hoglets.”', 'Name for a young hedgehog'),
  reviewed('hedgehog-night', 'animals', 1, 'When are hedgehogs usually awake and busy?',
    'At night', ['At midday', 'Only at breakfast time', 'Only when it snows'], mammal('hedgehog'),
    'Woodland Trust: hedgehogs “will spend the day sleeping, becoming active after the sun has gone down.”', 'Hedgehogs are nocturnal'),
  reviewed('hedgehog-winter', 'animals', 2, 'What do hedgehogs do through the winter months?',
    'Hibernate in a nest of leaves', ['Fly south to Africa', 'Grow a white coat', 'Swim out to sea'], mammal('hedgehog'),
    'Woodland Trust: they hibernate “through the winter months in a nest made from fallen leaves in a sheltered spot.”', 'Hedgehog hibernation'),
  reviewed('robin-food', 'animals', 1, 'What do robins mainly eat?',
    'Insects and worms', ['Fish', 'Acorns', 'Mice'], rspb('robin'),
    'RSPB: “Robins eat insects, worms, spiders and other small invertebrates.”', 'Robin diet'),
  reviewed('robin-young', 'animals', 2, 'Young robins are speckly brown all over. What do they not have yet?',
    'A red breast', ['A beak', 'A tail', 'Wings'], rspb('robin'),
    'RSPB: juveniles are “speckly brown all over”; “young birds have no red breast and are spotted with golden brown.”', 'Juvenile robin plumage'),
  reviewed('drey', 'animals', 2, 'What is a squirrel’s nest called?',
    'A drey', ['A sett', 'A holt', 'A form'], mammal('red-squirrel'),
    'Woodland Trust: “The young are born in a nest known as a drey.”', 'Squirrel nest'),
  reviewed('red-squirrel-food', 'animals', 1, 'What do red squirrels mainly eat?',
    'Seeds and nuts', ['Worms and slugs', 'Fish', 'Grass'], mammal('red-squirrel'),
    'Woodland Trust: “their diet mainly made up of seeds and nuts.”', 'Red squirrel diet'),
  reviewed('red-squirrel-where', 'animals', 3, 'Red squirrels have vanished from most of the UK. In which of these places do they still live?',
    'Scotland', ['Cornwall', 'Kent', 'East Anglia'], mammal('red-squirrel'),
    'Woodland Trust: “Now red squirrels are confined to Scotland, pockets of northern England and Wales.”', 'Red squirrel range in the UK'),
  reviewed('sett', 'animals', 2, 'What is a badger’s underground home called?',
    'A sett', ['A drey', 'A warren', 'A lodge'], mammal('badger'),
    'Woodland Trust: badgers live in “a network of underground burrows and tunnels know as a sett.”', 'Badger home'),
  reviewed('badger-worms', 'animals', 3, 'What makes up most of a badger’s diet?',
    'Earthworms', ['Acorns', 'Fish', 'Rabbits'], mammal('badger'),
    'Woodland Trust: “Around 80% of a badger’s diet is made up of earthworms.”', 'Badger diet'),
  reviewed('badger-biggest', 'animals', 3, 'Which animal is the biggest land predator in the UK?',
    'The badger', ['The fox', 'The otter', 'The wildcat'], mammal('badger'),
    'Woodland Trust: badgers are “the biggest land predator in the UK.”', 'UK’s largest land predator'),
  reviewed('barn-owl-flight', 'animals', 2, 'What is special about the way a barn owl flies?',
    'It is silent', ['It is backwards', 'It is in zigzags', 'It is upside down'], rspb('barn-owl'),
    'RSPB, on barn owls: “their silent flight makes them easy to miss.”', 'Barn owl flight'),
  reviewed('puffin-clown', 'animals', 2, 'Which seabird is known as the clown of the sea?',
    'The puffin', ['The gannet', 'The cormorant', 'The albatross'], rspb('puffin'),
    'RSPB calls the puffin “the clown of the sea.”', 'Puffin nickname'),
  reviewed('puffin-sandeels', 'animals', 3, 'Which small fish are a staple food for puffins in the UK?',
    'Sandeels', ['Minnows', 'Trout', 'Pike'], rspb('puffin'),
    'RSPB: “sandeels are a staple food for Puffins.”', 'Puffin diet'),
  reviewed('triceratops-name', 'animals', 2, 'What does the dinosaur name Triceratops mean?',
    'Three-horned face', ['Giant lizard', 'Terrible claw', 'Long neck'], dino('triceratops'),
    'Natural History Museum Dino Directory gives the meaning as “three-horned face”.', 'Meaning of Triceratops'),
  reviewed('tyrannosaurus-name', 'animals', 2, 'What does the dinosaur name Tyrannosaurus mean?',
    'Tyrant lizard', ['King of teeth', 'Thunder foot', 'Great hunter'], dino('tyrannosaurus'),
    'Natural History Museum Dino Directory gives the meaning as “tyrant lizard”.', 'Meaning of Tyrannosaurus'),
  reviewed('tyrannosaurus-legs', 'animals', 1, 'How many legs did Tyrannosaurus walk on?',
    'Two', ['Four', 'Six', 'Eight'], dino('tyrannosaurus'),
    'Natural History Museum Dino Directory: Tyrannosaurus moved “on 2 legs”.', 'How Tyrannosaurus moved'),
  reviewed('diplodocus-food', 'animals', 1, 'What did the giant dinosaur Diplodocus eat?',
    'Plants', ['Fish', 'Other dinosaurs', 'Insects'], dino('diplodocus'),
    'Natural History Museum Dino Directory lists the diet of Diplodocus as “herbivorous”.', 'Diet of Diplodocus'),
  reviewed('stegosaurus-plates', 'animals', 2, 'Which dinosaur had bony plates standing up along its back and a spiked tail?',
    'Stegosaurus', ['Diplodocus', 'Tyrannosaurus', 'Triceratops'], dino('stegosaurus'),
    'Natural History Museum: the plates “stood vertically, alternately on either side of the spine”, and it defended itself with a “powerful spiked tail”.', 'Stegosaurus features'),
  reviewed('triceratops-food', 'animals', 2, 'What did Triceratops use its sharp beak to eat?',
    'Plants', ['Eggs', 'Small dinosaurs', 'Fish'], dino('triceratops'),
    'Natural History Museum Dino Directory describes Triceratops as herbivorous, “a plant eater”.', 'Diet of Triceratops'),

  // ------------------------------------------------------ Science and nature
  reviewed('acorn', 'science', 1, 'What is the seed of an oak tree called?',
    'An acorn', ['A conker', 'A catkin', 'A pine cone'], tree('english-oak'),
    'Woodland Trust, English oak: “Acorns are 2–2.5cm long, on long stalks and in cupules”.', 'Oak fruit'),
  reviewed('conker-tree', 'science', 2, 'Which tree do conkers come from?',
    'The horse chestnut', ['The English oak', 'The silver birch', 'The holly'], tree('horse-chestnut'),
    'Woodland Trust, horse chestnut: each flower develops into “a glossy red-brown conker inside a spiky green husk”.', 'Source of conkers'),
  reviewed('conker-husk', 'science', 2, 'What does a conker grow inside?',
    'A spiky green husk', ['A smooth brown pod', 'A papery wing', 'A soft red berry'], tree('horse-chestnut'),
    'Woodland Trust: “a glossy red-brown conker inside a spiky green husk”, which drops in autumn.', 'Conker husk'),
  reviewed('oak-deciduous', 'science', 3, 'An English oak drops its leaves each autumn. What kind of tree does that make it?',
    'Deciduous', ['Evergreen', 'Coniferous', 'Tropical'], tree('english-oak'),
    'Woodland Trust describes the English oak as a large deciduous tree.', 'Oak is deciduous'),
  reviewed('conker-colour', 'science', 1, 'What colour is a ripe conker?',
    'Glossy red-brown', ['Bright green', 'Jet black', 'Pale yellow'], tree('horse-chestnut'),
    'Woodland Trust: each flower develops into “a glossy red-brown conker inside a spiky green husk”.', 'Appearance of a conker'),
  reviewed('mars-thin-air', 'science', 3, 'Which gas makes up most of the thin air on Mars?',
    'Carbon dioxide', ['Oxygen', 'Helium', 'Steam'], spacePlace('all-about-mars'),
    'NASA Space Place: Mars “has a very thin atmosphere made mostly of carbon dioxide, nitrogen, and argon.”', 'Atmosphere of Mars'),

  // ------------------------------------------------------------ Geography
  reviewed('windermere-longest', 'geography', 2, 'Which is the longest lake in England?',
    'Windermere', ['Ullswater', 'Coniston Water', 'Derwentwater'], lakes,
    'Lake District National Park: “England’s longest lake is Windermere which is 10.5 miles long (17km).”', 'England’s longest lake'),
  reviewed('wastwater-deepest', 'geography', 3, 'Which is the deepest lake in England?',
    'Wastwater', ['Windermere', 'Buttermere', 'Thirlmere'], lakes,
    'Lake District National Park: “The deepest lake in England is Wastwater at 74 metres.”', 'England’s deepest lake'),
  reviewed('lake-district-country', 'geography', 1, 'In which country is the Lake District National Park?',
    'England', ['Scotland', 'Wales', 'Northern Ireland'], parks,
    'National Parks UK lists the Lake District among the ten National Parks in England.', 'Location of the Lake District'),
  reviewed('cairngorms-scotland', 'geography', 3, 'Which of these National Parks is in Scotland?',
    'Cairngorms', ['Dartmoor', 'Exmoor', 'Peak District'], parks,
    'National Parks UK lists Cairngorms and Loch Lomond & The Trossachs in Scotland; Dartmoor, Exmoor and the Peak District are in England.', 'National Parks by country'),
  reviewed('pembrokeshire-wales', 'geography', 2, 'The Pembrokeshire Coast National Park is in which country?',
    'Wales', ['England', 'Scotland', 'Ireland'], parks,
    'National Parks UK lists Bannau Brycheiniog, Eryri and Pembrokeshire Coast as the three National Parks in Wales.', 'National Parks in Wales'),

  // -------------------------------------------------------------- History
  reviewed('great-fire-street', 'history', 2, 'In which London street did the Great Fire of 1666 start?',
    'Pudding Lane', ['Baker Street', 'Fleet Street', 'Drury Lane'], greatFire,
    'London Fire Brigade: the fire “started on Sunday, 2 September 1666 in a baker’s shop on Pudding Lane”.', 'Where the Great Fire began'),
  reviewed('great-fire-shop', 'history', 1, 'In what kind of shop did the Great Fire of London begin?',
    'A baker’s', ['A candle maker’s', 'A blacksmith’s', 'A fishmonger’s'], greatFire,
    'London Fire Brigade: it “started on Sunday, 2 September 1666 in a baker’s shop on Pudding Lane”.', 'Where the Great Fire began'),
  reviewed('great-fire-cathedral', 'history', 3, 'Which London cathedral was totally destroyed in the Great Fire of 1666?',
    'St Paul’s Cathedral', ['Southwark Cathedral', 'Westminster Cathedral', 'St George’s Cathedral'], greatFire,
    'London Fire Brigade: St Paul’s Cathedral, a medieval building, was totally destroyed.', 'Buildings lost in the Great Fire'),
  reviewed('hadrian-emperor', 'history', 2, 'Which Roman emperor ordered a wall to be built across northern Britain?',
    'Hadrian', ['Julius Caesar', 'Nero', 'Augustus'], hadrian,
    'English Heritage: the Wall was “built by the Roman army on the orders of the emperor Hadrian.”', 'Hadrian’s Wall'),
  reviewed('stonehenge-age', 'history', 3, 'About how long ago was the first monument at Stonehenge built?',
    'About 5,000 years ago', ['About 500 years ago', 'About 1,000 years ago', 'About 50,000 years ago'], stonehenge,
    'English Heritage: the “first monument was an early henge monument, built about 5,000 years ago”.', 'Age of Stonehenge'),

  // ------------------------------------------------------------------ Art
  reviewed('sunflowers-colour', 'art', 1, 'Which colour fills almost all of Van Gogh’s famous painting Sunflowers?',
    'Yellow', ['Blue', 'Red', 'Purple'], gallery('vincent-van-gogh-sunflowers'),
    'The National Gallery quotes Van Gogh’s own description of it as “a picture all in yellow.”', 'Van Gogh’s Sunflowers'),
  reviewed('sunflowers-count', 'art', 3, 'How many sunflowers are in the Van Gogh Sunflowers painting at the National Gallery?',
    'Fifteen', ['Five', 'Nine', 'Twelve'], gallery('vincent-van-gogh-sunflowers'),
    'The National Gallery: the painting shows 15 sunflowers at different stages of their life cycle.', 'Van Gogh’s Sunflowers'),
  reviewed('hay-wain-wagon', 'art', 3, 'In John Constable’s painting The Hay Wain, what is a “wain”?',
    'A wooden wagon', ['A watermill', 'A haystack', 'A sheepdog'], gallery('john-constable-the-hay-wain'),
    'The National Gallery: the title refers to “the wooden wagon (wain) used for transporting cut and dried meadow grass (hay).”', 'Meaning of “wain”'),

  // ---------------------------------------------------------------- Books
  reviewed('shakespeare-children', 'books', 3, 'How many children did William Shakespeare have?',
    'Three', ['Two', 'Five', 'Seven'], shakespeare,
    'Shakespeare Birthplace Trust names his children as Susanna, Hamnet and Judith.', 'Shakespeare’s children'),
  reviewed('potter-farm', 'books', 3, 'Beatrix Potter, who wrote The Tale of Peter Rabbit, bought Hill Top Farm. Where is it?',
    'The Lake District', ['Cornwall', 'The Cotswolds', 'The Scottish Highlands'], potter,
    'V&A: “Hill Top Farm in Near Sawrey, near Esthwaite Water in the Lake District.”', 'Beatrix Potter’s farm'),
  reviewed('potter-tales', 'books', 2, 'As well as writing her animal tales, what else did Beatrix Potter do for her books?',
    'Drew the pictures', ['Printed the pages', 'Sold them door to door', 'Set them to music'], potter,
    'V&A: Beatrix Potter wrote and illustrated 28 books, including her 23 Tales.', 'Beatrix Potter as author and illustrator'),

  // ----------------------------------------------------------------- Food
  reviewed('five-a-day-count', 'food', 1, 'How many portions of fruit and veg a day does the NHS say to aim for?',
    'Five', ['Three', 'Four', 'Ten'], fiveADay,
    'NHS: the aim is “5 portions of fruit and veg in total, not 5 portions of each.”', 'NHS 5 A Day advice'),
  reviewed('five-a-day-potato', 'food', 3, 'Which of these does not count towards your 5 A Day?',
    'Potatoes', ['Frozen peas', 'Tinned peaches', 'Dried apricots'], fiveADay,
    'NHS: “Potatoes, yams and cassava do not count because they mainly contribute starch to the diet.” Fruit and veg “can be fresh, frozen, canned, dried or juiced.”', 'What counts towards 5 A Day'),

  // ---------------------------------------------------------------- Games
  reviewed('lego-meaning', 'games', 3, 'The name LEGO comes from the Danish words “leg godt”. What do they mean?',
    'Play well', ['Build high', 'Small brick', 'Good toy'], lego,
    'The Strong National Museum of Play: the Danish phrase “leg godt” translates to “play well.”', 'Meaning of the LEGO name'),
  reviewed('rubik-magic-cube', 'games', 3, 'What did Ernő Rubik call his cube puzzle when he first made it?',
    'The Magic Cube', ['The Puzzle Box', 'The Colour Block', 'The Twister'], rubik,
    'The Strong National Museum of Play: in 1974 Rubik “assembled his first cube puzzle” and called it the Magic Cube.', 'Original name of the Rubik’s Cube'),

  // ---------------------------------------------------------------- Music
  reviewed('strings-section', 'music', 1, 'The violin and the cello belong to which section of the orchestra?',
    'Strings', ['Brass', 'Woodwind', 'Percussion'], orchestra,
    'Philharmonia Orchestra lists violin, viola, cello and double bass under Strings.', 'Orchestra sections'),
  reviewed('brass-section', 'music', 1, 'The trumpet and the tuba belong to which section of the orchestra?',
    'Brass', ['Strings', 'Woodwind', 'Percussion'], orchestra,
    'Philharmonia Orchestra lists horn, trumpet, trombone, bass trombone and tuba under Brass.', 'Orchestra sections'),
  reviewed('woodwind-section', 'music', 2, 'The flute and the clarinet belong to which section of the orchestra?',
    'Woodwind', ['Brass', 'Strings', 'Percussion'], orchestra,
    'Philharmonia Orchestra lists flute, piccolo, oboe, clarinet and bassoon under Woodwind.', 'Orchestra sections'),
  reviewed('timpani-section', 'music', 3, 'Timpani are big drums. Which section of the orchestra are they in?',
    'Percussion', ['Brass', 'Strings', 'Woodwind'], orchestra,
    'Philharmonia Orchestra lists timpani under Percussion.', 'Orchestra sections'),

  // --------------------------------------------------------------- Sports
  reviewed('marathon-greece', 'sports', 2, 'The marathon is named after a legendary run by a soldier from which country?',
    'Greece', ['Italy', 'Egypt', 'Turkey'], marathon,
    'World Athletics: the race is named after “the legendary 26-mile run made by a Greek soldier called Philippides (also known as Pheidippides).”', 'Origin of the marathon'),
  reviewed('marathon-miles', 'sports', 2, 'About how far do runners go in a marathon?',
    'About 26 miles', ['About 6 miles', 'About 13 miles', 'About 50 miles'], marathon,
    'World Athletics: athletes run “a distance of 26 miles and 385 yards (42.195km)”.', 'Marathon distance'),
];

const challenge = [
  // ---------------------------------------------------------------- Space
  reviewed('ganymede-magnetic', 'space', 5, 'Which is the only moon known to have its own magnetic field?',
    'Ganymede', ['Titan', 'Europa', 'Triton'], nasa('jupiter/jupiter-moons/ganymede'),
    'NASA: Ganymede is “the only moon known to have its own magnetic field”.', 'Ganymede’s magnetic field'),
  reviewed('venus-day-year', 'space', 4, 'On which planet does one day last longer than one year?',
    'Venus', ['Mercury', 'Mars', 'Uranus'], nasa('venus/venus-facts'),
    'NASA: a Venus day is “243 Earth days long”, longer than its 225-day year.', 'Rotation and orbit of Venus'),
  reviewed('venus-clouds', 'space', 5, 'The clouds of Venus contain which acid?',
    'Sulfuric acid', ['Nitric acid', 'Citric acid', 'Carbonic acid'], nasa('venus/venus-facts'),
    'NASA: “The atmosphere is mostly carbon dioxide,” and its clouds contain “sulfuric acid.”', 'Clouds of Venus'),
  reviewed('voyager-overtake', 'space', 5, 'Which spacecraft, launched in September 1977, set off after its twin but overtook it that December?',
    'Voyager 1', ['Voyager 2', 'Pioneer 11', 'Mariner 10'], nasa('mission/voyager/voyager-1'),
    'NASA: “Voyager 1 was launched after Voyager 2,” on 5 September 1977, and overtook its twin on 15 December 1977.', 'Voyager launch order'),
  reviewed('pluto-named-by', 'space', 5, 'Pluto, discovered in 1930, was named after a suggestion from Venetia Burney. Who was she?',
    'An 11-year-old girl', ['A retired astronomer', 'A newspaper editor', 'A ship’s navigator'], nasa('dwarf-planets/pluto/facts'),
    'NASA: an 11-year-old girl, Venetia Burney, suggested the name.', 'Naming of Pluto'),
  reviewed('pluto-belt', 'space', 4, 'Pluto lies in which distant region of the solar system?',
    'The Kuiper Belt', ['The asteroid belt', 'The Oort Cloud', 'The Van Allen belt'], nasa('dwarf-planets/pluto/facts'),
    'NASA: Pluto is located in the distant Kuiper Belt.', 'Location of Pluto'),
  reviewed('mercury-roman-god', 'space', 4, 'The planet Mercury is named after the swiftest god of which ancient people?',
    'The Romans', ['The Greeks', 'The Egyptians', 'The Persians'], nasa('mercury/facts'),
    'NASA: “Mercury is appropriately named for the swiftest of the ancient Roman gods.”', 'Naming of Mercury'),
  reviewed('earth-name', 'space', 4, 'Which planet’s English name does not come from Greek or Roman mythology?',
    'Earth', ['Uranus', 'Saturn', 'Neptune'], nasa('earth/facts'),
    'NASA: unlike most planets, Earth’s English name does not come from Greek or Roman myth; it comes from Old English and Germanic words meaning “the ground”.', 'Origin of the name Earth'),
  reviewed('earth-terrestrial', 'space', 4, 'Which is the biggest of the four rocky, terrestrial planets?',
    'Earth', ['Mars', 'Venus', 'Mercury'], nasa('earth/facts'),
    'NASA: Earth is “the biggest of the terrestrial planets and the fifth largest planet in our solar system.”', 'Largest terrestrial planet'),

  // ------------------------------------------------- Animals and science
  reviewed('archaeopteryx-germany', 'animals', 5, 'Every known Archaeopteryx fossil comes from limestone quarries near Solnhofen. In which country?',
    'Germany', ['France', 'China', 'Argentina'], dino('archaeopteryx'),
    'Natural History Museum: “All are from the limestone quarries near Solnhofen in Germany.”', 'Archaeopteryx fossil sites'),
  reviewed('archaeopteryx-name', 'animals', 5, 'What does the name Archaeopteryx mean?',
    'Ancient wing', ['First bird', 'Feathered tail', 'Dawn flyer'], dino('archaeopteryx'),
    'Natural History Museum Dino Directory gives the meaning as “ancient wing”.', 'Meaning of Archaeopteryx'),
  reviewed('stegosaurus-name', 'animals', 4, 'What does the dinosaur name Stegosaurus mean?',
    'Roof lizard', ['Plated lizard', 'Spiked tail', 'Armoured back'], dino('stegosaurus'),
    'Natural History Museum Dino Directory gives the meaning as “roof lizard”.', 'Meaning of Stegosaurus'),
  reviewed('diplodocus-name', 'animals', 5, 'What does the dinosaur name Diplodocus mean?',
    'Double beam', ['Long neck', 'Whip tail', 'Twin crest'], dino('diplodocus'),
    'Natural History Museum Dino Directory gives the meaning as “double beam”.', 'Meaning of Diplodocus'),
  reviewed('squirrelpox', 'animals', 4, 'Which virus, carried by grey squirrels, is fatal to red squirrels?',
    'Squirrelpox', ['Myxomatosis', 'Bird flu', 'Rabies'], mammal('red-squirrel'),
    'Woodland Trust: greys “also carry the squirrelpox virus, which they are immune to, but which is fatal to reds.”', 'Threats to red squirrels'),
  reviewed('oak-latin', 'science', 5, 'What is the scientific name of the English oak?',
    'Quercus robur', ['Fagus sylvatica', 'Betula pendula', 'Acer campestre'], tree('english-oak'),
    'Woodland Trust gives the English oak’s scientific name as Quercus robur.', 'Scientific name of the English oak'),
  reviewed('horse-chestnut-turkey', 'science', 5, 'The horse chestnut was first brought to the UK in the late 16th century from which country?',
    'Turkey', ['India', 'China', 'Italy'], tree('horse-chestnut'),
    'Woodland Trust: the tree was “first introduced to the UK from Turkey in the late 16th century.”', 'Introduction of the horse chestnut'),
  reviewed('conkers-first-record', 'science', 5, 'The first record of the game of conkers, from 1848, comes from which island?',
    'The Isle of Wight', ['The Isle of Man', 'Anglesey', 'Jersey'], tree('horse-chestnut'),
    'Woodland Trust: the first record of the game is from the Isle of Wight in 1848.', 'History of conkers'),
  reviewed('si-kelvin', 'science', 4, 'Which SI base unit measures thermodynamic temperature?',
    'The kelvin', ['The degree Celsius', 'The joule', 'The calorie'], siUnits,
    'BIPM lists the seven SI base units, with the kelvin (K) for thermodynamic temperature.', 'SI base units'),
  reviewed('si-ampere', 'science', 4, 'Which SI base unit measures electric current?',
    'The ampere', ['The volt', 'The ohm', 'The watt'], siUnits,
    'BIPM lists the seven SI base units, with the ampere (A) for electric current.', 'SI base units'),
  reviewed('royal-society-motto', 'science', 5, 'The Royal Society’s motto, “Nullius in verba”, is taken to mean what?',
    'Take nobody’s word for it', ['Knowledge is power', 'Nothing without labour', 'Truth conquers all'], royalSociety,
    'The Royal Society: the motto “Nullius in verba” is taken to mean “take nobody’s word for it”.', 'Royal Society motto'),
  reviewed('royal-society-wren', 'science', 5, 'The Royal Society first met on 28 November 1660 after a lecture at Gresham College by whom?',
    'Christopher Wren', ['Isaac Newton', 'Edmond Halley', 'Samuel Pepys'], royalSociety,
    'The Royal Society: its first meeting was held “on 28 November 1660” after a lecture by Christopher Wren at Gresham College.', 'Founding of the Royal Society'),

  // -------------------------------------------------------------- History
  reviewed('hadrian-west-end', 'history', 5, 'Hadrian’s Wall ran from Wallsend on the River Tyne to which place in the west?',
    'Bowness-on-Solway', ['Carlisle', 'Whitehaven', 'Gretna'], hadrian,
    'English Heritage: the Wall ran “from Wallsend on the River Tyne in the east to Bowness-on-Solway in the west.”', 'Route of Hadrian’s Wall'),
  reviewed('hadrian-milecastles', 'history', 4, 'What name is given to the small guarded gates built every Roman mile along Hadrian’s Wall?',
    'Milecastles', ['Gatehouses', 'Barbicans', 'Sally ports'], hadrian,
    'English Heritage: each mile had a small guarded gate called a milecastle, with two turrets between each pair.', 'Hadrian’s Wall milecastles'),
  reviewed('great-fire-baker', 'history', 4, 'The Great Fire of London began in 1666 at the Pudding Lane premises of which baker?',
    'Thomas Farriner', ['Samuel Pepys', 'Robert Hubert', 'Thomas Bloodworth'], greatFire,
    'London Fire Brigade: the fire started at the premises of Thomas Farynor (also spelled Farriner) on Pudding Lane.', 'Origin of the Great Fire'),

  // ------------------------------------------------------------------ Art
  reviewed('temeraire-river', 'art', 4, 'In Turner’s The Fighting Temeraire, the old warship is being towed up which river?',
    'The Thames', ['The Medway', 'The Mersey', 'The Tyne'], gallery('joseph-mallord-william-turner-the-fighting-temeraire'),
    'The National Gallery: the journey runs up the Thames from Sheerness in Kent to Rotherhithe in south-east London.', 'Turner’s The Fighting Temeraire'),
  reviewed('temeraire-battle', 'art', 4, 'The ship in Turner’s The Fighting Temeraire had fought in which battle of 1805?',
    'Trafalgar', ['Waterloo', 'Copenhagen', 'The Nile'], gallery('joseph-mallord-william-turner-the-fighting-temeraire'),
    'The National Gallery: the Temeraire fought at Trafalgar in 1805.', 'Turner’s The Fighting Temeraire'),
  reviewed('hay-wain-river', 'art', 5, 'Constable’s The Hay Wain shows the millpond at Flatford on which river?',
    'The Stour', ['The Avon', 'The Severn', 'The Cam'], gallery('john-constable-the-hay-wain'),
    'The National Gallery: the view is of “the millpond at Flatford on the River Stour.”', 'Constable’s The Hay Wain'),
  reviewed('hay-wain-medal', 'art', 5, 'Which French king awarded Constable a gold medal after The Hay Wain was shown in Paris in 1824?',
    'Charles X', ['Louis XVI', 'Napoleon III', 'Louis-Philippe'], gallery('john-constable-the-hay-wain'),
    'The National Gallery: after the 1824 Paris Salon Constable was “awarded a gold medal by the French king, Charles X”.', 'Constable’s The Hay Wain'),
  reviewed('ambassadors-wood', 'art', 5, 'Holbein’s The Ambassadors of 1533 is painted in oil on which wood?',
    'Oak', ['Poplar', 'Walnut', 'Lime'], gallery('hans-holbein-the-younger-the-ambassadors'),
    'The National Gallery’s key facts give the medium as oil on oak.', 'Holbein’s The Ambassadors'),

  // ---------------------------------------------------------------- Books
  reviewed('kings-men', 'books', 5, 'Shakespeare’s company, the Lord Chamberlain’s Men, took which name under James I?',
    'The King’s Men', ['The Queen’s Men', 'The Admiral’s Men', 'The Prince’s Men'], shakespeare,
    'Shakespeare Birthplace Trust: the Lord Chamberlain’s Men became the King’s Men “under the patronage of King James I”.', 'Shakespeare’s acting company'),
  reviewed('potter-publisher', 'books', 5, 'Which publisher agreed in 1902 to bring out The Tale of Peter Rabbit with colour pictures?',
    'Frederick Warne', ['John Murray', 'William Collins', 'Macmillan'], potter,
    'V&A: “In 1902, the publisher Frederick Warne agreed to publish a version with colour images.”', 'Publication of Peter Rabbit'),
  reviewed('potter-bequest', 'books', 4, 'When she died in 1943, Beatrix Potter left 14 farms and more than 4,000 acres to which organisation?',
    'The National Trust', ['English Heritage', 'The RSPB', 'The Woodland Trust'], potter,
    'V&A: when she died in 1943 she “left 14 farms and more than 4,000 acres to the National Trust.”', 'Beatrix Potter’s bequest'),

  // ------------------------------------------- Sports, games, food, music
  reviewed('marathon-1908', 'sports', 5, 'At which Olympic Games was the marathon first run over 26 miles, with a start the royal children could watch?',
    'London 1908', ['Paris 1900', 'Stockholm 1912', 'Athens 1896'], marathon,
    'World Athletics: at the 1908 London Games the distance was extended to 26 miles, with the start moved back so that children in the Royal Nursery at Windsor could see it.', 'Marathon distance history'),
  reviewed('rubik-job', 'games', 4, 'What was Ernő Rubik’s job when he built his first cube puzzle in 1974?',
    'Design teacher', ['Toy shop owner', 'Watchmaker', 'Computer programmer'], rubik,
    'The Strong National Museum of Play describes Rubik as a “Hungarian design teacher” who assembled his first cube puzzle in 1974.', 'Inventor of the Rubik’s Cube'),
  reviewed('lego-carpenter', 'games', 4, 'What was the trade of Ole Christiansen, the Dane who founded LEGO?',
    'Carpenter', ['Blacksmith', 'Printer', 'Clockmaker'], lego,
    'The Strong National Museum of Play names the founder as “Ole Christiansen, a Danish carpenter.”', 'Founder of LEGO'),
  reviewed('five-a-day-who', 'food', 4, 'The NHS 5 A Day advice follows a recommendation from which organisation?',
    'The World Health Organization', ['The United Nations Children’s Fund', 'The International Red Cross', 'The European Food Safety Authority'], fiveADay,
    'NHS: the campaign follows World Health Organization advice, which suggests a minimum of 400g of fruit and vegetables per day.', 'Basis of 5 A Day'),
  reviewed('saxophone-section', 'music', 4, 'In which section does the Philharmonia Orchestra list the saxophone?',
    'Woodwind', ['Brass', 'Percussion', 'Strings'], orchestra,
    'Philharmonia Orchestra lists the saxophone under Woodwind, with the clarinets and bassoon.', 'Orchestra sections'),
];

export const mixDepthDecember9 = Object.freeze({family: Object.freeze(family), challenge: Object.freeze(challenge)});
