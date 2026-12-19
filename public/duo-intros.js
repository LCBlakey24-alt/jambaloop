// Max and Poppy's cast, game introductions and the welcome (split from duo-scripts.js, 6 December 2026).
//
// The home screen, the game carousel and the narrator need these at once. The in-game host calls (reactions,
// commentary pools and their extra passes in host-calls-*.js) stay in duo-scripts.js, which the TV loads only once
// Sound is on (public/view-loader.js); duo-scripts.js re-exports everything here, so its importers are unchanged.
// duo-scripts.js also appends its extra skip quips to `skipQuips` below when it arrives.
import { showdownIntro } from './showdown-calls.js';

// The regular hosts introduce each game and hand over to guest presenters.
// Each exchange has a pre-recorded MP3 at public/audio/duo/<key>.mp3
// and a timed caption for every speaker, so
// the game is always playable with sound off. The hosts are original
// characters voiced with ElevenLabs library voices (not impersonations of any
// real presenter). Max matches the existing Jambaloop announcer recordings.
export const hosts = {
  max: { name: 'Max', voice: 'nrD2uNU2IUYtedZegcGx' },   // "Mark Munroe – British Radio Presenter" (upbeat)
  poppy: { name: 'Poppy', voice: 'V0cljQmo7wpx8LTdbqfJ' }, // "Vicky Cowan – Pro British Radio Presenter" (upbeat)
  // Guest commentators (original characters, not impressions of real ones).
  baz: { name: 'Baz', voice: '9rR45HW0vcBmpCbkc4m9' },     // Knockout ringside lead: "Nathaniel – Live Football Commentator"
  clive: { name: 'Clive', voice: '1TE7ou3jyxHsyRehUuMB' }, // Knockout ex-fighter pundit: "Eastend Steve"
  vince: { name: 'Vince', voice: '8oLiG8m8nM6NUEzIvzhz' }, // Quiz Race commentary box: "DJ Wibbly"
  // George voices Count Vesper in the guide, home introduction and live calls.
  vesper: { name: 'Count Vesper', voice: 'JBFqnCBsd6RMkjVDRZzb' },
};

/** Credit each character who actually speaks in this particular recording. */
export function castNames(lines) {
  const cast = new Set(lines.map(([speaker]) => speaker));
  const names = Object.keys(hosts).filter(speaker => cast.has(speaker)).map(speaker => hosts[speaker].name);
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
}

/** The regular presenters; guests take over for particular games. */
export const presenters = ['max', 'poppy'];
/** Model and settings for an upbeat, matching double act. */
export const duoVoice = { model: 'eleven_v4', settings: { stability: .35, similarity_boost: .8, style: .45, use_speaker_boost: true } };

// A short, unrecorded opening for shared seats. The illustrated guide reuses it before the game rules.
// Keep these separate from the individual recordings so their timed captions stay word for word.
export const sharedIntros = {
  relicriot: [
    ['max', 'Welcome to Relic Riot. Twelve crews enter the arena. Each crew shares one character and one hand.', 'title'],
    ['poppy', 'Anyone in your crew can pick your character. A fair draw settles clashes between crews.', 'relicbattle'],
    ['max', 'Look for your name on your phone. One crewmate plays the cards each turn, then the controls pass on.', 'crewTurn'],
  ],
  colourcircuit: [
    ['max', 'Welcome to Colour Circuit. Eight crews start with seven cards each. Only your crew sees your hand.', 'title'],
    ['poppy', 'One crewmate plays each turn. Check your phone to see who has the controls.', 'crewTurn'],
    ['max', 'Match the centre card by colour, number or symbol. Each colour has its own shape.', 'circuitmatch'],
  ],
  bank: [
    ['poppy', 'Welcome to Bank. Six crews play Higher or Lower. Your crew shares one bank and one run.', 'title'],
    ['max', 'Each time you decide, the next call passes to a crewmate. Check your phone to see who calls next.', 'crewTurn'],
  ],
  slamdeck: [
    ['max', 'Welcome to Turnbuckle Tussle. Eight stables enter the ring. Each stable shares one wrestler or one pile.', 'title'],
    ['poppy', 'Vote privately on your phones. The most votes win. Your captain breaks a tie if they backed a tied choice.', 'stableVote'],
  ],
};

export const duoIntros = {
  relicriot: [
    ['max', '[excited] Welcome to Relic Riot. Pick a hero or a monster, and keep your cards on your phone.'],
    ['poppy', '[playfully] Hit, shield, heal or draw. A go again card lets you play another, up to three in a turn.'],
    ['max', '[dramatic] Battle everyone, or Heroes against Monsters. The last one standing wins, and a storm keeps it moving.'],
    ['poppy', '[mischievously] Two to twelve players. Ready for a little trouble?'],
  ],
  slamdeck: [
    ['max', '[excited] Welcome to Turnbuckle Tussle! In Classic, your phone holds a secret pile of cartoon wrestlers.'],
    ['poppy', '[playfully] Answer the bell question fastest and you pick the stat. Get it wrong and your wrestler loses ten.'],
    ['max', '[cheerfully] Spend a lightning charge on a Signature move to twist the bout.'],
    ['poppy', '[warmly] The highest stat takes every card. Or try Main Event and take turns battling in the ring!'],
  ],
  colourcircuit: [
    ['max', '[cheerfully] Welcome to Colour Circuit. Match the centre card by colour, number or symbol.'],
    ['poppy', '[warmly] Play a card, or draw one and decide whether to use it.'],
    ['max', '[playfully] Watch the direction, plan your next colour and be the first to empty your hand.'],
    ['poppy', '[excited] Your final card is announced automatically. Let the cards fly!'],
  ],
  // Pinfall Party (13 December 2026): written only. Not recorded; the device reads it aloud if Sound is on.
  strike: [
    ['max', '[warmly] Welcome to Pinfall Party. Your phone is the ball, and the TV is the alley.'],
    ['poppy', '[playfully] Tap Stop to aim from wherever the ball starts, then stop the power bar in the perfect zone.'],
    ['max', '[excited] In Classic, strikes and spares earn bonus pins. The highest total wins!'],
    // Stage 2 (13 December 2026): written only, read by the device voice like the lines above.
    ['poppy', '[playfully] Fancy something wilder? Pick Pin Storm, Last Pin Standing or Final Pin, on your own or in teams.'],
  ],
  // The Night Broker (13 December 2026): written and captioned only. Not recorded (game-media.js awaitingRecording).
  offer: [
    ['poppy', '[warmly] Welcome to The Night Broker. It is after midnight in the station’s left-luggage hall.'],
    ['max', '[playfully] Keep one sealed locker, open the others, and weigh up the Broker’s offer on your phone.'],
    ['poppy', '[mischievously] Everyone else secretly knows one locker. They can help you, or bluff.'],
    ['max', '[confidently] Take the offer, or play on. Fictional points only. Ready?'],
  ],
  bank: [
    ['max', '[warmly] Welcome to Bank. Keep your starter or replace it once, then call Higher or Lower on your phone.'],
    ['poppy', '[playfully] Each correct call earns one point. Bank your run or keep going, but a Joker wipes your run and saved bank.'],
    ['max', '[tense] Your last Bank chance is five points short of the target. After that, push on.'],
    ['poppy', '[confidently] Reach your chosen target to win. No questions, just cards and nerve.'],
  ],
  gridgambit: [
    ["max", "[warmly] Welcome to Grid Gambit. Six topics, thirty-six tiles. Where would you start?"],
    ["poppy", "[playfully] Pick a tile on your phone. Climb a level and more points are up for grabs."],
    ["max", "[curious] What if somebody takes the one I wanted?"],
    ["poppy", "[amused] Then you should have picked it, Max. Your move!"],
  ],
  classic: [
    ['max', '[warmly] Good evening, and welcome to Classic Quiz!'],
    ['poppy', '[excited] Pick a topic, answer on your phone, and the faster you get it right, the more you score.'],
    ['max', '[proudly] No pressure, but I have already polished the trophy.'],
    ['poppy', '[laughs] He polishes it every night. Let\'s play!'],
  ],
  wheel: [
    ['poppy', '[excited] Roll up, roll up, it\'s Spin the Wheel!'],
    ['max', '[cheerfully] Before every question, we spin for a brand new category.'],
    ['poppy', '[playfully] Science, sport, history... the wheel decides, not us.'],
    ['max', '[sighs] It never listens to me anyway. Spin it!'],
  ],
  board: [
    ['max', '[excited] Welcome to Board Race!'],
    ['poppy', '[cheerfully] Roll the die and move your piece along the board. Everyone answers the square’s question for points.'],
    ['max', '[mischievously] Choose your path wisely. Some shortcuts are worth it...'],
    ['poppy', '[laughs] ...and some really are not. First to the finish wins!'],
  ],
  dice: [
    ['poppy', '[smoothly] Welcome to the Dice Rally salon.'],
    ['max', '[cheerfully] Two dice set the points multiplier for every question.'],
    ['poppy', '[playfully] A lucky roll makes it bigger, but only a right answer cashes it in.'],
    ['max', '[warmly] So be clever, and maybe a little bit lucky.'],
  ],
  knockout: [
    ['max', '[excited] Ladies and gentlemen, it\'s Knockout!'],
    ['poppy', '[cheerfully] And for this one, we\'re handing you over to our ringside commentary team.'],
    ['baz', '[shouting] Thank you, Poppy! What a night we have in store. Three hearts each, and every wrong answer costs one!'],
    ['clive', '[gruff] Lose all three and you\'re out, simple as that. I\'ve seen tougher crowds, mind.'],
    ['baz', '[excited] Last one standing takes the belt. Seconds out!'],
  ],
  punchline: [
    ['poppy', '[excited] Welcome to Punchline Party!'],
    ['max', '[cheerfully] You get a silly prompt. Write the funniest reply you can, on your phone.'],
    ['poppy', '[whispers] Then everyone votes for their favourite. Anonymously.'],
    ['max', '[laughs] So if nobody laughs at yours, nobody needs to know.'],
  ],
  cards: [
    ['max', '[excited] It\'s Fill the Blank!'],
    ['poppy', '[mischievously] You\'ve got a private hand of ridiculous phrase cards.'],
    ['max', '[cheerfully] Play the one that finishes the sentence best, then vote for the winner.'],
    ['poppy', '[laughs] We don\'t judge. The voters do.'],
  ],
  tracks: [
    ['poppy', '[excited] All aboard Fork in the Tracks!'],
    ['max', '[cheerfully] Two teams pick cards: good ones for their own track, sabotage for the other.'],
    ['poppy', '[playfully] Then the Trolley Driver pulls the lever. Everyone gets a turn driving.'],
    ['max', '[laughs] Mind the gap, everybody!'],
  ],
  bluff: [
    ['max', '[whispers] Welcome to Spot the Bluff.'],
    ['poppy', '[curious] Everyone sees the secret prompt and writes an answer. Everyone except one player.'],
    ['max', '[dramatic] They are bluffing. Read the replies and vote for the faker.'],
    ['poppy', '[mischievously] And if the bluffer is you... act natural.'],
  ],
  potato: [
    ['poppy', '[excited] It\'s Hot Potato, and things are heating up!'],
    ['max', '[cheerfully] Whoever holds the potato gets a question. Answer it right to pass it on.'],
    ['poppy', '[nervously] Keep an eye on the timer. Skipping a question leaves the potato with you.'],
    ['max', '[dramatic] Do not be holding it when time runs out!'],
  ],
  quizrace: [
    ['max', '[excited] Start your engines! It\'s Quiz Race!'],
    ['poppy', '[cheerfully] Let\'s go up to the commentary box. Vince, over to you!'],
    ['vince', '[fast, excited] Thanks, Poppy! Right answers put your foot down. Wrong answers and passes hit the brakes!'],
    ['max', '[dramatic] Up to twelve drivers. One finish line.'],
    ['vince', '[shouting] It\'s lights out... and away we go!'],
  ],
  showdown: showdownIntro,
  samepage: [
    ['max', '[warmly] Welcome to Same Page.'],
    ['poppy', '[cheerfully] Read the prompt, and write the first thing that pops into your head.'],
    ['max', '[playfully] Every player who writes the same as you earns you points.'],
    ['poppy', '[laughs] Great minds think alike. Let\'s see if yours do.'],
  ],
  spotlight: [
    ['poppy', '[dramatic] Welcome to Spotlight Wheel!'],
    ['max', '[cheerfully] Everyone takes a turn as the contestant. The wheel picks a topic, and an expert.'],
    ['poppy', '[playfully] Your expert suggests an answer first. Trust them, or go it alone.'],
    ['max', '[warmly] Either way, the spotlight is on you.'],
  ],
  brain: [
    ['max', '[curious] Welcome to Brain Ladder.'],
    ['poppy', '[cheerfully] Every level is an original puzzle, and each one is tougher than the last.'],
    ['max', '[dramatic] You have two lives. A wrong or missed answer costs one.'],
    ['poppy', '[warmly] Think carefully, and see how high you can climb.'],
  ],
  topanswers: [
    ['poppy', '[excited] Welcome to Top Answers!'],
    ['max', '[cheerfully] First, vote for the answer you genuinely like best.'],
    ['poppy', '[curious] Then predict what most of this room picked.'],
    ['max', '[laughs] No mystery survey. Just you lot!'],
  ],
  moreless: [
    ['max', 'Welcome to More or Less. Two choices, one right answer.'],
    ['poppy', 'Pick the answer on your phone before everyone locks in.'],
    ['max', 'Play for points or survive elimination. I predict a comfortable win.'],
    ['poppy', 'For everyone else, perhaps. Let us play!'],
  ],
  debate: [
    ['max','Welcome to Floor Time. Two speakers, one question.'],
    ['poppy','Take a side and win the room.'],
    ['max','Audience, vote on your phones once both speakers finish.'],
  ],
  rare: [
    ['max', '[curious] Welcome to Rare Find.'],
    ['poppy', '[cheerfully] Give a correct answer that others might not think of.'],
    ['max', '[playfully] Type one answer on your phone, in private.'],
    ['poppy', '[playfully] Dig deep, Max. Your last gem was a potato.'],
  ],
  bloodmoon: [
    ['poppy', '[nervous] This next one is not really our sort of game.'],
    ['max', '[whispers] So we are handing over to the gentleman from the old manor at Hollowmere.'],
    ['vesper', '[slow, ominous] Good evening. Hollowmere was a quiet village once. Then, one autumn, a stranger moved into the manor on the hill.'],
    ['vesper', '[whispers] Since then... people have a habit of disappearing.'],
    ['vesper', '[grave] Most of you are villagers. A few of you are vampires. By night, you choose in silence. By day, you talk, and vote to banish one of your own.'],
    ['vesper', '[slow] Can you save Hollowmere from the vampires? Or will you fall under their spell? [whispers] Trust no one.'],
  ],
  wayoff: [
    ['poppy', '[excited] Welcome to Way Off!'],
    ['max', '[cheerfully] Everyone guesses the same number, and we can all watch your guesses turning on the big screen.'],
    ['poppy', '[playfully] When the answer lands, whoever is furthest away is out.'],
    ['max', '[laughs] So you do not have to be right. You just cannot be the most wrong.'],
  ],
  catchup: [
    ['max', '[excited] Welcome to Catch Up!'],
    ['poppy', '[cheerfully] The room splits in two. One side has sixty seconds to answer as many questions as it can.'],
    ['max', '[playfully] Then the other side gets sixty seconds to beat that number.'],
    ['poppy', '[laughs] And a wrong answer freezes your whole side. So no wild guessing, Max.'],
  ],
  edge: [
    ['max', '[excited] Welcome to Tumble Tray!'],
    ['poppy', '[cheerfully] Answer a question right and you win a counter. Then drop it down a chute onto a moving shelf.'],
    ['max', '[playfully] The shelf shoves everything forward, and whatever falls off the front during your drop is yours.'],
    ['poppy', '[laughs] And look out for the gold Lighthouse token. Fifteen points, Max. Try not to faint.'],
  ],
  shade: [
    ['poppy', '[excited] Welcome to Shade, the game of colourful language!'],
    ['max', '[cheerfully] One of you gets a secret colour, and describes it in a single word.'],
    ['poppy', '[playfully] Everyone else hunts for it on the big board. The closer you land, the more you score.'],
    ['max', '[laughs] And no, you cannot just say "blue". Well. You can. Good luck with that.'],
  ],
  dontlook: [
    ['max', '[excited] This is Don\'t Look! And we mean it.'],
    ['poppy', '[cheerfully] One of you turns your back to the TV, and your team describes the word on the screen.'],
    ['max', '[playfully] Three rounds. Speaking only, then actions only, then anything goes.'],
    ['poppy', '[laughs] And absolutely no peeking. We will be watching!'],
  ],
  sketch: [
    ['poppy', '[excited] Welcome to Sketch Sprint!'],
    ['max', '[cheerfully] One player gets a secret prompt, and draws it on their phone.'],
    ['poppy', '[playfully] Everyone else watches it appear on the TV, and races to guess it.'],
    ['max', '[sighs] Last time I drew a cat, it looked like a cloud.'],
  ],
  soclose: [
    ['max', '[warmly] Welcome to So Close.'],
    ['poppy', '[cheerfully] Every answer is a number. Scroll to your best estimate and lock it in.'],
    ['max', '[playfully] Over or under doesn\'t matter. Closest wins, and an exact answer scores double.'],
    ['poppy', '[laughs] Close enough really is good enough!'],
  ],
};

/** The words as spoken: mood tags such as [laughs] guide the voice, not the caption. */
export const spoken = text => text.replace(/\[[^\]]*\]\s*/g, '').replace(/\s{2,}/g, ' ').trim();



/**
 * The Jambaloop welcome: Max and Poppy introduce the whole night once the
 * room is open. Each line names the scene the TV shows while it is spoken.
 */
export const welcomeScript = [
  ['poppy', '[excited] Hello, hello! Welcome to Jambaloop!', 'hello'],
  ['max', '[warmly] I\'m Max.', 'hello'],
  ['poppy', '[cheerfully] And I\'m Poppy. We\'re your hosts tonight!', 'hello'],
  ['max', '[conversational] Here\'s how it works. The TV is the big screen... and your phone is your controller.', 'devices'],
  ['poppy', '[laughs] No app to download, and no remote to lose down the back of the sofa.', 'devices'],
  ['max', '[curious] Anyone still joining? Scan the QR code, or type the room code into Jambaloop on your phone.', 'join'],
  ['poppy', '[cheerfully] Our captain picks the games. Swipe through them on your phone, and the TV follows along.', 'captain'],
  ['max', '[mock serious] Choose wisely, captain. [chuckles] That power will go straight to your head.', 'captain'],
  ['poppy', '[playfully] Questions pop up on the TV, and you answer on your phone. Quick AND correct scores best.', 'play'],
  ['max', '[excited] We\'ve got quizzes, races, drawing, bluffing... [laughs] and a potato that will NOT stop ticking.', 'shows'],
  ['poppy', '[warmly] Every game has its own look, and we\'ll explain each one before you play.', 'shows'],
  ['max', '[laughs] Right, that\'s quite enough from us. Captain... over to you!', 'ready'],
  ['poppy', '[excited] Let\'s PLAY!', 'ready'],
];

/** When the captain skips the welcome: one of these, picked at random. */
export const skipQuips = [
  [['max', '[surprised] Oh! Looks like this lot already know what they\'re doing.'], ['poppy', '[laughs] Fair enough. Good luck, everyone. Give it a go!']],
  [['poppy', '[mock offended] Skipping us? We had a whole dance routine!'], ['max', '[chuckles] We\'ll save it for next time. Have fun, everyone!']],
  [['max', '[impressed] Straight to the action. I like it.'], ['poppy', '[cheerfully] Off you go then, captain. Good luck!']],
];

/** When everyone connected has played before: the hosts offer a choice. */
export const welcomeBack = [
  ['poppy', '[delighted] Well, well! Look who it is. Everyone here has played before!', 'back'],
  ['max', '[playfully] So... do you want the full tour again, or shall we just crack on?', 'back'],
];
