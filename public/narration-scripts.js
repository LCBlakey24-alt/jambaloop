// Original Jambaloop intros: always offer readable text as well as optional sound.
// 'recorded' identifies only audio files already committed to this branch.
export const narration = {
  relicriot: 'Welcome to Relic Riot, for two to twelve players. Pick a hero or a monster, and keep your cards on your phone. Hit, shield, heal or draw. A go again card lets you play another, up to three in a turn. Battle everyone, or Heroes against Monsters. The last one standing wins, and a growing storm keeps it moving. Ready for a little trouble?',
  colourcircuit: 'Welcome to Colour Circuit. Match the centre card by colour, number or symbol. Play a card, or draw one and decide whether to use it. Watch the direction, plan your next colour and be the first to empty your hand. Your final card is announced automatically. Let the cards fly!',
  strike: "Welcome to Strike Night. Your phone is the ball, and the TV is the alley. Tap Stop to aim from wherever the ball starts, then stop the power bar in the perfect zone. Strikes and spares earn bonus pins. The highest total wins!",
  offer: "Welcome to The Offer. It is after midnight in the left-luggage hall. Keep one sealed locker, open the others, and weigh the Broker’s offer on your phone. Everyone else secretly knows one locker and can help you or bluff. Fictional points only.",
  bank: "Welcome to Bank. Keep your starter or replace it once, then call Higher or Lower on your phone. Each correct call earns one point. Bank your run or keep going, but a Joker wipes your run and saved bank. Your last Bank chance is five points short of the target. After that, push on. Reach your chosen target to win. No questions, just cards and nerve.",
  moreless: "Welcome to More or Less. Compare the two choices and lock in your answer. Play for points, or see who survives elimination.",
  soclose: "Welcome to So Close! Scroll to your best estimate, then lock it in. Above or below, it makes no difference. The nearest guess earns the points, and an exact answer earns double!",
  gridgambit: "Welcome to Grid Gambit! Six topics, six levels. On your turn, pick an open tile and answer on your phone. Get it right to earn the value shown, from a hundred to six hundred points. A miss earns zero. Either way, the tile closes and the turn moves on. When the board is empty, the highest score wins. Tied leaders share the win!",
  classic: "It's time for Classic Quiz! Choose your favourite topic, put those thinking caps on, and prove who knows their stuff. Every question counts. Are you ready?",
  wheel: "Step right up for Spin the Wheel! Every spin lands on a topic and a twist. Double the points, steal from the leader, or tread carefully in Danger, where a wrong answer costs you!",
  board: "Welcome to Board Race! Roll the die to move your piece, then everyone answers the square's question for points. Take the right turns and race to the finish!",
  dice: "Roll into Dice Rally! Before every roll, bank a safe score or ride the dice. Seven or more doubles it, eleven or twelve trebles it, and six or under leaves riders with nothing!",
  knockout: "Here comes Knockout! Three lives each, and every wrong answer puts you under pressure. Hold your nerve, stay in the game, and be the last one standing!",
  punchline: "Welcome to Punchline Party! The sillier the prompt, the better. Write your funniest answer, read the room, and see whose punchline wins the biggest vote!",
  cards: "It's Fill the Blank! You've got a hand of ridiculous answers and one very unfinished sentence. Pick the perfect punchline and see if your friends agree!",
  tracks: "All aboard Fork in the Tracks! Two teams choose their cards, then a different Trolley Driver pulls the lever each round. Everyone gets a turn behind the controls!",
  bluff: "Think you can Spot the Bluff? Someone's pretending to know the prompt, and they are counting on you believing them. Ask questions, read the room, and catch the faker!",
  potato: "Things are heating up in Hot Potato! Answer quickly to pass the pressure to someone else. Don't get caught holding it when time runs out. Good luck!",
  quizrace: "Welcome to Quiz Race! Think fast, answer correctly, and put your foot down! Every second counts as you race your friends to the finish line. Ready? Let's race!",
  showdown: "It's Team Showdown! Bring your team together, share your knowledge and pile up the points. Only one side can take the victory — let the showdown begin!",
  samepage: "Welcome to Same Page! Read the prompt, write your first thought, and hope your friends think exactly like you. Every matching mind earns you points!",
  spotlight: "Welcome to Spotlight Wheel! Everyone gets a turn as the contestant. Spin to reveal a trivia topic and a fellow player who will offer expert advice. Listen carefully, make your choice and shine in the spotlight!",
  brain: "Welcome to Brain Ladder! Choose five, seven or ten levels of original puzzles, with two lives each and a tougher challenge at every step. Think carefully, lock an answer and see how high you can climb!",
  topanswers: "Welcome to Top Answers! First, vote for the answer you really prefer. Then guess which choice the rest of this room picked most. We'll reveal the actual votes on the big screen — no mystery surveys, just your crowd!",
  debate: "This is Floor Time. Two speakers take turns making the case for their side. The audience votes privately on their phones. The winning speaker scores the difference in votes.",
  rare: "Welcome to Rare Find. Type a correct but unexpected answer. Panel games reward answers fewer people in the UK study named. Room games reward answers fewer of your friends choose.",
  bloodmoon: "Welcome to Bloodmoon. Every phone is dealt a secret role. A few of you are vampires; the rest are villagers, with one Oracle and one Warden among them. Each night, everyone chooses in secret on their own phone. Each day, talk it over and vote to banish a suspect. The village wins when every vampire is out. The vampires win when they match the village. Trust nobody.",
  wayoff: "Welcome to Way Off! Everyone guesses the same number on their phone, and you can watch every guess turning on the big screen. When the answer is revealed, the guess furthest away is out. Then it is a new question, with fewer players, until only one is left. You do not have to be right. You just cannot be the most wrong.",
  catchup: "Welcome to Catch Up! The room splits into two sides. One side has sixty seconds to answer as many questions as it can and set a target. Then the other side gets sixty seconds, and fresh questions, to beat it. A wrong answer freezes your side for a moment, so think before you tap. Then you swap. Set a target nobody can catch, or chase one down.",
  shade: "Welcome to Shade! One player is shown a secret colour on a giant board. They describe it in a single word, and everyone else places a guess on their phone. Then a second word and a second guess, and then a third. Land on the exact square for three points, one away for two, and two away for one.",
  dontlook: "Welcome to Don't Look! One player turns their back to the TV. A word appears on the screen, and their team describes it without saying it. The team taps Correct or Pass on their phones. There are three rounds: speaking only, actions only, then anything goes. The most correct answers across all three wins.",
  sketch: "Welcome to Sketch Sprint! One player becomes the artist, with a secret picture to draw on their phone. Everyone else races to guess what appears on the big screen. Fast fingers, sharp eyes, and plenty of laughs. Ready, set, sketch!",    
};
// Registered single-announcer recordings that still match the current rules.
// Other modes use their recorded dialogue or the device's own speech synthesis.
export const recordedIntros = new Set(['classic','quizrace']);
export const narratorAsset = mode => recordedIntros.has(mode) ? '/audio/narrator/' + mode + '.mp3' : null;
