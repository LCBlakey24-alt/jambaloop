// Family opinion prompts. There is no answer key: the audience chooses who made the better case.
// IDs and choice positions identify played matchups. Append new choices without reordering existing ones.
// The first two positions on migrated prompts correspond to the former fixed pairing.
import {familyDebateExpansion} from './debate-replay-expansion.js';
import {familyDebateDepth} from './debate-depth-2026-11-30.js';
import {familyPartyDepthDebates} from './family-party-depth-2026-12-01.js';
import {familyDilemmas} from './debate-family-dilemmas.js';

export const debateScenarios = [
  {
    id: 'long-weekend', legacy: 'The best family holiday',
    premise: 'Your family has one long weekend away. Where should everyone go?',
    choices: ['A theme park', 'A beach house', 'A lakeside campsite', 'A castle sleepover', 'A city food festival'],
  },
  {
    id: 'lucky-tickets', legacy: 'One free ticket',
    premise: 'Your friends have won a whole row of tickets for Friday night. Which event should they pick?',
    choices: ['A concert by their favourite band', 'A cup final', 'A live magic show', 'An outdoor film premiere', 'A theatre musical'],
  },
  {
    id: 'rainy-reunion', legacy: 'The best rainy afternoon',
    premise: 'Rain has cancelled the family picnic. What should everyone do indoors instead?',
    choices: ['A board game tournament', 'A film marathon', 'A team bake-off', 'A living-room treasure hunt', 'A kitchen disco'],
  },
  {
    id: 'dinner-help', legacy: 'Your dream kitchen perk',
    premise: 'Twelve relatives are coming for dinner. Which kitchen helper should you book for the evening?',
    choices: ['A chef to cook the meal', 'A crew to handle the washing-up', 'A baker to make dessert', 'A host to keep everyone entertained', 'A shopper to find every ingredient'],
  },
  {
    id: 'scenic-route', legacy: 'The best way to explore',
    premise: 'Your friends want the journey to be the holiday. How should they explore the coast?',
    choices: ['A train with picture windows', 'A road trip in a campervan', 'A cycling tour between villages', 'A sailing trip from port to port', 'A walking holiday along the cliffs'],
  },
  {
    id: 'everyday-magic', legacy: 'One tiny superpower',
    premise: 'A travelling magician lends you one everyday power until Friday. Which one is worth having?',
    choices: ['Instantly find anything you lost', 'Always arrive just as the bus does', 'Grow a ripe snack from any seed', 'Understand what pets are saying', 'Make any queue move twice as fast'],
  },
  {
    id: 'birthday-bakery', legacy: 'The perfect birthday cake',
    premise: 'The bakery will make one enormous birthday cake for the whole street. What should it be?',
    choices: ['Chocolate fudge with a gooey middle', 'Lemon drizzle with a crunchy top', 'Strawberry shortcake with fresh cream', 'Spiced carrot cake with orange icing', 'A rainbow sponge with six layers'],
  },
  {
    id: 'best-seat', legacy: 'The best seat',
    premise: 'A new musical opens tonight. Every seat costs the same. Where would you watch it from?',
    choices: ['The very front row', 'The front rail of the balcony', 'The centre of the stalls', 'A private box at the side', 'A standing spot beside the band'],
  },
  {
    id: 'saturday-lesson', legacy: 'A free Saturday lesson',
    premise: 'The community centre has one Saturday to turn total beginners into performers or makers. What should it teach?',
    choices: ['Pottery on a wheel', 'Salsa dancing', 'Circus juggling', 'Making hand-pulled noodles', 'Recording sound effects for films'],
  },
  {
    id: 'wild-neighbour', legacy: 'One wild neighbour',
    premise: 'You are writing a cartoon about a block of flats. Which animal should move in next door?',
    choices: ['A parrot who repeats the gossip', 'A penguin who loves to explore', 'A fox who invents gadgets', 'An owl who runs a midnight café', 'An octopus who plays in a band'],
  },
  {
    id: 'field-trip', legacy: 'A school trip for grown-ups',
    premise: 'Your old classmates have hired a coach for a reunion. Which behind-the-scenes tour should they book?',
    choices: ['A space centre', 'A chocolate factory', 'A film effects workshop', 'A theatre costume department', 'A wildlife rescue centre'],
  },
  {
    id: 'picnic-map', legacy: 'A perfect picnic spot',
    premise: 'Three generations are packing a picnic for a sunny afternoon. Where should they spread the blanket?',
    choices: ['A grassy riverbank', 'A hilltop with a view', 'A sheltered orchard', 'A bandstand in the park', 'A quiet cove on the beach'],
  },
  {
    id: 'holiday-keepsake', legacy: 'Keep one holiday tradition',
    premise: 'Your cousins want a keepsake from every holiday. Which tradition should they start?',
    choices: ['Send a postcard to their future selves', 'Choose one tiny local souvenir', 'Record a one-minute holiday film', 'Learn a recipe to cook back home', 'Sketch a page in a shared notebook'],
  },
  {
    id: 'unusual-stay', legacy: 'A surprise weekend away',
    premise: 'Your usual hotel is full. Which unusual place should your group book for the night?',
    choices: ['A treehouse with a rope bridge', 'A lighthouse above the waves', 'A railway carriage in a meadow', 'A houseboat with a roof terrace', 'A windmill above the fields'],
  },
  {
    id: 'midnight-menu', legacy: 'The best midnight snack',
    premise: 'Your friends are six episodes into a sleepover marathon. What should go on the midnight snack tray?',
    choices: ['Hot buttered toast', 'Bowls of crunchy cereal', 'A mountain of popcorn', 'Mini cheese toasties', 'Fruit skewers with chocolate dip'],
  },
  {
    id: 'spare-room', legacy: 'One extra room at home',
    premise: 'Your household has cleared out the spare room. What should it become for everyone to share?',
    choices: ['A tiny cinema', 'A games room', 'A soundproof music studio', 'A sunny indoor garden', 'A workshop for messy projects'],
  },
  {
    id: 'city-break',
    premise: 'Your friends have saved for one city break. Travel costs are covered. Which city gets the group booking?',
    choices: ['Lisbon', 'Kyoto', 'Mexico City', 'Barcelona', 'Edinburgh'],
  },
  {
    id: 'last-rehearsal',
    premise: 'The village talent show needs a closing act. What should your neighbours learn in a week?',
    choices: ['A synchronised umbrella dance', 'A shadow-puppet adventure', 'A bucket-drumming routine', 'A kitchen-tool orchestra', 'A glow-in-the-dark juggling act'],
  },
  {
    id: 'park-budget',
    premise: 'The local park has room for one new attraction. What should the neighbourhood build?',
    choices: ['A winding miniature railway', 'An outdoor stage for local acts', 'A beginners’ skate trail', 'A wildlife pond with a viewing deck', 'A picnic shelter with giant games'],
  },
  {
    id: 'time-capsule',
    premise: 'Your street is sealing a time capsule for fifty years. What should go in to show what life was like?',
    choices: ['A recording of a normal school run', 'A book of favourite family recipes', 'A street map drawn by the children', 'A collection of local shop receipts', 'A photo of every front door'],
  },
  {
    id: 'library-after-dark',
    premise: 'The library is staying open late for one night. What should bring the whole town through the door?',
    choices: ['A mystery hunt through the shelves', 'A torchlit storytelling circle', 'A comic-making workshop', 'An open mic for local writers', 'A book-themed costume parade'],
  },
  {
    id: 'ferry-to-fair',
    premise: 'A ferry ride to the summer fair takes an hour. What should passengers find on the top deck?',
    choices: ['An acoustic band', 'A mural everyone can paint', 'A wildlife spotting station', 'A travelling ice cream cart', 'A table-football tournament'],
  },
  {
    id: 'museum-sleepover',
    premise: 'The museum has invited your group for a sleepover. Which gallery should you wake up in?',
    choices: ['The dinosaur hall', 'The spaceflight gallery', 'The vintage toy workshop', 'The ocean exploration wing', 'The room of giant musical instruments'],
  },
  {
    id: 'family-final',
    premise: 'Your street is filming its own game show. What should the two finalist families do for the trophy?',
    choices: ['Build a bridge from paper', 'Invent a jingle for the street', 'Use a toy crane to stack cups', 'Race to solve a giant puzzle', 'Decorate a cake against the clock'],
  },
  ...familyDebateExpansion,
  ...familyDebateDepth,
  ...familyPartyDepthDebates,
  ...familyDilemmas,
];
