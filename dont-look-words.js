// Don't Look!: original word decks. Each entry is something a team can
// describe, act out or hint at without saying the word itself. Family
// friendly, British English, no brand names and no real living people.
import {familyReplayLookDecks} from './family-replay-expansion.js';
import {lookDecksDecember06, lookTopUpsDecember06} from './dont-look-depth-2026-12-06.js';
import {lookDepthDecember10} from './party-depth-2026-12-10.js';
import {lookTopUpsDecember09} from './dont-look-depth-2026-12-09.js';

const baseDecks = {
  Animals: ['Penguin', 'Giraffe', 'Hedgehog', 'Octopus', 'Kangaroo', 'Flamingo', 'Squirrel', 'Crocodile', 'Peacock', 'Hamster', 'Dolphin', 'Camel', 'Owl', 'Sloth', 'Lobster', 'Zebra', 'Seagull', 'Goldfish', 'Gorilla', 'Bat', 'Ladybird', 'Badger', 'Parrot', 'Snail', 'Walrus', 'Chameleon', 'Donkey', 'Jellyfish', 'Meerkat', 'Woodpecker', 'Polar bear', 'Caterpillar'],
  'Food and drink': ['Spaghetti', 'Pancake', 'Fish and chips', 'Ice lolly', 'Popcorn', 'Roast dinner', 'Custard', 'Sushi', 'Jacket potato', 'Candyfloss', 'Milkshake', 'Crumpet', 'Pineapple', 'Hot chocolate', 'Pizza', 'Boiled egg', 'Trifle', 'Curry', 'Toast', 'Lemonade', 'Sausage roll', 'Doughnut', 'Gravy', 'Avocado', 'Cheese on toast', 'Jelly', 'Chewing gum', 'Porridge', 'Burrito', 'Cup of tea', 'Beans on toast', 'Birthday cake'],
  'Jobs': ['Plumber', 'Lifeguard', 'Magician', 'Dentist', 'Postman', 'Astronaut', 'Hairdresser', 'Firefighter', 'Librarian', 'Chef', 'Referee', 'Lollipop lady', 'Farmer', 'Vet', 'Window cleaner', 'Bus driver', 'Pilot', 'Butcher', 'Detective', 'Lighthouse keeper', 'Stunt double', 'Weather presenter', 'Zookeeper', 'Taxi driver', 'Florist', 'Traffic warden', 'Beekeeper', 'Clown', 'Surgeon', 'Tour guide', 'Scarecrow', 'Tooth fairy'],
  'Around the house': ['Hoover', 'Toaster', 'Doorbell', 'Ironing board', 'Remote control', 'Washing line', 'Kettle', 'Umbrella', 'Tin opener', 'Loo roll', 'Alarm clock', 'Letterbox', 'Dustpan and brush', 'Hot water bottle', 'Fridge magnet', 'Shower curtain', 'Coat hanger', 'Light switch', 'Doormat', 'Rolling pin', 'Sofa cushion', 'Plug socket', 'Tea towel', 'Bunk bed', 'Wheelie bin', 'Stepladder', 'Lawnmower', 'Cheese grater', 'Bath plug', 'Smoke alarm', 'Garden gnome', 'Spare key'],
  'Act it out': ['Brushing your teeth', 'Walking a tightrope', 'Flipping a pancake', 'Riding a horse', 'Changing a nappy', 'Putting up a tent', 'Juggling', 'Rowing a boat', 'Hailing a taxi', 'Walking on hot sand', 'Blowing up a balloon', 'Threading a needle', 'Playing the drums', 'Limbo dancing', 'Stuck in a lift', 'Wrapping a present', 'Parallel parking', 'Skipping with a rope', 'Milking a cow', 'Ice skating', 'Taking a selfie', 'Catching a fish', 'Lifting weights', 'Pulling a cracker', 'Doing the washing up', 'Moonwalking', 'Sneezing', 'Building a snowman', 'Conducting an orchestra', 'Walking a big dog', 'Eating a hot chilli', 'Tiptoeing past someone asleep'],
  'Places': ['Lighthouse', 'Funfair', 'Car wash', 'Library', 'Swimming pool', 'Castle', 'Airport', 'Petrol station', 'Zoo', 'Campsite', 'Desert island', 'Chip shop', 'Museum', 'Bowling alley', 'Train station', 'Farm', 'Dentist’s waiting room', 'Volcano', 'Garden centre', 'Ice rink', 'Rainforest', 'Seaside pier', 'Car boot sale', 'School assembly', 'North Pole', 'Haunted house', 'Supermarket checkout', 'Roundabout', 'Allotment', 'Cinema', 'Skate park', 'Treehouse'],
  'Sport and games': ['Penalty shoot-out', 'Hopscotch', 'Tug of war', 'Table tennis', 'Egg and spoon race', 'Snooker', 'Trampoline', 'Hide and seek', 'Darts', 'Synchronised swimming', 'Sack race', 'Karate', 'Rounders', 'Hula hoop', 'Pole vault', 'Musical chairs', 'Crazy golf', 'Arm wrestling', 'Leapfrog', 'Curling', 'Pillow fight', 'Rock paper scissors', 'Conkers', 'Bobsleigh', 'Thumb war', 'Relay race', 'Dodgeball', 'Cartwheel', 'Marbles', 'Welly throwing', 'Three-legged race', 'Paper aeroplane'],
  Backstage: [
    'Pulling a curtain', 'Fitting a wig', 'Taking a bow', 'Moving the scenery',
    'Tuning a violin', 'Tugging puppet strings', 'Opening a trapdoor', 'Painting a backdrop',
    'Aiming a spotlight', 'Twirling a feather boa', 'Blowing a trumpet', 'Fitting a false moustache',
    'Applying stage make-up', 'Playing a drum roll', 'Swishing a cloak', 'Balancing a prop tray',
    'Unfolding a music stand', 'Tap dancing', 'Pinning a costume', 'Winding a music box',
    'Waving from the balcony', 'Making a puppet wave', 'Folding a paper crown', 'Opening a folding fan',
  ],
  'Out and about': ['Traffic jam', 'Rainbow', 'Picnic', 'Hot air balloon', 'Sandcastle', 'Pothole', 'Zebra crossing', 'Bonfire night', 'Thunderstorm', 'Ice cream van', 'Scarecrow festival', 'Double-decker bus', 'Speed bump', 'Puddle', 'Fireworks', 'Queue', 'Postbox', 'Snowball fight', 'Sunburn', 'Bouncy castle', 'Roadworks', 'Pigeon', 'Deckchair', 'Kite', 'Car alarm', 'Windmill', 'Bus stop', 'Shooting star', 'Lost glove', 'Fancy dress', 'Wedding', 'Camping in the rain'],
};
export const lookDecks = Object.freeze(Object.fromEntries(Object.entries({...baseDecks, ...lookDecksDecember06})
  .map(([name, words]) => [name, Object.freeze([...words, ...(familyReplayLookDecks[name] ?? []), ...(lookTopUpsDecember06[name] ?? []), ...(lookTopUpsDecember09[name] ?? []), ...(lookDepthDecember10[name] ?? [])])])));
