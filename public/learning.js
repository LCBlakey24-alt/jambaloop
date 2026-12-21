import { filmPlayer, hasFilm } from './game-film.js';
import { fixedQuestionModes, formatTypes, isEstimateShow, modes } from './game-config.js';
import { answerGuide, helpTypes, specialAnswer } from './answer-controls.js';
import { launcherCopy } from './home-launcher.js';
import { playableTake } from './outdated-recordings.js';

const summaries = {
  relicriot: 'Relic Riot is a card battle for 2 to 30 players, at up to 12 seats. Above 12 players the room is dealt into crews that share a character and its hand: any crewmate can pick, and the crew takes turns to play its cards. There are twelve characters, six Heroes and six Monsters, and each has their own deck of 24 cards: shared icon cards (hit, shield, heal, draw, go again) plus three named cards of their own. Everyone picks a character on their phone; if two people ask for the same one, a random draw decides, and the TV or captain can deal the rest at random. Play everyone for themselves, or Heroes v Monsters, where the character you pick decides your side and the sides stay level. You start with 12 health and three cards, and draw one at the start of each turn. Play one card; a go-again card lets you play another, up to three in a turn, and you can stop early. Shield soaks up hits first, up to 5. Health stops at 12 and nobody can be brought back. You can hold at most seven cards. Going second, a duellist or a side may start with a little shield; in an uneven team battle the smaller side goes first with extra health and some shield. In the first lap nobody can lose more than 2 health on one rival’s turn, and at five or more players nobody can be pushed below 6, so everyone gets a turn. At seven or more players in a free-for-all you can only attack the two nearest rivals on each side. Later, a storm hits everyone still standing as each lap begins. It starts small and slowly gets stronger, and shield cannot stop it; the TV shows when it begins and when it next rises. Last character standing wins, or in Heroes v Monsters the last side. If the storm takes everyone left, the most health going into it wins. A knocked-out player watches on their phone until the rematch, when everyone picks again. Only the TV can pass a disconnected player’s turn.',
  slamdeck: 'Turnbuckle Tussle is a stat-card battle for 2–30 players with twenty original cartoon wrestlers. From nine players everyone is dealt at random into eight stables of near-equal size; each stable shares one pile and its members vote on the bell answer (answered at their average time) and the stat. Each player holds a secret pile; only the top card is in play. A bell question opens every bout: the fastest correct answer (by when the server received it) chooses the stat, and a wrong answer takes 10 off your wrestler for that bout. Players with a lightning charge may play their wrestler’s Signature move (Crowd Roar and Rain Delay cost two charges). Ring size evens out the choice: in a two-wrestler bout the rival gets Guard +15, in a three-wrestler bout every rival gets Guard +5, and in bouts of six, seven or eight the chooser gets First strike +3, +5 or +8. The highest final stat wins every card in the bout; a tie with no right answer goes to the ringside pile for the next winner. Timed match: most cards after 15 bouts. Title match: play on until one player holds every card. Relaxed bell gives 15 seconds and a one-second photo finish.',
  colourcircuit: 'Colour Circuit is a private-hand matching game for 2–30 players, at up to 8 seats. Above 8 players the room is dealt into crews that share one private hand and take turns to play it; the whole crew sees the hand, other crews never do. Seven cards each; a number card starts the table. Match the active colour, number or action symbol. Coral circles, amber diamonds, teal triangles and violet squares make colours distinguishable. Prism and Surge +4 choose any colour. Surge +4 is legal only when you have no card of the active colour; the game checks this privately. Charge +2 and Surge +4 make the next player draw and miss a turn, without stacking. Jump skips the next player. Turnaround reverses direction; with two players it also skips your rival. Drawing takes one card: you may play that exact card if legal, or keep it. You cannot switch to another card after drawing. Your last card is announced automatically, without a reaction penalty. Empty your hand to win; a final draw penalty resolves before the result. Used cards recycle with the centre card kept in place. A full circuit with no card available to draw, or 400 completed turns, ends by fewest cards, with equal counts sharing places. Only the TV can explicitly pass a disconnected turn.',
  offer: 'The Night Broker is a sealed-locker deal game for 2–30 players, with fictional points only. Each player takes one turn as contestant: pick a locker to keep, then open the others in rounds (Full: 5, 4, 3, 3, 2, 1 of 20 lockers; Quick: 4, 3, 2, 1 of 12). After each round the Broker offers the average of the unopened lockers times a rising factor; take it or play on, then keep or swap at the end. Everyone else privately knows one locker and is a secret Helper (earns 10% of the result) or Spoiler (earns 10% of the best offer minus the result). Before opening, the contestant may ask the room once per round; claims are Low, Middle, High or No comment and are marked honest or bluff when that locker opens. From 9 players it can be played in teams, and above 12 it always is: one teammate at a time has the lockers (picking, asking and opening, then passing them on), and every teammate votes on each offer.',
  bank: 'Bank is a card game with no questions, for 2 to 30 players: up to 12 play alone, and from 13 the room is dealt into six crews that share a seat, each crewmate calling one card decision in turn. Ace is 1 and King is 13. Starter and replacement earn zero; each correct Higher/Lower call earns one run point. Bank after the first correct call. A wrong call or equal pair ends the turn and loses the run, while your saved bank stays. A Joker wipes both; you may replace an opening Joker before its penalty. Your last Bank chance is at 15, 25 or 35 for targets of 20, 30 or 40. Above it, keep going: bank plus run reaching the target wins immediately. Cards return and reshuffle each turn.',
  strike: 'Pinfall Party is ten-pin bowling with no questions. Each ball starts from a seeded spot on the foul line, the same for every bowler on the same frame and ball. Tap Stop to fix the swinging arrow, then Stop the sliding power bar: inside the perfect zone is the ideal speed; too soft drifts off line and too hard skids. A strike scores 10 plus the next two balls, a spare 10 plus the next ball, an open frame its pins; the last frame earns bonus balls. Highest total wins and equal totals share. Choose Standard, Pro, Steady or Pick (no timing) on your phone; all scores rank together. Other ways to play: Pin Storm (about a hundred pins, everyone throws at once, most pins over three throws), Last Pin Standing (one pin, bumpers up, every ball rolls at once and the first to touch the pin wins the round) and Final Pin (the pins never reset; take turns, and whoever knocks down the last pin wins the rack; three balls that hit nothing put you out of that rack). Teams of two to four share one score.',
  edge: 'Tumble Tray is a coin-pusher quiz for 1 to 30 players: up to 12 play alone, and 2 to 4 teams take up to 30. Everyone answers each question at once; a right answer wins one counter, or two at Hard (levels 5–6). Then players drop their counters in turn, choosing one of four chutes, and the first dropper moves one seat on each round. A brass shelf slides in and out and pushes the tray. Counters that fall off the front during your drop score 1 point each, even ones a rival pushed close; counters in the side gutters score nobody. The gold Lighthouse token is worth 15. The tray only moves during a drop. Each drop has a 20-second timer: if it runs out, the counter drops down the chute you used last, or chute 2 at first. With 9 or more players, try 2 to 4 teams: half a team right earns a counter, the whole team right earns two, and team members take turns to drop.',
  gridgambit: 'Take turns picking an unused square from six random topics and six levels. Only the picker answers for points; everyone else may lock a private play-along guess that scores nothing. Correct answers earn 100 times the level. Misses and skips use the square for zero. After all 36 squares, the highest total wins and tied leaders share victory.',
  soclose: 'Scroll or enter a number privately. The closest estimate earns 100 points; an exact answer earns 200. Ties share the same award.',
  wayoff: 'Everyone estimates the same number. Missing or furthest guesses go out, while at least one player stays in. The last survivor wins. Final places follow survival: later eliminations place higher, and players eliminated in the same round share a place.',
  classic: 'Choose a topic, answer on your phone, and compete for the highest score.',
  wheel: 'The host or captain spins before each question. The wheel lands on a topic and a twist. Double: every right answer scores double. Steal: the fastest right answer also takes the base points from the leader (the highest scorer who is here), or as many as they have. Danger: a wrong answer loses the base points; not sure? Tap Pass on your phone, which scores nothing and loses nothing (no answer costs nothing either), and nobody drops below zero. Straight: no twist. The first question is always Double or Straight. In team play, Steal moves points between team scores. The host can switch to Classic rules, where the wheel picks the topic only.',
  board: 'Roll the die from your phone. Its face sets the move, base points and difficulty. The space you land on sets the genre.',
  dice: 'Before each roll, everyone privately chooses on their phone: Bank a safe ×1, or Ride the dice. Riders score ×2 on a total of 7–10, ×3 on 11–12, and nothing on 2–6. Nobody else sees your choice until the answer is revealed; no choice means Bank. Only a right answer cashes in your stake. The host can switch to Classic rules, where the roll sets everyone’s multiplier: 2–6 ×1, 7–10 ×2, 11–12 ×3.',
  punchline: 'Choose 3, 5 or 7 rounds. Write a short funny reply, then vote for anonymous entries. Each vote earns its writer 100 points, or 200 in the final round.' ,
  cards: 'Choose 3, 5 or 7 rounds. Pick a phrase from your private hand, then vote on anonymous entries to award points.',
  tracks: 'Persuade the Trolley Driver to spare your track. Each player on the spared team earns 100 points and keeps them when the teams change.',
  bluff: 'Play 3, 5 or 7 rounds. One player per round gets no prompt and must fake a believable reply. A correct vote earns 100 points. The bluffer earns 50 per voter fooled (up to 150) and 100 more for escaping; their own vote is not counted. Roles rotate and scores carry into the finale.',
  bloodmoon: 'Everyone gets a secret role. One to six vampires, depending on the group size (one more for every five seats), hide among the villagers, with one Oracle and one Warden. Vampires bite by night; by day the village votes to banish someone. Night Cipher is optional. While night lasts, anyone still in can try one pattern. If at least half your side’s living, connected players at nightfall solve it, everyone on your side earns 5 points at the finale, including fallen teammates. Both sides can earn this bonus, up to 15 points per player across the game.',
  potato: 'One phone at a time has the potato. Get a question right to pass it. Each time the shared timer ends, the holder gets a catch. In a match, fewest catches wins.',
  showdown: 'Answer on your phone for your captain. The highest average answer score earns one round point. A tied round earns none. Win the most rounds to take the match.',
  knockout: 'Start with three lives. Wrong or missed answers cost a life. The last player standing wins. If several players survive all six levels, a closest-number question decides it. Below the survivors, later eliminations place higher; players eliminated together share a place.',
  quizrace: 'Everyone races on a curving track. Correct answers boost your speed; quick answers boost more. Wrong answers and Pass slow you down. First to finish wins.',
  brain: 'Start with two lives, solve fresh logic puzzles, and climb five, seven or ten increasingly difficult levels. Every wrong or missed answer costs a life. Correct answers are worth more points on higher levels.',
  samepage: 'Everyone privately types an answer to a prompt. Matching answers earn points when revealed together.',
  spotlight: 'The wheel chooses a topic and a player expert. The expert suggests an answer privately, then the contestant makes the final choice. Everyone takes a turn, and everyone else may lock a private play-along guess that scores nothing.',
  topanswers: 'No talking until the reveal. Choose the option you truly prefer. Your room anonymously votes to create real popularity data. Then secretly predict the top choice. Earn 20 points per real vote for that answer, plus 100 for choosing an option tied for most votes.',
  rare: 'Type one answer privately. In panel play, fewer mentions in the UK study earn more points. In room play, fewer matches earn more points. The host reviews unlisted answers.',
  debate: 'Two speakers take a minute each. The audience votes privately on their phones. The winner scores the difference in votes. Everyone speaks twice, or once each in a group of more than twelve.',
  moreless: 'Choose which of two answers has more or less. Regular uses close real-world figures at levels 3–4. Settings also offers Easy (1–2), Medium (3–4 including maths) and Hard (5–6). Play for 100 points per correct answer or use elimination, across 3, 5, 7 or 10 rounds. In elimination, if everyone still in misses together, they stay in for the next scheduled question. Earlier eliminations stay out. One survivor wins; if several reach the chosen round limit, they share victory.',
  sketch: 'Choose three, five or seven rounds. One artist receives a secret word or silly scene and draws on a phone while the sketch appears live on TV. Everyone else guesses privately. The first correct guess earns 150 points, then 100 and 75; the artist earns 50 if somebody recognises the drawing.',
};
// Tumble Tray's Pot mode (15 December 2026), added on its own line so the game's main summary stays as it is.
summaries.edge += ' In Pot mode you drop first: each turn one player drops 3 counters, whatever falls goes into their pot, and then only they answer one question. Right banks the whole pot; wrong puts those counters back along the front of the tray for the next player. An empty pot asks no question. Everyone else can lock a private play-along guess, just for fun.';

export function explainer(mode, play) {
  const game = modes.find(([id]) => id === mode);
  if (!game) return '';
  const title = game[1];
  const steps = launcherCopy(mode).steps;
  return `<details class="mode-explainer" ${play ? 'open' : ''}><summary>How to play ${title}</summary>
    ${hasFilm(mode) ? `${filmPlayer(mode, title)}<p class="explainer-video-note">Narrated film · English captions available.</p>` : `<p class="explainer-video-note">${playableTake('guide-' + mode) ? 'Illustrated TV guide · captions and recorded hosts.' : 'Quick written rules · no video to wait for.'}</p>`}
    ${summaries[mode] ? `<p>${summaries[mode]}</p>` : ''}
    <ol>${steps.map(step => `<li>${step}</li>`).join('')}</ol></details>`;
}

export const samples = {
  choice: { type: 'choice', prompt: 'Which of these is a fruit?', options: ['Carrot', 'Apple', 'Celery'], correct: 1 },
  boolean: { type: 'boolean', prompt: 'A triangle has three sides.', options: ['True', 'False'], correct: 0 },
  estimate: { type: 'estimate', prompt: 'How many minutes are in an hour?', unit: 'minutes', min: 0, max: 100, correct: 60 },
  order: { type: 'order', prompt: 'Put these numbers in order, smallest first.', options: ['Eight', 'Two', 'Five'], correct: [1, 2, 0] },
};

/**
 * The answer types a room's questions really use, so practice never shows one the game will not ask.
 * Party games and Symbol Dash ask none. So Close and Way Off have their own number wheel, so their
 * practice would not match the game and is not offered.
 */
export function roomAnswerTypes(room) {
  const { mode } = room;
  if (mode === 'quizrace') return room.raceStyle === 'symbols' ? [] : ['choice'];
  if (isEstimateShow(mode) || !(fixedQuestionModes.includes(mode) || ['wheel', 'board'].includes(mode))) return [];
  let types = room.quizTypes ?? formatTypes(room.format);
  // Knockout asks multiple choice or true or false (multiple choice if neither is picked), then a closest-number decider.
  if (mode === 'knockout') {
    const asked = room.quizTypes ?? types.filter(type => type === 'choice' || type === 'boolean');
    types = [...(asked.length ? asked : ['choice']), 'estimate'];
  }
  return helpTypes.filter(type => types.includes(type));
}

/**
 * The practice that fits a room's game: a short walk-through of the game itself (`demo`), or a sample
 * question in each answer type the room asks (`types`). Games with neither have no practice (undefined).
 * Outside a room, such as the home page's How to play, every answer type can be tried.
 */
export function practicePlan(room) {
  if (!room?.mode) return { demo: false, types: [...helpTypes] };
  const types = roomAnswerTypes(room);
  if (hasDemo(room.mode)) return { demo: true, types };
  return types.length ? { demo: false, types } : undefined;
}

export function practiceView(practice, escape) {
  const { sample, draft } = practice;
  const offered = practice.types?.length ? practice.types : [sample.type];
  // One answer type needs no switcher: its name is enough.
  const types = offered.length > 1 ? offered.map(id => `<button class="button outline small" data-action="practice-type" data-type="${id}" aria-pressed="${sample.type === id}">${answerGuide(id)[0]}</button>`).join('')
    : `<strong class="practice-type-name">${answerGuide(sample.type)[0]}</strong>`;
  const editor = sample.type === 'choice' || sample.type === 'boolean'
    ? `<div class="practice-choices">${sample.options.map((option, index) => `<button type="button" class="button outline" data-action="practice-choice" data-option="${index}">${option}</button>`).join('')}</div>`
    : specialAnswer(sample, { draft }, escape);
  return `<div class="eyebrow">PRACTICE</div><h2>How to answer</h2><div class="practice-types">${types}</div>
    <p>${answerGuide(sample.type)[1]}</p><div class="practice-demo"><h3>${sample.prompt}</h3>${editor}
    <p class="practice-feedback" role="status">Try it here before the game starts.</p></div>`;
}

const demonstrations = {
  gridgambit: [
    ['Pick a square', 'Choose an unused topic and level. This practice square puts 100 points on the table.', ['Maths & Numbers · Level 1']],
    ['Your question', 'How many corners does a square have?', ['3', '5', '4', '6']],
    ['Square closed', 'A square has four corners. A correct level 1 answer earns 100 points. A miss earns zero. Either way, the square closes and the turn passes.', []],
  ],
  board: [
    ['Your team is up', 'A roll moves your piece and tells you how many points this question is worth.', ['Roll the practice die']],
    ['You rolled a 4', 'Your piece moves four spaces and the landing tile picks the genre. It’s a level 4 question worth four base points.', ['Try an answer']],
  ],
  wheel: [
    ['Start with the wheel', 'The host or captain spins. The wheel picks the next topic and a twist for that question.', ['Spin the practice wheel']],
    ['Science & Nature · Danger', 'A wrong answer costs points this time. Not sure? Tap Pass beside the answers: it scores nothing and loses nothing.', ['Try an answer']],
  ],
  dice: [
    ['Bank or ride?', 'Before the roll, choose privately. Bank scores ×1 whatever happens. Ride scores ×2 on 7–10, ×3 on 11–12 and nothing on 6 or under.', ['Ride the practice dice', 'Bank ×1']],
    ['You rolled 2 + 5', 'Seven: riders double their points for a right answer. Bankers score as normal.', ['Try an answer']],
  ],
  bluff: [
    ['Your private prompt', 'Name an awkward thing to carry on a bus. The bluff has to invent a reply without seeing this prompt.', 'write'],
    ['Who was bluffing?', 'Ari wrote “a huge birthday cake”. Sam wrote “at 6 pm”. Casey wrote “a cello”. Tap the reply that seems out of place.', ['Vote Ari', 'Vote Sam', 'Vote Casey']],
    ['Bluff revealed', 'Sam was the bluff. In a real game everyone’s votes decide whether the bluff is caught.', []],
  ],
  bloodmoon: [
    ['A villager after dark', 'You are a Villager in this practice village. Pick someone you suspect. Your hunch stays on your phone and has no effect on the bite.', ['Ari', 'Sam', 'Casey']],
    ['The morning after', 'Your phone remembers your hunch for the day. The village discusses what happened. When voting opens, choose a suspect to banish or abstain.', ['Vote Ari', 'Vote Sam', 'Abstain']],
    ['The verdict', 'A tie banishes nobody. In a real game the TV reveals vote totals and the role of anyone banished. Living players return to their phones when the next night begins.', []],
  ],
  punchline: [
    ['Write a punchline', 'What should a dragon never say at a job interview? Try a short reply.', 'write'],
    ['Vote for a favourite', 'The replies are anonymous. The writer of the entry you choose earns points; final-round votes count double.', ['“I work well under fire.”', '“Your office is delicious.”']],
    ['Vote locked in', 'The TV reveals the names and the points after voting closes.', []],
  ],
  cards: [
    ['Play a phrase', 'The talent show ended with ____. Choose a card from this practice hand.', ['A tap-dancing cactus', 'A parade of shopping trolleys', 'An invisible sandwich']],
    ['Vote for a favourite', 'In the real game you pick one of the other entries. This is a sample ballot.', ['A tiny disco ball', 'A very polite ghost']],
    ['Vote locked in', 'Votes earn points for the player who submitted the entry; final-round votes are worth double.', []],
  ],
  tracks: [
    ['Defend your track', 'Your team picks a good card for its own track.', ['A parade with floats made of cake', 'A silent disco in the supermarket']],
    ['The Driver decides', 'In a real round, each team also plays one sabotage card and one final defence card. The Trolley Driver chooses which track gets hit. Each player on the spared team earns 100 points.', []],
  ],
  debate: [
    ['Take the floor','Choose a side for a practice debate.', ['A beach holiday','A city break']],
    ['Cast a ballot','In a real game the rest of the room votes. A 5–2 result earns the winner three points.', []],
  ],
  rare: [
    ['Name a chemical element', 'Try an answer from the UK reference panel.', ['Oxygen','Yttrium']],
    ['Compare the panel', '15 of 20 mentioned oxygen (65 points). One mentioned yttrium (191 points). A matching player answer costs 5 points each.', []],
  ],
  topanswers: [
    ['Cast your secret vote', 'Which snack would you choose tonight? Everyone privately selects the option they truly prefer.', ['Popcorn','Crisps','Chocolate','Biscuits']],
    ['Make your prediction', 'Now predict which of those four snacks the most people in your room will choose. You cannot see their votes yet.', ['Popcorn','Crisps','Chocolate','Biscuits']],
    ['Real votes revealed', 'In a real game, only the actual votes submitted by your room produce the TV percentages. There are no real poll results in this practice, and no points are awarded here.', []],
  ],
  brain: [
    ['Your first rung', 'Which number comes next? 2, 4, 6, 8, ?', ['10', '12', '16', '18']],
    ['You climbed!', '10 is correct: the pattern adds two each time. Correct answers earn points; two wrong or missed answers eliminate you, but you can still spectate.', []],
  ],
  potato: [
    ['You have the potato!', 'Which animal builds dams? A skip gives you a new question while you keep the potato.', ['Otter', 'Beaver', 'Skip question']],
    ['You passed the potato', 'Beaver is correct. Another player now has the potato. The shared timer keeps ticking.', []],
  ],
};

export function hasDemo(mode) {
  return Object.hasOwn(demonstrations, mode);
}

export function demoView(practice, vars, escape) {
  const { mode, step, feedback } = practice;
  const name = modes.find(([id]) => id === mode)[1];
  const [heading, description, actions] = demonstrations[mode][step];
  return `<div class="eyebrow">PRACTICE · ${name}</div><h2 id="dialog-title">${heading}</h2>
    <div class="practice-scene" style="${vars}"><p>${feedback ? escape(feedback) : description}</p>
      ${actions === 'write' ? '<form id="demo-form"><label>Your practice reply<textarea name="reply" maxlength="100" rows="2" required></textarea></label><button class="button primary" type="submit">Lock in reply</button></form>'
        : `<div class="practice-choices">${actions.map((label, index) => `<button class="button outline" data-action="demo-answer" data-option="${index}">${label}</button>`).join('')}</div>`}
      ${actions.length === 0 ? '<button class="button outline small" data-action="demo-reset">Try again</button>' : ''}
    </div><p class="lobby-rule">This practice stays on your device and scores no points.</p>`;
}
