// Live show lettering is shared by illustrated covers, previews and the game shelf.
import { isComingSoon, openFirst, marbleRaceCapacity, modes, playerRange, partyModes } from './game-config.js';
import { modeStyle, modeVariables } from './mode-style.js';
import { hasFilm } from './game-media.js';
import { narration, narratorAsset } from './narration-scripts.js';
import { duoIntros, hosts, spoken, castNames } from './duo-intros.js';
import { playableTake } from './outdated-recordings.js';
import { identityOf, identityVariables } from './game-identities.js';

export const LAUNCHER_PAGE_SIZE = 8;

const identities = {
  relicriot: {lines:['RELIC','RIOT'],strap:'SMALL HANDS. BIG TROUBLE.',kind:'CARD BATTLE',steps:[
    'Pick one of twelve characters, six heroes and six monsters, each with their own deck. 2 to 30 players: everyone for themselves, or Heroes v Monsters, with crews sharing a seat above 12.',
    'Draw a card, then play one: hit, shield, heal or draw. Go again cards let you play up to three in a turn.',
    'Last one standing, or the last side, wins. A storm that starts small and slowly grows makes sure every battle finishes.',
  ]},
  slamdeck: {lines:['TURNBUCKLE','TUSSLE'],strap:'PICK A RIVAL. PLAY FOR THE PIN.',kind:'CARD BATTLE',steps:[
    'Pick a wrestler and a rival, then choose a move. If your hidden attack beats their defence, the move lands.',
    'A basic hit costs the rival one life. Land three to unlock a Signature for two lives or a Finisher for three.',
    'At zero lives the TV counts the pin. Choose Free-for-all, Tag Team, Battle Royal or a Tournament.',
  ]},
  colourcircuit: {lines:['COLOUR','CIRCUIT'],strap:'MATCH IT. SWITCH IT. SHED IT.',kind:'CARD GAME',steps:[
    'Seven cards each. Match the centre card by colour, number or symbol. Every colour has its own shape.',
    'Play one legal card, or draw one. You may play only that drawn card immediately, or keep it and pass.',
    'Skip, reverse, draw cards or choose a colour. Penalties do not stack. Empty your hand first to win.',
  ]},
  offer: {lines:['THE NIGHT','BROKER'],strap:'TAKE IT OR PLAY ON',kind:'DEAL GAME',steps:[
    'Take turns as the contestant. Pick one sealed locker to keep, then open the others a few at a time. Fictional points only.',
    'Everyone else privately knows one locker and is a secret Helper or Spoiler. When asked, they claim Low, Middle or High, truthfully or not.',
    'After each round take the Broker’s offer or play on, then keep or swap at the end. Your result plus tipster earnings is your score.',
  ]},
  bank: {lines:['BANK'],strap:'BANK IT OR RISK IT',kind:'CARD GAME',steps:[
    'Choose a target of 20, 30 or 40. Keep your starter or replace it once; neither earns points.',
    'On your turn, choose Higher or Lower on your phone. Each correct prediction adds one point to your run. Bank the run or continue.',
    'Wrong guesses and pairs lose the run; a Joker also wipes the bank. Your last Bank chance is five points short of the target. Reach the target to win.',
  ]},
  strike: {lines:['PINFALL','PARTY'],strap:'STOP. STOP. STRIKE!',kind:'BOWLING',steps:[
    'Tap to stop the arrow, then tap again to set the power. In Classic, bowl 3, 5 or 10 frames. Strikes and spares earn bonus pins.',
    'For simultaneous throws, try Pin Storm (most pins in three throws) or Last Pin Standing (first ball to hit the single pin).',
    'In Final Pin, take turns at one big rack. Knock down the last pin to win the rack. All four games support teams. Classic also works with one bowler.',
  ]},
  gridgambit: {lines:['GRID','GAMBIT'],strap:'CHOOSE YOUR SQUARE',kind:'TRIVIA',steps:[
    'Six topics are drawn for the group. On your turn, choose an unused square from level 1 to 6.',
    'Only you answer for points; everyone else can play along privately for fun. A correct choice earns 100 points per level. A miss or skip earns zero and uses the square.',
    'Turns rotate through the player list. After 36 squares, the highest score wins. Tied leaders share the win.',
  ]},
  moreless: {lines:['MORE OR','LESS'],strap:'MAKE THE COMPARISON',kind:'TRIVIA',steps:['Read the comparison and choose one of two answers on your phone.','The TV reveals the correct answer after everyone has locked in.','Choose points or elimination, then play the number of rounds you picked.']},
  soclose: {lines:['SO','CLOSE'],strap:'EVERY NUMBER COUNTS',kind:'ESTIMATION',steps:['Read the question and its measurement unit.','Scroll to your best estimate and lock it in privately.','The four closest earn 100, 75, 50 and 25. An exact guess earns 200 instead.']},
  classic:   {lines:['CLASSIC','QUIZ'], strap:'THE ORIGINAL QUIZ', kind:'TRIVIA', steps:['Pick a question category and round length.','Answer questions on your phone.','Collect points and top the leaderboard.']},
  wheel:     {lines:['SPIN THE','WHEEL'], strap:'LET FATE CHOOSE', kind:'TRIVIA', steps:['Take turns to flick the wheel on your phone for a topic and a twist: Double, Steal, Danger or Straight.','Answer on your phone. In Danger, a wrong answer costs points, so tap Pass if unsure.','The fastest right answer in Steal takes points from the leader.']},
  board:     {lines:['BOARD','RACE'], strap:'ROLL. RACE. WIN.', kind:'RACING', steps:['Choose individual pieces or teams, then the board length.','Roll the die and tackle landing-square questions.','Move around the board towards the finish.']},
  dice:      {lines:['DICE','RALLY'], strap:'LUCK MEETS KNOWLEDGE', kind:'TRIVIA', steps:['Before each roll, privately bank a safe ×1 or ride the dice.','Riders score 7–10 ×2, 11–12 ×3, and nothing on 6 or under.','Answer on your phone: only a right answer cashes in your stake.']},
  knockout:  {lines:['KNOCK','OUT'], strap:'STAY IN THE GAME', kind:'ELIMINATION', steps:['Everyone starts with three hearts.','A wrong answer breaks one. There are no points.','Six rounds of five questions, each harder than the last. It runs until one player is left; if more than one survives all thirty, one closest-number question decides it.']},
  punchline: {lines:['PUNCHLINE','PARTY'], strap:'MAKE THEM LAUGH', kind:'PARTY', steps:['Choose 3, 5 or 7 rounds and read a ridiculous writing prompt.','Send a funny reply from your phone.','Vote anonymously for your favourite punchline and collect points across rounds.']},
  cards:     {lines:['FILL THE','BLANK'], strap:'COMPLETE THE CHAOS', kind:'PARTY', steps:['Choose 3, 5 or 7 rounds and receive a private hand of phrase cards.','Pick the funniest way to finish the prompt.','Compare picks, vote anonymously, and score throughout the match.']},
  tracks:    {lines:['FORK IN','THE TRACKS'], strap:'DEFEND YOUR TRACK', kind:'TEAMS', steps:['One player drives and everyone else splits into two teams. Everyone gets one turn at the lever.','Choose one of three prompts on your phone each time, or write your own. Save your track, ruin the other one, then save yours again.','Make your case. The Driver pulls the lever to choose which track gets hit. The other track is spared.']},
  bluff:     {lines:['SPOT THE','BLUFF'], strap:'TRUST NO ONE', kind:'PARTY', steps:['Choose 3, 5 or 7 rounds. The secret bluff role rotates.','Everyone submits a private answer — one person never sees the prompt. Vote privately for the bluffer.','A correct vote earns 100 points. The bluffer earns 50 per fooled voter, up to 150, plus 100 for escaping. Most points wins.']},
  potato:    {lines:['HOT','POTATO'], strap:'PASS THE PRESSURE', kind:'PARTY', steps:['Choose one, three or five potatoes. Only the holder receives questions. In settings, you can find a symbol instead.','A correct answer passes to another connected player, favouring those with fewer turns. Wrong answers or skips keep it with you.','The holder at zero gets a catch. Fewest catches wins the match, including ties. Practice can run without a timer.']},
  quizrace:  {lines:['SYMBOL','DASH'], strap:'MATCH FAST. DRIVE FASTER.', kind:'RACING', steps:['Everyone races together. Your phone names a symbol: tap the match on your grid.','A quick match speeds you up; the wrong symbol slows you down. Arm Boost, then hit the next match for double the speed.','Ten in a row earns another Boost; fifteen sets your kart on fire. Shove a nearby rival to spin and slow them; a Shield blocks it. First to finish wins, or score league points across three races.']},
  showdown:  {lines:['TEAM','SHOWDOWN'], strap:'BETTER TOGETHER', kind:'TEAMS', steps:['Split into two to four teams.','Answer the team questions on phones.','The best average wins one point. Ties earn none.']},
  samepage:  {lines:['SAME','PAGE'], strap:'THINK ALIKE. SCORE TOGETHER.', kind:'PARTY', steps:['Everyone privately types an answer to the same creative prompt.','Answers are grouped on the big screen after everyone locks in.','Earn 100 points for each other person whose answer matches yours.']},
  spotlight: {lines:['SPOTLIGHT','WHEEL'],strap:'YOUR TURN TO SHINE',kind:'GAME SHOW',steps:['Choose one, two or three contestant turns per player.','The wheel selects a topic and another player as your expert.','The expert suggests an answer; the contestant makes the final choice. Earn 100 points for a correct contestant answer or 40 for a correct expert hint. Everyone else can play along privately for fun.']},
  brain: {lines:['BRAIN','LADDER'],strap:'CLIMB WITH YOUR MIND',kind:'PUZZLES',steps:['Choose a five, seven or ten-level climb.','Everyone starts with two lives; answer original number and logic puzzles privately.','Correct answers earn more points as the challenges get harder. Wrong or missed answers cost one life, and losing both means spectating.']},
  topanswers: {lines:['TOP','ANSWERS'],strap:'READ YOUR ROOM',kind:'PARTY SHOW',steps:['No talking until the reveal. Secretly choose your own favourite of four options.','Then secretly predict which answer will be the most popular among your group.','The TV reveals real vote counts. Your prediction earns 20 points per vote for the answer you predicted, plus 100 if it shares the most votes. Tied top answers both count.']},
  debate: {lines:['FLOOR','TIME'],strap:'WIN THE ROOM',kind:'LIVE DEBATE',steps:['Two speakers take opposite sides of one prompt. Each has the chosen speech timer (normally sixty seconds).','Everyone else votes privately for the better case. An 8–2 win earns six points. Ties earn zero.','Everyone speaks twice, once first and once second; a group of more than twelve speaks once each. The highest total wins.']},
  rare: {lines:['RARE','FIND'],strap:'STAND OUT TO SCORE',kind:'GAME SHOW',steps:['Play solo or in teams. Everyone privately answers the same question.','The game checks answers against its catalogue. The host reviews unfamiliar entries.','The fewer UK panel members who named it, the more you score. Choose room rarity in settings to play against your friends instead.']},
  bloodmoon: {lines:['BLOOD','MOON'],strap:'WHO IS THE VAMPIRE?',kind:'SECRET ROLES',steps:[
    'Tap “Your private brief” on your phone to peek at your role. Tap again to hide it. Vampires choose a bite, the Oracle checks a player and the Warden protects one.',
    'Villagers privately pick a suspect as a hunch. The TV counts how many night decisions remain. Only you can see your hunch the next day.',
    'Discuss at dawn, then vote in secret or abstain. Banish every vampire for a village win. Vampires win when they equal or outnumber the other survivors.',
  ]},
  wayoff: {lines:['WAY','OFF'],strap:'FURTHEST GUESS IS OUT',kind:'ELIMINATION',steps:['Everyone scrolls to their best guess at the same number question. The TV shows every guess turning live.','When the answer lands, the guess furthest from it is out; in a big room, several go at once. Anyone who did not guess is out too.','Fresh question, fewer players. The last one left wins.']},
  shade: {lines:['SHADE'],strap:'ONE WORD. ONE COLOUR.',kind:'COLOUR CLUES',steps:['One player is shown a secret square on a giant colour board and describes it out loud in a single word.','Drag the colours or tap the strip to jump. Pick a square and confirm. Give one guess for each of three words.','The exact square scores 3, one away 2, two away 1. The clue-giver scores for every guess on or beside the target, up to 9 a round.']},
  dontlook: {lines:['DON’T','LOOK!'],strap:'BACK TO THE TELLY',kind:'DESCRIBE IT',steps:['One player turns their back to the TV. A word appears on the screen behind them.','Their team describes it without saying it, and taps Correct or Pass on their phones.','Three rounds of sixty-second turns: speaking only, actions only, then anything goes. The most correct answers across all three rounds wins.']},
  catchup: {lines:['CATCH','UP'],strap:'SET IT. THEN BEAT IT.',kind:'TEAM CHASE',steps:['The room splits into two sides. One side has 60 seconds to answer as many questions as it can. The question is on the TV; anyone on the side can answer on their phone.','The other side then gets 60 seconds and fresh questions to beat that number. A wrong answer freezes your side for a moment.','Then the sides swap. Win a round by setting a target nobody catches, or by beating the one you were set.']},
  edge: {lines:['TUMBLE','TRAY'],strap:'ANSWER. DROP. TIP IT OVER.',kind:'COIN PUSHER',steps:['Everyone answers the same question on their phone at once. A right answer wins a counter, or two for a hard question.','Take turns to drop each counter down one of four chutes. A moving brass shelf shoves the tray forward.','Counters that fall off the front during your drop score for you; side gutters score nobody. The gold Lighthouse token is worth 15. Most points wins.']},
  sketch: {lines:['SKETCH','SPRINT'],strap:'DRAW FAST. GUESS FASTER.',kind:'DRAWING',steps:['Choose 3, 5 or 7 rounds; artists rotate across the group.','One artist draws a private prompt on their phone, live on the TV.','The other players get five guesses each. Earn 150 points for the first correct guess, 100 for second, 75 thereafter, and 50 for the artist when somebody guesses correctly.']},
};

export function launcherModes(filter = 'all') {
  return openFirst(modes.filter(([id]) => {
    const party = partyModes.includes(id) && id !== 'gridgambit';
    return filter === 'all' || party === (filter === 'party');
  }));
}

// Marble Race uses the same room and phone sessions through its own heat
// lifecycle. It is a picker entry, not a quiz mode or a scored playlist item.
const marble = {
  mode: ['marble', 'Marble Race', 'Pick a marble, then watch gravity do the rest down one of three packed courses.'],
  href: '/marble-preview/room.html', lines: ['MARBLE', 'RACE'], kind: 'RACING',
  steps: [`Host on the TV and pick a course, or Random. Join on phones and race with 2 to ${marbleRaceCapacity} players.`,
    'Pick a marble, then watch gravity do the rest. Nobody steers: pegs, bumpers, funnels and the pack decide it.',
    'First across the line wins. The race ends 15 seconds later; the rest are placed by distance.'],
  theme: {title:'Switchback Circuit', display:'Marble Display', weight:800, scheme:'dark'},
};
const marbleVariables = "--id-display:'Marble Display';--id-weight:800;--id-case:uppercase;--id-question:'House Sans';--id-bg1:#215a59;--id-bg2:#082f35;--id-surface:#113e43;--id-surface2:#215a59;--id-ink:#fff2d8;--id-muted:#c1dcd3;--id-accent:#6fe4c0;--id-accent2:#ff7547;--id-radius:18px;--id-cover:url('/covers/marble.webp');--id-cover-small:url('/covers/marble-small.webp');--mode-type:'Marble Display';--mode-weight:800;--game-accent:#6fe4c0;--mode-backdrop:#082f35;--mode-panel:#113e43;--mode-edge:#6fe4c066";

// A game that is Coming Soon has nowhere to go, so its tile only says so.
export const launcherRoute = id => id === 'marble' && !isComingSoon(id) ? marble.href : undefined;
export const launcherTheme = id => id === 'marble' ? marble.theme : identityOf(id);
export const launcherVariables = id => id === 'marble' ? marbleVariables : identityVariables(id);

export function homeLauncherModes(filter = 'all') {
  const list = launcherModes(filter);
  if (filter === 'party') return list;
  // Keep the separate race discoverable on the first phone page too.
  const at = list.findIndex(([id]) => id === 'board') + 1;
  return openFirst([...list.slice(0, at), marble.mode, ...list.slice(at)]);
}

export function launcherPageCount(filter = 'all') {
  return Math.max(1, Math.ceil(launcherModes(filter).length / LAUNCHER_PAGE_SIZE));
}

function identity(id) {
  if (id === 'marble') return marble;
  return identities[id] ?? {lines:[id.toUpperCase()],strap:'PLAY TOGETHER',kind:'GAME',steps:[]};
}

export function tileArt(id, isPreview = false) {
  const style = id === 'marble' ? {motif:'marbles'} : modeStyle(id);
  const {lines} = identity(id);
  return `<span class="tile-art ${isPreview?'tile-art-preview':''}" data-motif="${style.motif}" data-show="${id}" aria-hidden="true">
    ${isComingSoon(id) ? '<span class="tile-release-status"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V4a3 3 0 1 1 6 0v3"/></svg>Coming Soon</span>' : ''}<span class="tile-wordmark">${lines.map(line=>`<span>${line}</span>`).join('')}</span>
  </span>`;
}

export function launcherTile(mode) {
  const [id,name,description] = mode;
  if (launcherRoute(id)) return `<a class="game-tile" data-mode="marble" href="${marble.href}"
      style="${marbleVariables}" aria-label="Marble Race. Host a game on the TV or join on your phone.">
    ${tileArt(id)}<span class="tile-info"><span class="tile-kind">RACING</span><span class="tile-minimum">2–${marbleRaceCapacity}<span class="tile-players-word"> players</span></span></span>
  </a>`;
  const {kind} = identity(id);
  const players = playerRange(id);
  return `<button type="button" class="game-tile" data-action="preview-mode" data-mode="${id}"
      style="${modeVariables(id)}" aria-label="${name}. ${isComingSoon(id) ? 'Coming Soon. ' : ''}${description} Preview game details.">
    ${tileArt(id)}
    <span class="tile-info"><span class="tile-kind">${kind}</span><span class="tile-minimum">${players}<span class="tile-players-word"> players</span></span></span>
  </button>`;
}

export function launcherPreview(id) {
  const mode=modes.find(([key])=>key===id);
  if(!mode)return '';
  const [key,name,description]=mode;
  const {steps,kind}=identity(key);
  const players=playerRange(key);
  if (isComingSoon(key)) return `<div class="game-preview" style="${modeVariables(key)}" data-mode="${key}" data-scheme="${identityOf(key).scheme}">
    <div class="preview-cover">${tileArt(key, true)}</div>
    <div class="preview-copy"><header class="preview-heading"><div class="preview-overline">COMING SOON</div>
      <h2 id="preview-title">${name}</h2></header>
      <p class="preview-description">${description}</p>
      <p>${name} is coming soon and cannot be played yet.</p>
      <div class="preview-actions"><button type="button" class="button outline" data-action="close-preview">Back to games</button></div>
    </div></div>`;
  return `<div class="game-preview" style="${modeVariables(key)}" data-mode="${key}" data-scheme="${identityOf(key).scheme}">
    ${hasFilm(key) ? `<button type="button" class="preview-cover" data-action="preview-film" data-mode="${key}" aria-label="Watch how to play ${name}">
      ${tileArt(key,true)}<span class="preview-film-badge" aria-hidden="true"><i></i><span>How to play</span></span></button>`
      : `<div class="preview-cover">${tileArt(key,true)}</div>` }
    <div class="preview-copy">
      <header class="preview-heading">
        <div class="preview-overline"><span class="preview-dot"></span> ${kind} <span>·</span> ${players} PLAYERS</div>
        <h2 id="preview-title">${name}</h2>
      </header>
      <p class="preview-description">${description}</p>
      <section class="preview-rules">
        <h3>How to play</h3>
        <ol class="preview-steps">${steps.map((step,i)=>`<li><b>${String(i+1).padStart(2,'0')}</b><span>${step}</span></li>`).join('')}</ol>
      </section>
      <div class="preview-voice">
        <div class="narrator-controls">
          <button type="button" class="narrator-toggle" data-action="narrator-toggle" data-mode="${key}"
              aria-pressed="false" aria-label="Listen to ${name} introduction">
            <span data-narrator-symbol aria-hidden="true">▶</span><span data-narrator-label>Listen to intro</span>
          </button>
          <span class="narrator-mode" data-narrator-status role="status">${playableTake(key)?'Recorded: '+castNames(duoIntros[key]):narratorAsset(key)?'Recorded announcer':'Device read-aloud'}</span>
        </div>
        <details class="narrator-script">
          <summary>Read spoken introduction</summary>
          ${playableTake(key) ? duoIntros[key].map(([host,text])=>`<p><b>${hosts[host].name}:</b> ${spoken(text)}</p>`).join('') : `<p>${narration[key]}</p>`}
          ${narratorAsset(key) || playableTake(key) ? '<a class="narrator-credit" href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">Voice generated with ElevenLabs</a>' : ''}
        </details>
      </div>
      <div class="preview-actions">
        <button type="button" class="button primary" data-action="party" data-mode="${key}">Host a party <span aria-hidden="true">→</span></button>
        <button type="button" class="button outline" data-action="close-preview">Back to games</button>
      </div>
    </div>
  </div>`;
}

export function launcherSetupArtwork(id) {
  if(!identities[id])return '';
  return `<span class="tile-setup-art" style="${modeVariables(id)}">${tileArt(id,true)}</span>`;
}

/** Hot Potato when the host picks Find the symbol. */
export const findSymbolSteps = Object.freeze(['The holder’s phone names a symbol above a grid of symbols. Tap the match to pass the potato.',
  'A wrong tap freezes the grid for a moment. The grid grows from 6 symbols to 9, then 12, as the potato is passed.',
  'The holder at zero gets a catch. Fewest catches wins the match, including ties.']);
// The same concise, original game instructions power preview cards and player lobbies.
export function launcherSteps(id) { return [...identity(id).steps]; }

export function allLauncherIdentities() { return Object.keys(identities); }

/** Launcher copy for one game: wordmark lines, strapline, kind and steps. */
export function launcherCopy(id) { return identity(id); }
