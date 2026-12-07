import { showdownCalls } from './showdown-calls.js';
import { fifthPass, sixthPass } from './host-calls-2026-12-01b.js';
import { recordedStaged } from './host-calls-2026-12-26.js';
import { afterHoursModes } from './game-config.js';
import { knockoutOpening, moreBoard, moreCatchup, moreClose, moreKnockout, moreMoments, moreRace, moreReactions, moreSkipQuips, moreVesper, moreWayoff, newMoments, fourthPass, secondPass, showBeats, thirdPass } from './host-calls-2026-12-01.js';

import { skipQuips } from './duo-intros.js';

// The cast, introductions and welcome live in duo-intros.js (loaded with the home screen); this file holds the
// in-game host calls and is loaded by the TV only when Sound is on.
export { castNames, duoIntros, duoVoice, hosts, presenters, skipQuips, spoken, welcomeBack, welcomeScript } from './duo-intros.js';

/**
 * Short reactions during quiz rounds, one host at a time. Recorded as
 * react-<kind>-<n>. They never name players or read anything players typed.
 */
export const reactions = {
  nobody: [
    ['max', '[surprised] Ooh. Nobody got that one!'],
    ['poppy', '[laughs] Not a single one of you! Moving swiftly on.'],
    ['max', '[sighs] A clean sweep... of wrong answers.'],
    ['poppy', '[gasps] Oh! That one fooled the lot of you.'],
    ['max', "[chuckles] Zero. Nil. Nothing. We'll say no more about it."],
  ],
  everybody: [
    ['poppy', '[impressed] Everybody got that one! Too easy?'],
    ['max', '[delighted] A full house! Well done, all of you.'],
    ['poppy', '[excited] Every single one of you! Show-offs.'],
    ['max', "[laughs] All correct! Right, they're getting harder."],
    ['poppy', '[proudly] Top marks all round. Look at you all!'],
  ],
  onlyone: [
    ['max', '[impressed] Only one of you got that. Take a bow!'],
    ['poppy', '[whispers] Just one correct answer. [normal] Somebody\'s been revising.'],
    ['max', '[chuckles] One of you knew it. The rest of you... did not.'],
    ['poppy', '[impressed] One lonely correct answer. Well played, you.'],
    ['max', '[amused] A single right answer. Everyone else, have a quiet word with yourselves.'],
  ],
  streak: [
    ['poppy', '[excited] Somebody is on a roll! That\'s three in a row.'],
    ['max', '[impressed] Three in a row for someone. Can anybody stop them?'],
    ['max', "[excited] Somebody's flying! That's another one in a row."],
    ['poppy', '[playfully] We have a hot streak. Somebody stop them, please.'],
  ],
  noanswers: [
    ['max', '[curious] Hello? Anyone there? Nobody answered that one.'],
    ['poppy', '[laughs] No answers at all. Were you all making tea?'],
    ['poppy', '[curious] Nothing? Not even a guess? A guess costs nothing!'],
    ['max', "[chuckles] Complete silence. I'll take that as a no, then."],
  ],
  final: [
    ['poppy', '[dramatic] Last question! It all comes down to this.'],
    ['max', '[excited] Final question, everybody. Make it count!'],
    ['max', '[dramatic] This is it. One question left.'],
    ['poppy', '[excited] Last one! Everything to play for.'],
  ],
  knockedout: [
    ['max', '[dramatic] And down they go! We have a knockout.'],
    ['poppy', '[mock sad] Oh no! Somebody is out of hearts.'],
    ['poppy', "[gasps] And that's a knockout! Thank you for playing."],
    ['max', '[sighs] Out of hearts. It happens to the best of us.'],
  ],
  halfway: [
    ['poppy', '[cheerfully] That\'s the halfway point. Still anybody\'s game!'],
    ['max', '[warmly] Halfway there. Plenty of time to catch up.'],
    ['max', "[cheerfully] Half-time! No oranges, I'm afraid."],
    ['poppy', "[warmly] Halfway. If you're behind, now's the moment."],
  ],
};

/**
 * Knockout belongs to Baz and Clive: their versions of the round reactions,
 * as short two-man exchanges. Recorded as react-ko-<kind>-<n>.
 */
export const knockoutReactions = {
  nobody: [
    [['baz', '[shouting] Oh! Nobody saw that one coming!'], ['clive', '[chuckles] They\'ve all walked straight into it.']],
    [['baz', '[excited] A hit on every single player!'], ['clive', '[gruff] That\'ll sting in the morning.']],
  ],
  everybody: [
    [['baz', '[impressed] Everybody ducks it! Not a scratch on anyone.'], ['clive', '[gruff] Too easy, that. Make \'em sweat.']],
    [['baz', '[excited] Clean round! Every heart still beating.'], ['clive', '[chuckles] Won\'t last.']],
  ],
  onlyone: [
    [['baz', '[shouting] Only one of them stays on their feet!'], ['clive', '[impressed] Now that is a proper champion\'s answer.']],
  ],
  knockedout: [
    [['baz', '[shouting] And they\'re DOWN! That is a knockout!'], ['clive', '[gruff] Stay down, son. It\'s over.']],
    [['baz', '[excited] Three hearts gone! We\'ve lost one!'], ['clive', '[sighs] Good effort. Shame about the answers.']],
    [['baz', '[shouting] Out for the count! Ring the bell!'], ['clive', '[chuckles] I felt that one from here.']],
  ],
  final: [
    [['baz', '[dramatic] This is it. The final round!'], ['clive', '[gruff] Leave nothing in the corner.']],
  ],
  decider: [
    [['baz', '[serious] This is it. Sixty questions, and they are still standing.'], ['clive', '[gruff, quiet] One final question. Closest guess wins. Last one counts.']],
  ],
  levelup: [
    [['baz', '[excited] Ding ding! New level, and the questions just got harder!'], ['clive', '[gruff] Now we find out who has been coasting.']],
    [['baz', '[shouting] Next level! The gloves are coming off!'], ['clive', '[chuckles] About time. That last lot was a warm-up.']],
  ],
  firstround: [
    [['baz', '[shocked] I do not believe it! Three questions, and it is all over!'], ['clive', '[laughs] I had not even sat down.']],
    [['baz', '[laughs] Well, that happened quickly! The fastest knockout there can be!'], ['clive', '[gruff] Shortest fight I have ever seen. Somebody put the kettle back on.']],
  ],
  halfway: [
    [['baz', '[excited] We\'re halfway through this bout!'], ['clive', '[gruff] And some of \'em are hanging on by a thread.']],
  ],
  noanswers: [
    [['baz', '[surprised] Nobody threw a punch! Not one answer.'], ['clive', '[gruff] You can\'t win it from your stool.']],
  ],
  streak: [
    [['baz', '[excited] Three in a row for somebody. They are on fire!'], ['clive', '[impressed] Float like a butterfly, that one.']],
  ],
};

/** Vince calls Quiz Race from the commentary box. Recorded as react-race-<kind>-<n>. */
export const raceCalls = {
  start: [
    ['vince', '[shouting] Lights out and away we go!'],
    ['vince', '[fast, excited] And they\'re off! What a start!'],
  ],
  lead: [
    ['vince', '[shouting] We have a new leader!'],
    ['vince', '[fast, excited] Oh, what a move! That is the lead changing hands!'],
    ['vince', '[excited] Up the inside, and into first place!'],
  ],
  close: [
    ['vince', '[fast, excited] There is nothing in it at the front. Nothing!'],
    ['vince', '[excited] Wheel to wheel! This is brilliant!'],
  ],
  ram: [
    ['vince', '[shouting] Ooh! Contact! That is a big hit!'],
    ['vince', '[fast, excited] They\'ve been shunted! Is that allowed? It is in this race!'],
    ['vince', '[laughs] A little bump never hurt anyone, ladies and gentlemen!'],
  ],
  boost: [
    ['vince', '[shouting] They\'ve hit the boost! Look at them go!'],
    ['vince', '[fast, excited] Boost deployed! That is a rocket ship!'],
  ],
  miss: [
    ['vince', "[laughs] A swing and a miss! Nobody there, and that nudge is gone for good."],
    ['vince', "[amused] They have nudged nobody at all! What a waste."],
  ],
  fire: [
    ['vince', "[shouting] Five in a row! That kart is on fire!"],
    ['vince', "[fast, excited] Flames out of the back! Somebody is on a serious run!"],
  ],
  blocked: [
    ['vince', "[shouting] Shield up! That ram bounces straight off!"],
    ['vince', "[laughs] Denied! Nothing gets through that shield."],
  ],
  turbo: [
    ['vince', "[fast, excited] Three in a row! That is a turbo earned!"],
    ['vince', "[excited] Somebody knows their stuff. Extra boost in the tank!"],
  ],
  sprint: [
    ['vince', "[shouting] Final sprint! Every right answer counts double... well, nearly!"],
    ['vince', "[fast, excited] Into the last stretch we go! This is where it's won!"],
  ],
  finish: [
    ['vince', '[shouting] The chequered flag! What a race!'],
    ['vince', '[shouting] They take the win! Absolutely sensational!'],
  ],
};

/** Every reaction take by recording key, as a list of lines. */
// Bloodmoon: Count Vesper narrates the public beats only. No line identifies
// a player or their hidden role; every line is fixed text recorded in advance.
export const bloodmoonCalls = {
  roles: [
    ['vesper', '[slow, ominous] Look at your phone. Learn what you are. [whispers] And tell no one.'],
    ['vesper', '[grave] Your fate has been dealt. Keep it close.'],
  ],
  night: [
    ['vesper', '[restrained] Night falls on Hollowmere. Make your choice in silence.'],
    ['vesper', '[whispers] The moon rises. Eyes on your own phone.'],
    ['vesper', '[ominous] Darkness. And something in it is hungry.'],
    ['vesper', '[slow] Another night. [whispers] Choose carefully. Someone is choosing you.'],
    ['vesper', '[whispers] Hush now. The village sleeps. Not all of it.'],
  ],
  bitten: [
    ['vesper', '[grave] Dawn breaks. And one of you... did not wake.'],
    ['vesper', '[slow, ominous] The vampires have fed. The village is one fewer.'],
    ['vesper', '[grave] Another empty house. How sad. How delicious.'],
    ['vesper', '[grave] Morning comes, but not for everyone.'],
  ],
  safe: [
    ['vesper', '[surprised] Dawn. And every one of you still breathes. [ominous] For now.'],
    ['vesper', '[slow] Nobody was taken in the night.'],
    ['vesper', '[amused] A quiet night. The vampires go hungry. They will not like that.'],
  ],
  day: [
    ['vesper', '[ominous] The sun is up. Now... who among you is a vampire?'],
    ['vesper', '[slow] Talk. Accuse. Defend yourselves. [whispers] One of you is lying.'],
    ['vesper', '[grave] Look around the fire. Someone in Hollowmere has a secret.'],
    ['vesper', '[amused] Such friendly faces. Which one has blood on its teeth?'],
  ],
  vote: [
    ['vesper', '[grave] The bell has rung. Who will Hollowmere banish? Vote on your phone.'],
    ['vesper', '[slow, ominous] Cast your vote on your phone. A tie, and nobody leaves.'],
    ['vesper', '[whispers] Decide. And pray that you are right.'],
  ],
  caught: [
    ['vesper', '[surprised] A vampire! You have caught one. [ominous] How unfortunate.'],
    ['vesper', '[grave] Your vote sent a vampire away. Well done, village.'],
    ['vesper', '[slow] One of mine is gone. You are sharper than you look.'],
  ],
  wrong: [
    ['vesper', '[sighs] Banished. But that was no vampire. [amused] What a pity.'],
    ['vesper', '[slow, ominous] An innocent, cast out. The vampires are grateful.'],
    ['vesper', '[whispers] Wrong. Somewhere in this room, somebody is smiling.'],
  ],
  nobody: [
    ['vesper', '[amused] Nobody is banished. The village cannot agree.'],
    ['vesper', '[ominous] Nobody goes. Darkness will decide for you.'],
  ],
  onevampire: [
    ['vesper', '[grave] One vampire remains. [whispers] Find it, before it finds you.'],
  ],
  village: [
    ['vesper', '[sighs] The last vampire is gone. The village wins. [slow] Sleep well. If you can.'],
    ['vesper', '[grave] It is over. The sun rises on a safe village. I shall be going.'],
  ],
  vampires: [
    ['vesper', '[laughs darkly] The vampires win. The night belongs to us.'],
    ['vesper', '[slow, ominous] Too late, village. [whispers] Goodnight.'],
  ],
};

/**
 * Board Race: Max and Poppy call the public moments on the board. They never
 * say what a 50/50 removed. Recorded as react-board-<kind>-<n>.
 */
export const boardCalls = {
  corner: [
    ['poppy', "[excited] Bang on the corner! That's a power-up in the bag."],
    ['max', "[impressed] Landed right on the corner. Lovely. Collect your power-up."],
    ['poppy', "[delighted] A perfect landing! One shiny power-up for you."],
  ],
  junction: [
    ['max', "[curious] The junction. Power Lane, or the Question Trail? Choose wisely."],
    ['poppy', "[playfully] Decision time. Short and risky, or the long way round?"],
    ['max', '[curious] Two ways to go. Which path is yours?'],
  ],
  fifty: [
    ['poppy', "[whispers] Fifty-fifty played. [normal] Somebody's got an easier job now."],
    ['max', "[amused] A fifty-fifty! Two wrong answers have just left the building."],
  ],
  skip: [
    ['max', "[surprised] New question! That one's gone in the bin."],
    ['poppy', "[laughs] Didn't fancy that one? Fair enough. Here's another."],
  ],
  points: [
    ['poppy', "[excited] Double points are in play! This one really counts."],
    ['max', "[dramatic] Double or... well, double or nothing. Double points!"],
  ],
  half: [
    ['max', "[mock shocked] Ooh! Half points for a rival. That's not very friendly."],
    ['poppy', "[gasps] Half points! Somebody has just made an enemy."],
  ],
  finish: [
    ['poppy', "[excited] Into the centre! We have a winner!"],
    ['max', "[delighted] Home! That is the race, ladies and gentlemen."],
  ],
};

/** Way Off: the furthest guess goes. Recorded as react-wayoff-<kind>-<n>. */
export const wayoffCalls = {
  out: [
    ['max', "[sympathetic] Furthest away, I'm afraid. Off you go."],
    ['poppy', "[mock sad] Way off! And that means you're out."],
    ['max', "[chuckles] Not even close. Thanks for coming."],
  ],
  finaltwo: [
    ['poppy', "[dramatic] Just two left. One more miss and it's over."],
    ['max', "[excited] We are down to the final two. Nerves of steel, please."],
    ['max', '[dramatic] Two left. One number could settle it.'],
  ],
  winner: [
    ['poppy', "[excited] Last one standing! That is how you guess a number."],
    ['max', "[delighted] Everyone else was way off. We have our winner!"],
  ],
};

/** Catch Up: the chase. Recorded as react-catch-<kind>-<n>. */
export const catchupCalls = {
  target: [
    ['max', "[excited] The target is set. Chasers, you're up!"],
    ['poppy', "[playfully] That's the score to beat. No pressure at all."],
    ['poppy', '[excited] There’s the target. Let’s see what the chasers can do.'],
  ],
  caught: [
    ['poppy', "[excited] Caught! The chasers have done it!"],
    ['max', "[impressed] Reeled in and overtaken. What a chase!"],
  ],
  escaped: [
    ['max', "[relieved] Time's up, and they got away with it!"],
    ['poppy', "[laughs] Not caught! The runners survive."],
  ],
};

/** Closest-number games: somebody guessed it exactly. Recorded as react-close-exact-<n>. */
export const closeCalls = {
  exact: [
    ['poppy', "[amazed] Spot on! Somebody got it exactly right!"],
    ['max', "[astonished] Bang on the number. I am genuinely impressed."],
  ],
};



/**
 * Calls for the public moments of the party games, the wheel and the dice.
 * Recorded as react-<game>-<kind>-<n>. Like every reaction, they describe what
 * the whole room can already see on the TV: they never name a player, never
 * read anything a player typed, and never hint at a secret before its reveal.
 */
export const momentCalls = {
  potato: {
    start: [
      ['poppy', "[excited] The potato is live! Answer fast and get rid of it!"],
      ['max', "[urgent] Here we go. Do not be holding it when the timer runs out!"],
      ['max', '[playful] The clock is running. Let’s see who ends up with supper.'],
    ],
    minute: [
      ['max', "[tense] One minute left on the potato."],
      ['poppy', "[tense] Sixty seconds left. Keep that potato moving!"],
      ['poppy', '[warmly] One minute left. Holding the potato? Eyes on your phone.'],
    ],
    twenty: [
      ['poppy', "[urgent] Twenty seconds! Pass it, pass it, pass it!"],
      ['max', "[urgent] Twenty seconds left. Somebody is about to get burned!"],
      ['max', '[urgent] Twenty seconds. Still time for a clean pass.'],
    ],
    burned: [
      ['max', "[wincing] Ooh. Burned! That has got to sting."],
      ['poppy', "[laughs] And that is the potato. Somebody is holding a very hot one!"],
      ['poppy', '[wryly] Time’s up. Oven gloves would have been a good idea.'],
    ],
  },
  funny: {
    write: [
      ['poppy', "[cheerfully] Thinking caps on. Funniest answer wins."],
      ['max', "[playfully] Get writing. And remember, nobody will know it was you."],
    ],
    final: [
      ['max', "[excited] Last round, and the votes are worth double!"],
      ['poppy', "[excited] Final round. Double points for every vote!"],
    ],
    vote: [
      ['max', "[cheerfully] They are all in. Pick your favourite on your phone."],
      ['poppy', "[playfully] Time to vote. And no, you cannot pick your own."],
      ['poppy', '[playfully] Pick the line you’ll still be laughing about tomorrow.'],
    ],
    landslide: [
      ['poppy', "[amazed] A clean sweep! Every single vote!"],
      ['max', "[impressed] Unanimous. The whole room agreed on that one."],
    ],
    tie: [
      ['max', "[surprised] A tie at the top! You could not split them."],
      ['poppy', "[laughs] Level on votes. Two of you are equally hilarious."],
    ],
    votes: [
      ['poppy', "[cheerfully] The votes are in. Let's see who wrote what."],
      ['max', "[warmly] And there is your winner. Names revealed!"],
    ],
  },
  tracks: {
    start: [
      ['poppy', "[urgent] The brakes have gone! Teams, protect your track!"],
      ['max', "[dramatic] Runaway trolley! Pick something nobody could bear to hit."],
    ],
    sabotage: [
      ['max', "[mischievously] Now for the sabotage. Make the other track easy to hit."],
      ['poppy', "[playfully] Time to play dirty. Something awful for the other track."],
    ],
    judge: [
      ['poppy', "[tense] Over to the Driver. One lever, two tracks. Plead your case!"],
      ['max', "[tense] Driver, it is all yours. Who gets spared?"],
    ],
    lever: [
      ['max', "[dramatic] The lever is pulled! No going back now."],
      ['poppy', "[gasps] And the Driver has chosen. Look away if you are squeamish!"],
    ],
  },
  bluff: {
    write: [
      ['max', "[whispers] One of you cannot see the question. Blend in."],
      ['poppy', "[playfully] Answers, please. And bluffer, keep that face straight."],
    ],
    vote: [
      ['poppy', "[suspicious] Read them carefully. Which answer does not belong?"],
      ['max', "[curious] Time to vote. Who was making it up?"],
      ['max', '[quietly] Somebody improvised. Make your guess on your phone.'],
    ],
    caught: [
      ['max', "[triumphant] Caught! The room sniffed out the bluffer."],
      ['poppy', "[laughs] Busted! You could not fool this lot."],
    ],
    escaped: [
      ['poppy', "[amazed] They got away with it! The bluffer fooled the room."],
      ['max', "[impressed] Not caught! That is some very convincing nonsense."],
    ],
  },
  samepage: {
    write: [
      ['poppy', "[cheerfully] Do not be clever. Write what everyone else will write."],
      ['max', "[warmly] Think like the room. One answer, in secret."],
      ['poppy', '[playfully] Think alike if you can. Keep that answer to yourself.'],
    ],
    all: [
      ['max', "[amazed] Everybody wrote the same thing! One mind, the lot of you."],
      ['poppy', "[delighted] A full house! You are all on the same page."],
    ],
    none: [
      ['poppy', "[laughs] Not one match! Do you people even know each other?"],
      ['max', "[amused] Nobody agreed. Not a single pair. Remarkable."],
    ],
    big: [
      ['max', "[impressed] Now that is a big group. Points all round."],
      ['poppy', "[cheerfully] Lots of you thinking alike there. Lovely."],
    ],
  },
  spotlight: {
    contestant: [
      ['poppy', "[smoothly] A new contestant steps into the spotlight."],
      ['max', "[warmly] Next in the hot seat. Let's spin for an expert."],
    ],
    expert: [
      ['max', "[cheerfully] The wheel has chosen. Expert, what is your advice?"],
      ['poppy', "[playfully] There is your topic and your expert. Choose your words wisely."],
    ],
    over: [
      ['poppy', "[whispers] The advice is in. Contestant, trust it or ignore it?"],
      ['max', "[tense] Final decision time. It is your call, contestant."],
    ],
    right: [
      ['max', "[delighted] Correct! A hundred points in the spotlight."],
      ['poppy', "[excited] That is right! Nicely done."],
    ],
    wrong: [
      ['poppy', "[sympathetic] Oh, not this time. Somebody owes somebody an apology."],
      ['max', "[wincing] Wrong answer. That is going to be an awkward journey home."],
    ],
  },
  brain: {
    level: [
      ['max', "[curious] Next rung of the ladder. Take your time. But not too much."],
      ['poppy', "[cheerfully] Up we go. This one is a little harder."],
    ],
    top: [
      ['poppy', "[excited] The top rung! This is the hardest puzzle of the lot."],
      ['max', "[tense] Final level. Everything rides on this one."],
    ],
    allright: [
      ['max', "[impressed] Everyone got it. What a clever room."],
      ['poppy', "[delighted] A clean sweep! Brains all round."],
    ],
    nobody: [
      ['poppy', "[wincing] Nobody got that one. Lives lost everywhere."],
      ['max', "[amused] Not a single right answer. That puzzle beat all of you."],
    ],
    out: [
      ['max', "[sympathetic] And somebody is off the ladder. Out of lives."],
      ['poppy', "[softly] That is both lives gone. Down they go."],
    ],
    last: [
      ['poppy', "[excited] Just one player left on the ladder!"],
      ['max', "[impressed] One survivor. Can they make it to the top?"],
    ],
  },
  top: {
    poll: [
      ['poppy', "[cheerfully] Be honest. Pick your real favourite."],
      ['max', "[warmly] Survey time. Vote with your heart."],
    ],
    guess: [
      ['max', "[curious] Now predict. Which answer did the room pick the most?"],
      ['poppy', "[playfully] The poll is closed. So, how well do you know this lot?"],
    ],
    unanimous: [
      ['poppy', "[amazed] Every vote for the same answer! Unanimous!"],
      ['max', "[impressed] The whole room agreed. That never happens."],
    ],
    tie: [
      ['max', "[surprised] A tie at the top! Both answers count."],
      ['poppy', "[cheerfully] Two top answers. A split room!"],
    ],
    clear: [
      ['poppy', "[excited] And there is your top answer!"],
      ['max', "[cheerfully] The room has spoken. Did you see that coming?"],
    ],
  },
  rare: {
    write: [
      ['max', "[whispers] Avoid the obvious. Find one nobody else will say."],
      ['poppy', "[playfully] Dig deep. The rarer the answer, the better."],
    ],
    review: [
      ['poppy', "[curious] Ooh, an unusual one. Let's check that with the host."],
      ['max', "[amused] Somebody has gone off the map. One moment while we check."],
      ['max', '[curious] Let’s give those answers a closer look.'],
    ],
    unique: [
      ['max', "[delighted] A rare find! Only one of you thought of that."],
      ['poppy', "[impressed] One of a kind. Two hundred points for that."],
    ],
    shared: [
      ['poppy', "[laughs] No rare finds this time. You all think alike."],
      ['max', "[amused] Nothing unique there. Great minds, sadly."],
    ],
  },
  sketch: {
    draw: [
      ['poppy', "[cheerfully] Pencil down on the screen. Artist, off you go!"],
      ['max', "[playfully] A new artist. This should be interesting."],
    ],
    first: [
      ['max', "[excited] Somebody has got it! Keep guessing, the rest of you."],
      ['poppy', "[delighted] First correct guess is in! Who is next?"],
    ],
    nobody: [
      ['poppy', "[laughs] Nobody got it. Artist, what on earth was that?"],
      ['max', "[amused] Not one correct guess. We may need to talk about that drawing."],
    ],
    cracked: [
      ['max', "[impressed] Everyone got it with time to spare. Lovely drawing."],
      ['poppy', "[cheerfully] Cracked it early! That was a clear one."],
    ],
  },
  wheel: {
    spin: [
      ['poppy', "[excited] Round and round it goes!"],
      ['max', "[cheerfully] Spinning. Come on, something I am good at."],
      ['poppy', "[playfully] Where will it land this time?"],
      ['poppy', '[curious] Round it goes. Which subject will we land on?'],
    ],
  },
  dice: {
    triple: [
      ['max', "[excited] Triple points! This is the big one."],
      ['poppy', "[amazed] Times three! Concentrate, everybody."],
    ],
    double: [
      ['poppy', "[cheerfully] Double points on this one."],
      ['max', "[warmly] Times two. Worth getting right."],
    ],
    single: [
      ['max', "[amused] Just the one. A quiet roll."],
      ['poppy', "[playfully] No multiplier this time. Save your luck."],
    ],
  },
  showdown: {
    lead: [
      ['poppy', "[excited] We have a new team in the lead!"],
      ['max', "[impressed] All change at the top. A new leading team!"],
    ],
    level: [
      ['max', "[tense] It is level at the top. Nothing between them."],
      ['poppy', "[excited] The teams are tied! This is anybody's game."],
    ],
  },
};

// The 1 December 2026 batch (public/host-calls-2026-12-01.js) adds variants
// after the existing ones, so earlier recording keys keep their numbers.
const append = (pools, extra) => { for (const [kind, lines] of Object.entries(extra)) (pools[kind] ??= []).push(...lines); };
append(reactions, moreReactions);
append(knockoutReactions, moreKnockout);
append(raceCalls, moreRace);
append(bloodmoonCalls, moreVesper);
append(boardCalls, moreBoard);
append(wayoffCalls, moreWayoff);
append(catchupCalls, moreCatchup);
append(closeCalls, moreClose);
for (const [game, kinds] of Object.entries(moreMoments)) append(momentCalls[game], kinds);
for (const [game, kinds] of Object.entries(newMoments)) momentCalls[game] = kinds;
skipQuips.push(...moreSkipQuips);
// Second pass: kick-offs, last rounds, Knockout's opening bell and more variants.
Object.assign(momentCalls, showBeats);
knockoutReactions.opening = knockoutOpening;
append(reactions, secondPass.reactions);
append(bloodmoonCalls, secondPass.vesper);
for (const [game, kinds] of Object.entries(secondPass.moments)) append(momentCalls[game], kinds);
// Third pass: two more variants for each kick-off, last round and finale, and a few game pools.
for (const pool of ['kickoff', 'last', 'finale']) append(momentCalls[pool], thirdPass[pool]);
for (const [game, kinds] of Object.entries(thirdPass.moments)) append(momentCalls[game], kinds);
// Fourth pass: more variants for the pools heard every round.
append(wayoffCalls, fourthPass.wayoff);
append(catchupCalls, fourthPass.catchup);
for (const [game, kinds] of Object.entries(fourthPass.moments)) append(momentCalls[game], kinds);
// Fifth pass (the second 1 December batch): the calls a normal game night repeats most.
append(reactions, fifthPass.reactions);
append(raceCalls, fifthPass.race);
append(boardCalls, fifthPass.board);
for (const [game, kinds] of Object.entries(fifthPass.moments)) append(momentCalls[game], kinds);
// Sixth pass: the every-round reveals in the party games, and a few more in-play calls.
append(raceCalls, sixthPass.race);
append(boardCalls, sixthPass.board);
for (const [game, kinds] of Object.entries(sixthPass.moments)) append(momentCalls[game], kinds);

/**
 * After Hours host lines (adults only): heard only when the room is in After
 * Hours, in one of the After Hours games, and only once recorded. A moment
 * with no recorded adult line falls back to the family pool.
 */
export const afterHoursCalls = {};
const familyPools = { reactions, knockout: knockoutReactions, race: raceCalls, vesper: bloodmoonCalls,
  board: boardCalls, wayoff: wayoffCalls, catchup: catchupCalls, close: closeCalls };
const familyPrefixes = { reactions: '', knockout: 'ko-', race: 'race-', vesper: 'count-',
  board: 'board-', wayoff: 'wayoff-', catchup: 'catch-', close: 'close-' };
/**
 * The pool a staged 26 December line joins ("moments.funny.vote", "race.lead",
 * or an After Hours "<game>.<kind>") and the recording-key prefix its variants
 * take. Family lines only deepen pools that already exist.
 */
export function stagedPool(group, path) {
  const parts = String(path).split('.');
  if (group === 'afterHours') {
    const [game, kind] = parts;
    if (parts.length !== 2 || !/^[a-z]+$/.test(game) || !/^[a-z]+$/.test(kind)) throw new Error('Unknown After Hours pool: ' + path);
    const pools = afterHoursCalls[game] ??= {};
    return { lines: pools[kind] ??= [], prefix: `react-ah-${game}-${kind}` };
  }
  if (group !== 'family') throw new Error('Unknown staged group: ' + group);
  const [pool, game, kind] = parts[0] === 'moments' ? parts : [parts[0], undefined, parts[1]];
  const lines = pool === 'moments' ? momentCalls[game]?.[kind] : familyPools[pool]?.[kind];
  if (!Array.isArray(lines) || parts.length !== (pool === 'moments' ? 3 : 2)) throw new Error('Unknown family pool: ' + path);
  return { lines, prefix: pool === 'moments' ? `react-${game}-${kind}` : `react-${familyPrefixes[pool]}${kind}` };
}
// Recorded staged lines join after every existing variant, so earlier keys keep their numbers.
for (const [group, pools] of Object.entries(recordedStaged))
  for (const [path, lines] of Object.entries(pools)) stagedPool(group, path).lines.push(...lines);

/**
 * Which pool a moment from momentFor (public/moment-calls.js) draws from:
 * [recording-key prefix, variants]. Adult lines only in an After Hours room
 * playing an After Hours game, and only when that moment has recorded adult
 * lines; a Family room never hears them.
 */
export function hostPoolFor(state, game, kind, adult = afterHoursCalls) {
  const grownUp = state?.afterDark === true && afterHoursModes.includes(state.mode) && adult[game]?.[kind]?.length > 0;
  return grownUp ? [`react-ah-${game}-${kind}`, adult[game][kind]] : [`react-${game}-${kind}`, momentCalls[game]?.[kind]];
}

export const reactionTakes = Object.fromEntries([
  ...Object.entries(reactions).flatMap(([kind, lines]) => lines.map((line, index) => [`react-${kind}-${index + 1}`, [line]])),
  ...Object.entries(showdownCalls).flatMap(([kind, takes]) => takes.map((lines, index) => [`react-rivalry-${kind}-${index + 1}`, lines])),
  ...Object.entries(knockoutReactions).flatMap(([kind, takes]) => takes.map((lines, index) => [`react-ko-${kind}-${index + 1}`, lines])),
  ...Object.entries(raceCalls).flatMap(([kind, lines]) => lines.map((line, index) => [`react-race-${kind}-${index + 1}`, [line]])),
  ...Object.entries(bloodmoonCalls).flatMap(([kind, lines]) => lines.map((line, index) => [`react-count-${kind}-${index + 1}`, [line]])),
  ...[['board', boardCalls], ['wayoff', wayoffCalls], ['catch', catchupCalls], ['close', closeCalls], ...Object.entries(momentCalls)].flatMap(([prefix, calls]) =>
    Object.entries(calls).flatMap(([kind, lines]) => lines.map((line, index) => [`react-${prefix}-${kind}-${index + 1}`, [line]]))),
  ...Object.entries(afterHoursCalls).flatMap(([game, kinds]) =>
    Object.entries(kinds).flatMap(([kind, lines]) => lines.map((line, index) => [`react-ah-${game}-${kind}-${index + 1}`, [line]]))),
]);
