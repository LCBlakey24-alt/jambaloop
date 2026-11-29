import { graded } from './question-grade.js';
// Jambaloop original content expansion v2 (23 November 2026).
// Stable, uncontroversial curriculum and evergreen facts; objective answers and
// alternative options require ongoing human/editorial review before a public release.
// Do not label this content as source-verified without primary-source checking.
// Further packs can be added to these four keyed dictionaries and validated in CI.
export const extraChoiceQuestions = Object.freeze({
  "language": [
    [
      "What is a word with the opposite meaning to another word called?",
      "Antonym",
      "Synonym",
      "Anagram",
      "Acronym"
    ],
    [
      "What is a word with the same or nearly the same meaning called?",
      "Synonym",
      "Antonym",
      "Homograph",
      "Prefix"
    ],
    [
      "Which punctuation mark normally ends a direct question?",
      "Question mark",
      "Full stop",
      "Comma",
      "Colon"
    ],
    [
      "Which of these words is a conjunction?",
      "Because",
      "Gently",
      "Clever",
      "Lamp"
    ],
    [
      "Which of these words is a preposition?",
      "Beneath",
      "Curious",
      "Leaping",
      "Often"
    ],
    [
      "Which of these words is an adjective?",
      "Enormous",
      "Quickly",
      "Run",
      "Yesterday"
    ],
    [
      "Which of these words is an adverb?",
      "Carefully",
      "Painter",
      "Golden",
      "Table"
    ],
    [
      "What is a common collective noun for a group of wolves?",
      "Pack",
      "Flock",
      "School",
      "Colony"
    ],
    [
      "What term describes a word that imitates a sound, such as 'buzz'?",
      "Onomatopoeia",
      "Alliteration",
      "Metaphor",
      "Palindrome"
    ],
    [
      "What do we call words that sound alike but have different meanings, such as 'sea' and 'see'?",
      "Homophones",
      "Antonyms",
      "Prefixes",
      "Anagrams"
    ],
    [
      "What is the plural of 'mouse' when referring to the animal?",
      "Mice",
      "Mouses",
      "Mices",
      "Mousen"
    ],
    [
      "Which pair of English words rhymes?",
      "Bright and night",
      "House and horse",
      "Ball and bell",
      "Cat and coat"
    ],
    [
      "Which of these words is spelt correctly?",
      "Necessary",
      "Neccessary",
      "Necassary",
      "Necesary"
    ],
    [
      "Which sentence is an instruction?",
      "Please close the door.",
      "The door is blue.",
      "Is the door closed?",
      "What a lovely door!"
    ],
    [
      "Which of these words is a personal pronoun?",
      "They",
      "Bicycle",
      "Purple",
      "Beneath"
    ],
    graded(3, [
      "What is a palindrome?",
      "A word or phrase that reads the same in reverse",
      "A word made from initials",
      "A word with two meanings",
      "A word used only in poetry"
    ]),
    graded(2, [
      "In 'The dog chased the ball', which word is the main verb?",
      "Chased",
      "Dog",
      "Ball",
      "The"
    ]),
    graded(3, [
      "What is a simile?",
      "A comparison using 'like' or 'as'",
      "A word with an opposite meaning",
      "A repeated initial sound",
      "A sentence ending in a question mark"
    ]),
    graded(4, [
      "What is the name for an abbreviated word formed from initial letters and spoken as a word?",
      "Acronym",
      "Antonym",
      "Clause",
      "Adverb"
    ]),
    graded(1, [
      "Which prefix makes 'happy' mean the opposite?",
      "Un-",
      "Pre-",
      "Re-",
      "Over-"
    ])
  ],
  "maths": [
    [
      "What is 6 multiplied by 7?",
      "42",
      "36",
      "48",
      "56"
    ],
    [
      "What is 15% of 200?",
      "30",
      "15",
      "20",
      "45"
    ],
    [
      "What is the perimeter of a rectangle 5 cm long and 3 cm wide?",
      "16 cm",
      "15 cm",
      "8 cm",
      "30 cm"
    ],
    [
      "What is 3 to the power of 4?",
      "81",
      "12",
      "64",
      "27"
    ],
    [
      "What is the next prime number after 7?",
      "11",
      "9",
      "10",
      "12"
    ],
    [
      "What is 144 divided by 12?",
      "12",
      "11",
      "14",
      "16"
    ],
    [
      "How many millilitres are in 2.5 litres?",
      "2500",
      "250",
      "25",
      "25000"
    ],
    [
      "Which fraction is equal to 0.75?",
      "3/4",
      "1/4",
      "2/3",
      "3/5"
    ],
    [
      "What is the area of a rectangle measuring 8 cm by 4 cm?",
      "32 cm²",
      "24 cm²",
      "12 cm²",
      "64 cm²"
    ],
    [
      "What is 11 squared?",
      "121",
      "22",
      "111",
      "110"
    ],
    [
      "What is the square root of 196?",
      "14",
      "12",
      "13",
      "16"
    ],
    [
      "What is the sum of the interior angles of a triangle?",
      "180°",
      "90°",
      "270°",
      "360°"
    ],
    [
      "Which of these is an even prime number?",
      "2",
      "4",
      "6",
      "8"
    ],
    [
      "What is 7 × 8 minus 6?",
      "50",
      "48",
      "54",
      "62"
    ],
    [
      "What is one third of 90?",
      "30",
      "20",
      "27",
      "45"
    ],
    graded(4, [
      "What is the value of 5 factorial (5!)?",
      "120",
      "25",
      "60",
      "720"
    ]),
    graded(3, [
      "Which number is a multiple of both 4 and 6?",
      "24",
      "14",
      "18",
      "20"
    ]),
    graded(2, [
      "What is the average of 4, 8 and 12?",
      "8",
      "6",
      "10",
      "12"
    ]),
    graded(3, [
      "If a right angle is divided into three equal parts, how large is each part?",
      "30°",
      "45°",
      "60°",
      "90°"
    ]),
    graded(4, [
      "What is the value of 2 to the power of 10?",
      "1024",
      "512",
      "1000",
      "2048"
    ]),
    graded(4, ["A theatre has 17 rows with 14 seats in each row. How many seats are there?","238","228","248","258"]),
    graded(4, ["A £48 board game is reduced by one eighth of its price. What is the new price?","£42","£40","£44","£46"]),
    graded(3, ["A game begins at 18:35 and lasts 95 minutes. What time does it finish?","20:10","19:50","20:00","20:20"]),
    graded(3, ["A quiz awards 7 points for each correct answer. How many points are earned for 13 correct answers?","91","81","84","98"])
  ],
  "general": [
    graded(2, [
      "Which compass direction is opposite north-east?",
      "South-west",
      "North-west",
      "South-east",
      "East"
    ]),
    graded(1, [
      "How many sides does an octagon have?",
      "8",
      "6",
      "7",
      "10"
    ]),
    graded(2, [
      "How many seconds are in three minutes?",
      "180",
      "120",
      "150",
      "240"
    ]),
    graded(2, [
      "What does the abbreviation 'WWW' stand for?",
      "World Wide Web",
      "Wide World Window",
      "World Wireless Web",
      "Web World Wire"
    ])
  ],
  "history": [
    graded(2, [
      "Which empire used Latin as an official language across much of Europe?",
      "Roman Empire",
      "Mongol Empire",
      "Inca Empire",
      "Aztec Empire"
    ]),
    graded(3, [
      "Which ancient civilisation is associated with the city of Sparta?",
      "Ancient Greece",
      "Ancient Egypt",
      "Ancient China",
      "Ancient Persia"
    ]),
    graded(3, [
      "In which century did the Battle of Hastings occur?",
      "11th century",
      "9th century",
      "13th century",
      "15th century"
    ]),
    graded(4, [
      "What was the name of the first human-made satellite launched in 1957?",
      "Sputnik 1",
      "Voyager 1",
      "Apollo 1",
      "Explorer 6"
    ])
  ],
  "news": [
    graded(2, [
      "Which country hosted the 2022 men's FIFA World Cup?",
      "Qatar",
      "Russia",
      "Brazil",
      "Germany"
    ]),
    graded(3, [
      "Which city hosted the Eurovision Song Contest in 2023?",
      "Liverpool",
      "Turin",
      "Malmö",
      "Rotterdam"
    ]),
    graded(4, [
      "Which country hosted the 2024 Eurovision Song Contest?",
      "Sweden",
      "Finland",
      "Norway",
      "Denmark"
    ]),
    graded(5, [
      "Which country hosted the COP29 climate summit in 2024?",
      "Azerbaijan",
      "Egypt",
      "Brazil",
      "United Kingdom"
    ])
  ],
  "christmas": [
    graded(1, [
      "Which calendar date is Christmas Eve?",
      "24 December",
      "23 December",
      "25 December",
      "26 December"
    ]),
    graded(2, [
      "Which evergreen plant is associated with red berries and Christmas decorations?",
      "Holly",
      "Lavender",
      "Daffodil",
      "Rosemary"
    ]),
    graded(2, [
      "What is the name of the main character in Dickens's A Christmas Carol?",
      "Ebenezer Scrooge",
      "Oliver Twist",
      "David Copperfield",
      "Nicholas Nickleby"
    ]),
    graded(1, [
      "Which type of baked treat is traditionally shaped like a little person at Christmas?",
      "Gingerbread man",
      "Croissant",
      "Macaron",
      "Scone"
    ])
  ],
  "entertainment": [
    graded(2, [
      "Which Pixar film features a clownfish named Marlin?",
      "Finding Nemo",
      "Up",
      "Cars",
      "Brave"
    ]),
    graded(1, [
      "Which animated film features the character Lightning McQueen?",
      "Cars",
      "Ratatouille",
      "Coco",
      "A Bug's Life"
    ]),
    graded(2, [
      "Which fictional film character carries a whip and wears a fedora?",
      "Indiana Jones",
      "James Bond",
      "Luke Skywalker",
      "Forrest Gump"
    ]),
    graded(1, [
      "What is the name of the cowboy toy in Toy Story?",
      "Woody",
      "Buzz",
      "Slinky",
      "Rex"
    ])
  ],
  "sports": [
    graded(2, [
      "In basketball, how many points is a successful free throw worth?",
      "1",
      "2",
      "3",
      "4"
    ]),
    graded(5, [
      "In swimming, which stroke is used for the first leg of an individual medley?",
      "Butterfly",
      "Backstroke",
      "Breaststroke",
      "Front crawl"
    ]),
    graded(2, [
      "In tennis, what score comes after 30 in a standard game?",
      "40",
      "35",
      "45",
      "50"
    ]),
    graded(1, [
      "In association football, how many players form a full side on the field at kick-off?",
      "11",
      "9",
      "10",
      "12"
    ])
  ],
  "geography": [
    graded(1, [
      "Which continent contains the country of Kenya?",
      "Africa",
      "Asia",
      "Europe",
      "South America"
    ]),
    graded(2, [
      "Which ocean lies to the east of Africa?",
      "Indian Ocean",
      "Pacific Ocean",
      "Arctic Ocean",
      "Southern Ocean"
    ]),
    graded(1, [
      "What is the capital city of Spain?",
      "Madrid",
      "Barcelona",
      "Seville",
      "Valencia"
    ]),
    graded(1, [
      "Which European country is shaped roughly like a boot?",
      "Italy",
      "Greece",
      "Norway",
      "Ireland"
    ])
  ],
  "science": [
    graded(1, [
      "How many legs does an adult insect normally have?",
      "6",
      "4",
      "8",
      "10"
    ]),
    graded(1, [
      "What is the chemical symbol of oxygen?",
      "O",
      "Ox",
      "Og",
      "Oy"
    ]),
    graded(1, [
      "Which organ pumps blood through the human body?",
      "Heart",
      "Liver",
      "Stomach",
      "Pancreas"
    ]),
    graded(2, [
      "What is the name of the force that attracts masses towards one another?",
      "Gravity",
      "Friction",
      "Magnetism",
      "Buoyancy"
    ])
  ],
  "food": [
    graded(2, [
      "Which grain is traditionally used to make risotto?",
      "Rice",
      "Barley",
      "Oats",
      "Rye"
    ]),
    graded(2, [
      "Which ingredient is used to give bread dough its traditional rise?",
      "Yeast",
      "Salt",
      "Vinegar",
      "Pepper"
    ]),
    graded(3, [
      "What is tofu commonly made from?",
      "Soybeans",
      "Peanuts",
      "Rice grains",
      "Coconut flesh"
    ]),
    graded(2, [
      "Which fruit is dried to make a prune?",
      "Plum",
      "Peach",
      "Apricot",
      "Cherry"
    ])
  ],
  "music": [
    graded(3, [
      "How many strings does a standard violin have?",
      "4",
      "5",
      "6",
      "8"
    ]),
    graded(4, [
      "Which symbol raises a musical pitch by one semitone?",
      "Sharp",
      "Flat",
      "Natural",
      "Rest"
    ]),
    graded(1, [
      "Which instrument is played by striking black and white keys?",
      "Piano",
      "Oboe",
      "Trumpet",
      "Flute"
    ]),
    graded(4, [
      "How many beats does a whole note usually last in 4/4 time?",
      "4",
      "1",
      "2",
      "8"
    ])
  ],
  "books": [
    graded(5, [
      "Who wrote The Wonderful Wizard of Oz?",
      "L. Frank Baum",
      "Lewis Carroll",
      "J. M. Barrie",
      "E. B. White"
    ]),
    graded(3, [
      "Which author created the character Sherlock Holmes?",
      "Arthur Conan Doyle",
      "Agatha Christie",
      "Charles Dickens",
      "H. G. Wells"
    ]),
    graded(2, [
      "Which book features a hobbit named Bilbo Baggins?",
      "The Hobbit",
      "The Lion, the Witch and the Wardrobe",
      "The Wind in the Willows",
      "Treasure Island"
    ]),
    graded(1, [
      "Which children's book features a hungry caterpillar?",
      "The Very Hungry Caterpillar",
      "The Gruffalo",
      "Matilda",
      "Charlotte's Web"
    ])
  ],
  "technology": [
    graded(4, [
      "What does PDF stand for in computing?",
      "Portable Document Format",
      "Personal Data Folder",
      "Printed Document Feature",
      "Public Design File"
    ]),
    graded(1, [
      "Which device typically converts digital documents into printed paper copies?",
      "Printer",
      "Router",
      "Microphone",
      "Projector"
    ]),
    graded(3, [
      "What does CPU stand for?",
      "Central Processing Unit",
      "Computer Power Utility",
      "Core Program Upload",
      "Central Print Unit"
    ]),
    graded(3, [
      "Which of these storage units is the largest?",
      "Gigabyte",
      "Megabyte",
      "Kilobyte",
      "Byte"
    ])
  ],
  "art": [
    graded(1, [
      "Which tool is commonly used to apply paint to canvas?",
      "Paintbrush",
      "Stapler",
      "Thermometer",
      "Compass"
    ]),
    graded(1, [
      "What is a sculpture?",
      "Three-dimensional artwork",
      "A kind of musical score",
      "A type of poem",
      "A type of digital password"
    ]),
    graded(1, [
      "Which two colours are combined in traditional pigment mixing to make purple?",
      "Red and blue",
      "Yellow and blue",
      "Red and yellow",
      "Black and white"
    ]),
    graded(2, [
      "What is a still life painting?",
      "A picture of arranged inanimate objects",
      "A painting of a moving crowd",
      "A self-portrait",
      "A map drawn to scale"
    ]),
    graded(3, [
      "Which art term means differences between light and dark tones?",
      "Contrast",
      "Perspective",
      "Symmetry",
      "Texture"
    ]),
    graded(5, [
      "What is a diptych?",
      "An artwork in two panels",
      "An artwork with five panels",
      "A circular mural",
      "A sculpture carved from one stone"
    ])
  ],
  "games": [
    graded(1, [
      "How many players are required for a standard game of noughts and crosses?",
      "2",
      "1",
      "3",
      "4"
    ]),
    graded(2, [
      "Which chess piece moves in an L-shape?",
      "Knight",
      "Bishop",
      "Rook",
      "Queen"
    ]),
    graded(1, [
      "How many faces does a standard twenty-sided role-playing die have?",
      "20",
      "12",
      "10",
      "8"
    ]),
    graded(1, [
      "What is the usual objective in a jigsaw puzzle?",
      "Fit pieces together to recreate an image",
      "Collect matching dice rolls",
      "Win the most card tricks",
      "Build the longest word"
    ]),
    graded(3, [
      "In chess, which piece can move diagonally any number of unobstructed squares?",
      "Bishop",
      "Pawn",
      "Knight",
      "King"
    ]),
    graded(4, [
      "In a standard 3 × 3 × 3 Rubik's Cube, how many face-centre pieces are there?",
      "6",
      "8",
      "12",
      "24"
    ])
  ],
  "animals": [
    graded(2, [
      "Which animal is a marsupial?",
      "Kangaroo",
      "Dolphin",
      "Ostrich",
      "Crocodile"
    ]),
    graded(1, [
      "Which animal is known for building dams from branches and mud?",
      "Beaver",
      "Otter",
      "Seal",
      "Walrus"
    ]),
    graded(2, [
      "What is the collective name commonly used for a group of lions?",
      "Pride",
      "School",
      "Flock",
      "Swarm"
    ]),
    graded(2, [
      "Which mammal uses echolocation to navigate in darkness?",
      "Bat",
      "Giraffe",
      "Zebra",
      "Elephant"
    ]),
    graded(1, [
      "Which bird cannot fly and is native to Antarctica?",
      "Emperor penguin",
      "Golden eagle",
      "Peregrine falcon",
      "Barn owl"
    ]),
    graded(1, [
      "Which insect produces honey in managed hives?",
      "Honeybee",
      "Dragonfly",
      "Butterfly",
      "Ladybird"
    ])
  ],
  "space": [
    graded(2, [
      "Which planet is closest to the Sun?",
      "Mercury",
      "Venus",
      "Earth",
      "Mars"
    ]),
    graded(1, [
      "Which planet is commonly called the Red Planet?",
      "Mars",
      "Jupiter",
      "Venus",
      "Uranus"
    ]),
    graded(1, [
      "What is the name of Earth's natural satellite?",
      "Moon",
      "Europa",
      "Titan",
      "Phobos"
    ]),
    graded(1, [
      "Which planet has the most prominent visible ring system?",
      "Saturn",
      "Mercury",
      "Venus",
      "Earth"
    ]),
    graded(2, [
      "What term describes the path an object follows around a planet or star?",
      "Orbit",
      "Axis",
      "Meridian",
      "Equator"
    ]),
    graded(1, [
      "What kind of celestial object is the Sun?",
      "Star",
      "Planet",
      "Moon",
      "Comet"
    ])
  ]
});
export const extraBooleanQuestions = Object.freeze({
  "language": [
    [
      "An antonym is a word with the opposite meaning to another word.",
      true
    ],
    [
      "A question mark is normally used to end a statement of fact.",
      false
    ],
    [
      "'They' can be used as an English pronoun.",
      true
    ],
    [
      "Every English sentence must contain exactly ten words.",
      false
    ],
    [
      "The words 'flour' and 'flower' are homophones in standard English.",
      true
    ],
    [
      "A semicolon and a comma are the same punctuation mark.",
      false
    ],
    [
      "An adjective can describe a noun.",
      true
    ],
    [
      "The word 'quickly' is usually an adverb.",
      true
    ],
    [
      "A palindrome must contain at least one number.",
      false
    ],
    [
      "The suffix '-less' can mean 'without'.",
      true
    ],
    [
      "A plural noun always refers to exactly two things.",
      false
    ],
    [
      "The word 'alphabet' is longer than the word 'letter'.",
      true
    ],
    graded(1, [
      "The plural form of the animal name 'goose' is 'geese'.",
      true
    ]),
    graded(1, [
      "An English sentence can be written as a question.",
      true
    ]),
    graded(1, [
      "A comma is the same punctuation mark as an exclamation mark.",
      false
    ])
  ],
  "maths": [
    [
      "A prime number has exactly two positive factors.",
      true
    ],
    [
      "Zero is an odd integer.",
      false
    ],
    [
      "A square has four right angles.",
      true
    ],
    [
      "The square root of 49 is 8.",
      false
    ],
    [
      "Two halves make one whole.",
      true
    ],
    [
      "The number 21 is divisible by 4.",
      false
    ],
    [
      "The perimeter of a square with side length 3 cm is 12 cm.",
      true
    ],
    [
      "The fraction 1/2 equals 0.25.",
      false
    ],
    [
      "The interior angles of a triangle add to 180 degrees.",
      true
    ],
    [
      "Ten multiplied by zero equals ten.",
      false
    ],
    [
      "Twenty-five percent is the same as one quarter.",
      true
    ],
    [
      "Every even number is a prime number.",
      false
    ],
    graded(2, [
      "The number 9 is the square of 3.",
      true
    ]),
    graded(1, [
      "Half of 30 is 20.",
      false
    ]),
    graded(1, [
      "The number 100 is a multiple of 10.",
      true
    ]),
    graded(3, ["A bag with 5 red and 15 blue counters contains 25% red counters.",true]),
    graded(4, ["The mean of 6, 12 and 21 is 14.",false]),
    graded(3, ["A rectangle measuring 11 cm by 4 cm has a perimeter of 30 cm.",true]),
    graded(3, ["Three fifths of 90 is 45.",false])
  ]
});
export const extraEstimateQuestions = Object.freeze({
  "language": [
    [
      "How many letters are in the word 'butterfly'?",
      9,
      "letters",
      0,
      20
    ],
    [
      "How many vowels (a, e, i, o, u) are in the word 'education'?",
      5,
      "vowels",
      0,
      15
    ],
    [
      "How many letters are in the word 'umbrella'?",
      8,
      "letters",
      0,
      20
    ],
    [
      "How many words are in the phrase 'the very hungry caterpillar'?",
      4,
      "words",
      0,
      12
    ],
    [
      "How many letters are in the word 'abbreviation'?",
      12,
      "letters",
      0,
      25
    ],
    graded(3, [
      "How many consonants (letters other than a, e, i, o, u) are in 'rhythm'?",
      6,
      "consonants",
      0,
      15
    ])
  ],
  "maths": [
    [
      "What is 12 multiplied by 12?",
      144,
      "",
      0,
      250
    ],
    [
      "What is 25 percent of 320?",
      80,
      "",
      0,
      200
    ],
    [
      "What is 2 raised to the power of 10?",
      1024,
      "",
      0,
      2000
    ],
    [
      "What is the sum of the whole numbers from 1 through 20?",
      210,
      "",
      0,
      400
    ],
    graded(4, [
      "What is the value of 5 factorial (5!)?",
      120,
      "",
      0,
      200
    ]),
    graded(5, [
      "How many degrees are in the interior angle sum of a pentagon?",
      540,
      "degrees",
      200,
      900
    ]),
    graded(2, ["A quiz night has 8 teams of 9 players. How many players are there altogether?",72,"players",0,150]),
    graded(4, ["A rectangular game board is 19 cm long and 12 cm wide. What is its area in square centimetres?",228,"cm²",0,500]),
    graded(3, ["How many seconds are in 13 minutes?",780,"seconds",0,1500]),
    graded(3, ["A player earns 125 points in each of 6 rounds. How many points do they earn?",750,"points",0,1500])
  ]
});
export const extraOrderQuestions = Object.freeze({
  "language": [
    [
      "Put Apple, Banana, Cherry and Date in alphabetical order.",
      "Apple",
      "Banana",
      "Cherry",
      "Date"
    ],
    [
      "Order these words by length, shortest to longest.",
      "A",
      "Bee",
      "Tree",
      "Planet"
    ],
    [
      "Alphabetise Cloud, Dawn, Fog and Rain.",
      "Cloud",
      "Dawn",
      "Fog",
      "Rain"
    ],
    [
      "Order these suffixes by number of letters, fewest first.",
      "-s",
      "-ed",
      "-ing",
      "-tion"
    ],
    [
      "Alphabetise Anchor, Brick, Circle and Dragon.",
      "Anchor",
      "Brick",
      "Circle",
      "Dragon"
    ],
    graded(1, [
      "Order these words by number of letters, shortest first.",
      "Ox",
      "Bird",
      "Horse",
      "Elephant"
    ])
  ],
  "maths": [
    [
      "Put these integers in order from smallest to largest.",
      "-5",
      "-1",
      "0",
      "7"
    ],
    [
      "Order these fractions from smallest to largest.",
      "1/8",
      "1/4",
      "1/2",
      "3/4"
    ],
    [
      "Put these powers of two in increasing order.",
      "2",
      "4",
      "8",
      "16"
    ],
    [
      "Order these measurements from smallest to largest.",
      "1 mm",
      "1 cm",
      "1 m",
      "1 km"
    ],
    [
      "Put these square numbers in increasing order.",
      "1",
      "4",
      "9",
      "16"
    ],
    graded(4, [
      "Order these factorials from smallest to largest.",
      "1!",
      "2!",
      "3!",
      "4!"
    ]),
    graded(1, ["Order these game scores from lowest to highest.","74","109","156","201"]),
    graded(2, ["Arrange these percentages from smallest to largest.","17%","28%","43%","65%"]),
    graded(3, ["Order these durations from shortest to longest.","45 seconds","2 minutes","180 seconds","4 minutes"]),
    graded(2, ["Arrange these fractions from smallest to largest.","1/10","3/10","7/10","9/10"])
  ]
});
