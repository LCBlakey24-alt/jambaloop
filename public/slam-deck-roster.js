// Turnbuckle Tussle's starter roster: 20 original, family-friendly cartoon wrestlers.
// Source: docs/BRIEF_SLAM_DECK_2026-12-13.md (owner approved the build on 13 December 2026).
// Every wrestler's five stats add up to 350, so no card beats another on everything.
// Shared by the server engine and the phone/TV view: it holds only public card faces.

export const STATS = Object.freeze(['power', 'speed', 'agility', 'stamina', 'crowd']);
export const STAT_LABELS = Object.freeze({power:'Power', speed:'Speed', agility:'Agility', stamina:'Stamina', crowd:'Crowd'});
export const STAT_BUDGET = 350;

// Crowd Roar and Rain Delay switch the bout to a stat few rivals are strong in, so they spend two Signature charges
// (balance pass, 13 December 2026). Ramp Rocket switches to Agility, where many rivals peak, so it costs one.
const TWO_CHARGE = new Set(['crowd-roar', 'rain-delay']);

const wrestler = (id, name, gimmick, [power, speed, agility, stamina, crowd], special, specialName, specialText, colours) =>
  Object.freeze({id, name, gimmick, stats:Object.freeze({power, speed, agility, stamina, crowd}),
    special:Object.freeze({id:special, name:specialName, text:specialText, chooserOnly:special === 'curious-cat', cost:TWO_CHARGE.has(special) ? 2 : 1}),
    colours:Object.freeze(colours)});

// colours: [card plate, accent] for the belt-plate card frame.
export const ROSTER = Object.freeze([
  wrestler('granite-gran', 'Granite Gran', 'Retired stonemason in her seventies who still lifts the kerbstones herself',
    [95, 55, 48, 89, 63], 'cuppa-break', 'Cuppa Break', 'If you lose, keep Gran: she goes to the bottom of your pile.', ['#8a8f98', '#f2c14e']),
  wrestler('polite-yeti', 'The Polite Yeti', 'Huge, fluffy and terribly sorry about all of it',
    [95, 61, 36, 79, 79], 'after-you', 'After You', 'You win any tie this bout.', ['#7fc8f8', '#ffffff']),
  wrestler('dot-dynamo', 'Dot Dynamo', 'Wheelchair high-flyer who launches off the ropes with built-in ramp rails',
    [47, 91, 91, 60, 61], 'ramp-rocket', 'Ramp Rocket', 'Change the bout stat to Agility.', ['#ff5d8f', '#ffe66d']),
  wrestler('marmalade-max', 'Marmalade Max', 'Ginger tomcat who always lands on his feet',
    [31, 90, 94, 55, 80], 'curious-cat', 'Curious Cat', 'First striker only: before choosing, privately see one rival’s card.', ['#ff9f1c', '#2ec4b6']),
  wrestler('turbo-tortoise', 'Turbo Tortoise', 'The slowest wrestler in the league, and proud of it',
    [86, 30, 65, 89, 80], 'slow-and-steady', 'Slow and Steady', 'If the bout stat is Speed, the lowest Speed wins.', ['#6a994e', '#f2e8cf']),
  wrestler('masked-librarian', 'The Masked Librarian', 'Mysterious, organised and very strict about noise',
    [60, 92, 93, 48, 57], 'shh', 'Shh!', 'Cancel every other special this bout.', ['#5e548e', '#e0b1cb']),
  wrestler('glitter-goliath', 'Glitter Goliath', 'Giant showman in a sequinned cape',
    [94, 43, 57, 62, 94], 'crowd-roar', 'Crowd Roar', 'Change the bout stat to Crowd. Costs 2 charges.', ['#c77dff', '#ffd6ff']),
  wrestler('neon-nightjar', 'Neon Nightjar', 'Masked flyer who only comes out under the arena lights',
    [50, 88, 92, 48, 72], 'night-flight', 'Night Flight', '+15 Agility this bout.', ['#3a0ca3', '#4cc9f0']),
  wrestler('hailstorm-hattie', 'Hailstorm Hattie', 'Weather presenter by day, whirlwind by night',
    [88, 95, 79, 40, 48], 'cold-snap', 'Cold Snap', 'Every rival’s bout stat −8.', ['#48cae4', '#caf0f8']),
  wrestler('iron-pudding', 'Iron Pudding', 'Soft in the middle, impossible to knock down',
    [86, 31, 66, 92, 75], 'wobble', 'Wobble', 'If you would lose, the bout becomes a stand-off.', ['#bc6c25', '#fefae0']),
  wrestler('jetpack-juno', 'Jetpack Juno', 'Rocket engineer with a running-blade leg who built her own entrance',
    [42, 92, 85, 49, 82], 'afterburner', 'Afterburner', '+12 to your bout stat if it is Speed or Agility.', ['#ef233c', '#edf2f4']),
  wrestler('banjo-bouncer', 'Banjo the Bouncer', 'Gentle giant who minds the door at the village dance',
    [93, 59, 48, 84, 66], 'not-on-the-list', 'Not on the List', '+12 Power this bout.', ['#283618', '#dda15e']),
  wrestler('captain-compost', 'Captain Compost', 'Allotment champion who never runs out of energy',
    [77, 62, 69, 90, 52], 'second-wind', 'Second Wind', '+20 to your bout stat if you have the fewest cards (or equal fewest).', ['#588157', '#a3b18a']),
  wrestler('pixel-pirate', 'Pixel Pirate', 'Speed-running gamer with a cardboard cutlass',
    [36, 95, 91, 33, 95], 'loot-drop', 'Loot Drop', 'If you win, also take the bottom card of the biggest rival pile.', ['#06d6a0', '#073b4c']),
  wrestler('duchess-drizzle', 'Duchess Drizzle', 'Never leaves home without an umbrella, or a plan',
    [50, 65, 70, 89, 76], 'rain-delay', 'Rain Delay', 'Change the bout stat to Stamina. Costs 2 charges.', ['#457b9d', '#f1faee']),
  wrestler('professor-pretzel', 'Professor Pretzel', 'Yoga teacher who can tie herself in knots',
    [53, 75, 93, 63, 66], 'knot-trick', 'Knot Trick', 'The rival with the best bout stat loses 12.', ['#e76f51', '#f4a261']),
  wrestler('thunderwool', 'Thunderwool', 'Sheep farmer with a very solid fleece',
    [94, 89, 45, 67, 55], 'stampede', 'Stampede', '+10 to your bout stat if it is Power or Stamina.', ['#495057', '#f8f9fa']),
  wrestler('kettlebell-kai', 'Kettlebell Kai', 'Gym coach who counts every rep out loud',
    [86, 69, 57, 81, 57], 'tag-partner', 'Tag Partner', 'Add a quarter of your next card’s bout stat (rounded down).', ['#f77f00', '#003049']),
  wrestler('moonbeam-mabel', 'Moonbeam Mabel', 'Stargazer who does everything upside down',
    [46, 89, 94, 44, 77], 'topsy-turvy', 'Topsy-Turvy', 'The lowest bout stat wins this bout.', ['#22223b', '#f2e9e4']),
  wrestler('sir-scone', 'Sir Scone', 'Knight of the tea room, polite to a fault',
    [61, 90, 67, 37, 95], 'jam-tomorrow', 'Jam Tomorrow', 'If you lose, gain one Signature charge (and the one you spent comes back).', ['#9d0208', '#ffba08']),
]);

export const wrestlerById = new Map(ROSTER.map(item => [item.id, item]));
/** A card instance id is `<wrestler id>.<copy>`; two copies of the roster are used for 5–8 players. */
export const wrestlerOf = cardId => wrestlerById.get(String(cardId).split('.')[0]);
