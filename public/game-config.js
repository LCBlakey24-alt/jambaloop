export const categories = [
  ['general', 'General Knowledge', 'A little bit of everything.', 'brain', '#f4a9c7', 'General'],
  ['history', 'History', 'Big moments and famous faces.', 'landmark', '#f4c483', 'History'],
  ['news', 'World News', 'International headlines from 2023 to 2026.', 'globe', '#9edccc', 'News'],
  ['christmas', 'Christmas', 'Festive films, songs and traditions.', 'gift', '#f0a8a9', 'Christmas'],
  ['entertainment', 'Entertainment', 'Films, music, TV and pop culture.', 'clapperboard', '#c6b1f4', 'Showbiz'],
  ['sports', 'Sports', 'From the pitch to the Olympic pool.', 'trophy', '#f1d880', 'Sports'],
  ['geography', 'Geography', 'Capitals, landmarks and the world map.', 'map', '#a3dda6', 'Geography'],
  ['science', 'Science & Nature', 'Space, wildlife and the world around us.', 'flask-conical', '#98d2f3', 'Science'],
  ['food', 'Food & Drink', 'Ingredients and dishes from around the world.', 'utensils', '#ffba96', 'Food'],
  ['music', 'Music', 'Instruments, artists and iconic songs.', 'music', '#f89fd8', 'Music'],
  ['books', 'Books & Stories', 'Novels, authors and famous characters.', 'book-open', '#c6ccff', 'Books'],
  ['technology', 'Technology', 'Computers, gadgets and inventions.', 'cpu', '#b3e6a0', 'Tech'],
  ['art', 'Art & Design', 'Paintings, makers and design history.', 'palette', '#efd0e4', 'Art'],
  ['games', 'Games & Puzzles', 'Board games, video games and brain teasers.', 'gamepad-2', '#b7c9ff', 'Games'],
  ['animals', 'Animals', 'Wildlife, habitats and remarkable creatures.', 'paw-print', '#bde5ca', 'Animals'],
  ['space', 'Space & Astronomy', 'Planets, stars and space exploration.', 'orbit', '#c9b9f5', 'Space'],
  ['language', 'Words & Language', 'Grammar, wordplay, meanings and spelling.', 'book-open', '#f9cf99', 'Words'],
  ['maths', 'Maths & Numbers', 'Quick calculations, number patterns and logic.', 'sigma', '#99e7dc', 'Maths'],
  // Specialist packs (seventh field true): played as a topic of their own, but
  // kept out of Mixed Bag and Spin the Wheel so everyday games stay balanced.
  ['football', 'Football', 'World Cups, the Premier League and legendary clubs.', 'goal', '#9be3a8', 'Football', true],
  ['nba', 'NBA Basketball', 'Dunks, dynasties and the biggest names on court.', 'volleyball', '#ffb27a', 'NBA', true],
  ['nfl', 'NFL', 'Touchdowns, Super Bowls and gridiron greats.', 'shield', '#a9c4ff', 'NFL', true],
  ['nhl', 'NHL Ice Hockey', 'The Stanley Cup, the Great One and life on the ice.', 'snowflake', '#bfe9ff', 'NHL', true],
  ['f1', 'Formula 1', 'Champions, circuits and life in the fast lane.', 'flag-triangle-right', '#ff9f9f', 'F1', true],
  ['olympics', 'Olympics', 'Summer and Winter Games, legends and host cities.', 'medal', '#ffe08a', 'Olympics', true],
  ['disney', 'Disney & Pixar', 'Princesses, sidekicks, songs and animated classics.', 'castle', '#d7b8ff', 'Disney', true],
  ['superheroes', 'Superheroes', 'Comic-book heroes, villains and blockbuster films.', 'zap', '#ffcf6e', 'Heroes', true],
  ['mixed', 'Mixed Bag', 'A balanced mix of everyday topics in one game.', 'shuffle', '#a8c6f2', 'Mixed'],
];

/** Specialist packs are chosen on purpose; Mixed Bag and the wheel skip them. */
export const specialistCategories = categories.filter(row => row[6]).map(([id]) => id);
export const isSpecialist = id => specialistCategories.includes(id);

export const modes = [
  ['classic', 'Classic Quiz', 'Pick a topic and play straight through.', 'list-checks', '#f4a9c7'],
  ['wheel', 'Spin the Wheel', 'Spin for a topic and a twist: Double, Steal, Danger or Straight.', 'disc-3', '#c6b1f4'],
  ['board', 'Board Race', 'Roll the die and race around the trivia board.', 'dice-5', '#a7dfc5'],
  ['dice', 'Dice Rally', 'Bank a safe ×1 or ride two dice for double, treble or nothing.', 'dices', '#f6cc8b'],
  ['knockout', 'Knockout', 'Three hearts, six rounds that get harder. Last one standing wins.', 'heart', '#f0a8a9'],
  ['punchline', 'Punchline Party', 'Write a funny reply, then vote for your favourite.', 'message-circle', '#f6c9ac'],
  ['cards', 'Fill the Blank', 'Play a silly phrase from your private hand.', 'layers', '#c9dcf5'],
  ['tracks', 'Fork in the Tracks', 'Two teams build ridiculous tracks; every player gets a turn driving the trolley.', 'git-fork', '#c4e7ce'],
  ['bluff', 'Spot the Bluff', 'One player never sees the prompt. Vote for the bluff.', 'venetian-mask', '#f2d4ae'],
  ['bloodmoon', 'Bloodmoon', 'Vampires hide in Hollowmere. At night they choose whom to bite. By day the village votes on whom to banish.', 'moon', '#ff8a8f'],
  ['potato', 'Hot Potato', 'Answer correctly to pass the potato before the timer runs out.', 'timer', '#f5c1af'],
  ['quizrace', 'Symbol Dash', 'Tap the matching symbol to power your kart to the flag.', 'flag-triangle-right', '#1dd9be'],
  ['showdown', 'Team Showdown', 'Play together in two to four teams.', 'users-round', '#c1e3ec'],
  ['samepage', 'Same Page', 'Secretly write matching answers and score for thinking alike.', 'messages-square', '#77efdc'],
  ['spotlight', 'Spotlight Wheel', 'Take turns as contestant with an expert chosen by the wheel.', 'aperture', '#ffc88d'],
  ['brain', 'Brain Ladder', 'Solve logic puzzles to climb the ladder. You have two lives.', 'brain-circuit', '#86e7fa'],
  ['topanswers', 'Top Answers', 'Vote for your favourite, predict the room’s most popular choice, and reveal the real results.', 'chart-no-axes-column-increasing', '#ffca83'],
  ['rare', 'Rare Find', 'Give a right answer that few other people thought of.', 'gem', '#a2f4cd'],
  ['soclose', 'So Close', 'Guess the number. The closer you are, the more you score.', 'ruler', '#ffbf68'],
  ['wayoff', 'Way Off', 'Guess the number. The furthest guess is out each round.', 'target', '#ffd23f'],
  ['catchup', 'Catch Up', 'Set a target against the clock. The other side has to beat it.', 'timer', '#4cc9f0'],
  ['shade', 'Shade', 'One player describes a secret colour in a word. Everyone else hunts for it on a giant colour board.', 'palette', '#ff5fa2'],
  ['dontlook', 'Don’t Look!', 'Turn your back to the TV. Your team gets the word across in three rounds: speaking only, actions only, then anything goes.', 'eye-off', '#ff5fa2'],
  ['sketch', 'Sketch Sprint', 'One person draws a secret prompt live; everyone else races to guess it.', 'paintbrush', '#a4dcff'],
  ['moreless','More or Less','Two choices. Pick the one with more, or with less.', 'scale', '#80e9da'],
  ['gridgambit', 'Grid Gambit', 'Pick a topic and a square. Harder squares score more.', 'grid-3x3', '#ffcd72'],
  ['debate','Floor Time','Two speakers, two sides. Win the audience over in sixty seconds.', 'mic', '#ffa889'],
  ['bank', 'Bank', 'Call Higher or Lower, bank your run, and brave the final five. A Joker can wipe your saved points.', 'layers', '#f2d88f'],
  ['relicriot', 'Relic Riot', 'Pick one of twelve heroes and monsters, each with their own deck, and battle on your phone. Last one standing wins.', 'swords', '#eecb85'],
  ['colourcircuit', 'Colour Circuit', 'Match colours, numbers and symbols around the table. Switch direction, choose a colour and race to empty your hand.', 'shuffle', '#75e3cd'],
  ['strike', 'Pinfall Party', 'Bowl a Classic match, race for a single pin or send a whole crowd of pins flying. Play solo, head to head or in teams.', 'circle-dot', '#ff7a45'],
  ['offer', 'The Night Broker', 'Keep one sealed locker, open the rest and weigh the Broker’s offers while tipsters help or bluff. Fictional points.', 'luggage', '#5fd3c4'],
  ['edge', 'Tumble Tray', 'Answer to earn counters, then tip more over the edge.', 'coins', '#e9b64f'],
  ['slamdeck', 'Turnbuckle Tussle', 'Pick a rival and a move, read their hidden defences and play for the pin. No quiz questions.', 'bell-ring', '#ff5a36'],
];

export const defaultTheme = 'club';
// Also used by the race engine. The shelf must not import the track layout just to show a seat count.
export const marbleRaceCapacity = 24;
export const bankTargets = Object.freeze([20, 30, 40]);
export const bankJokerCounts = Object.freeze([1, 2]);
// Relic Riot: everyone for themselves, or Heroes v Monsters.
export const relicBattles = Object.freeze(['ffa', 'teams']);
export const defaultBankTarget = 20;
export const defaultBankJokerCount = 2;
// Turnbuckle Tussle: a Timed match of 15 bouts (default) or a Title match until one player holds every card.
export const slamMatches = Object.freeze(['timed', 'title']);
// Relaxed bell (accessibility): a 30-second bell question and a 1-second photo finish.
export const slamBells = Object.freeze(['standard', 'relaxed']);
// Pinfall Party setup (bowling stage 2, 13 December 2026): the ways to play, frames, teams and targets, their player
// limits and the lobby lines. The one source for these: kept here with the other host settings so the home screen
// loads no extra module; public/strike-options.js and public/strike-score.js re-export them for the server, the
// alley and public/strike-modes.js.
/** Classic's match length. */
export const strikeFrameOptions = Object.freeze([3, 5, 10]);
export const defaultStrikeFrames = 5;

/**
 * The modes. `min`/`max` are individual player counts; with Teams on, every mode that allows teams takes up to 30.
 * Big groups (19 December 2026): the two "everyone throws at once" modes take 30 on their own, since every bowler
 * throws every volley. Classic (one bowler at a time) stays at 8 and Final Pin (heats) at 16 on their own; bigger
 * groups play them in Teams.
 * `tv` is the one-line explanation the TV shows; `phone` the one the phone shows while waiting.
 */
export const strikeModes = Object.freeze([
  Object.freeze({id: 'classic', name: 'Classic', min: 1, max: 8, teams: true,
    tv: 'Ten pins, frames, strikes and spares. Highest score wins.',
    phone: 'Two taps a ball: stop the arrow, then the power bar.'}),
  Object.freeze({id: 'storm', name: 'Pin Storm', min: 2, max: 30, teams: true,
    tv: 'About a hundred pins. Everyone throws at once. Most pins over three throws wins.',
    phone: 'Everyone throws at once. Knock down as many pins as you can.'}),
  Object.freeze({id: 'lastpin', name: 'Last Pin Standing', min: 2, max: 30, teams: true,
    tv: 'One pin, bumpers up. Every ball rolls at once and they crash into each other. First to touch the pin wins the round.',
    phone: 'Everyone throws at once. First ball to touch the pin wins.'}),
  Object.freeze({id: 'finalpin', name: 'Final Pin', min: 2, max: 16, teams: true,
    tv: 'About a hundred pins that never reset. Take turns. Whoever knocks down the last pin wins the rack.',
    phone: 'Take turns at one big rack. Knock down the last pin to win.'}),
]);
export const strikeModeIds = Object.freeze(strikeModes.map(mode => mode.id));
export const defaultStrikeMode = 'classic';
export const strikeModeOf = id => strikeModes.find(mode => mode.id === id) ?? strikeModes[0];
export const isStrikeMode = id => strikeModeIds.includes(id);

/** Teams: 0 is everyone for themselves; 2–4 teams are picked automatically and fairly at the start. */
export const strikeTeamOptions = Object.freeze([0, 2, 3, 4]);
export const TEAM_MAX_PLAYERS = 30;
export const strikeTeamPalette = Object.freeze([
  Object.freeze({name: 'Tangerine', colour: '#ff8a4c'}),
  Object.freeze({name: 'Cyan', colour: '#5fe0ff'}),
  Object.freeze({name: 'Gold', colour: '#ffd23f'}),
  Object.freeze({name: 'Violet', colour: '#c77dff'}),
]);

/**
 * The alleys (owner, 23 December 2026: "unique designs to the bowling rink … different themes"). Looks only: every
 * alley rolls the same. What each one looks like is in strike-alleys.js, which only the bowling screens load.
 * "Surprise me" is settled by the server as a match starts, and never picks the last match's alley again.
 */
export const strikeAlleys = Object.freeze([
  ['starlight', 'Starlight Lanes'], ['beach', 'Sunset Beach'], ['frosty', 'Frosty Lanes'], ['temple', 'Jungle Temple'],
  ['sweets', 'Sweet Shop'], ['spooky', 'Spooky Manor'], ['moon', 'Moon Base'], ['city', 'Neon City'],
].map(entry => Object.freeze(entry)));
export const strikeAlleyIds = Object.freeze(strikeAlleys.map(([id]) => id));
export const surpriseAlley = 'surprise';
export const strikeAlleyChoices = Object.freeze([Object.freeze([surpriseAlley, 'Surprise me']), ...strikeAlleys]);
export const isStrikeAlley = id => id === surpriseAlley || strikeAlleyIds.includes(id);

/** First to this many round wins (Last Pin Standing) or rack wins (Final Pin). */
export const strikeTargetOptions = Object.freeze([1, 3, 5]);
export const defaultStrikeTarget = 3;
export const STORM_THROWS = 3;
/** Final Pin plays heats and a final from this many individual players (owner's brief: 6+). */
export const HEATS_FROM = 6;
export const FINAL_PIN_MARKS = 3;

/** Player-count limits for a mode with or without teams, and a reason when a room cannot start. */
export function strikeLimits(modeId, teams = 0) {
  const mode = strikeModeOf(modeId);
  if (teams) return {min: Math.max(2, teams), max: TEAM_MAX_PLAYERS};
  return {min: mode.min, max: mode.max};
}
export function strikeStartProblem(modeId, teams, players, frames) {
  const mode = strikeModeOf(modeId);
  if (teams && !mode.teams) return `${mode.name} has no Teams option.`;
  const {min, max} = strikeLimits(modeId, teams);
  if (players < min) return teams ? `Teams needs at least ${min} players, one for each team.` : `${mode.name} needs at least ${min} players.`;
  if (players > max) return teams ? `Teams takes up to ${max} players.` : `${mode.name} takes up to ${max} players. Turn on Teams for a bigger group.`;
  // Classic Teams bowl one team-mate per frame (Baker frames): enough frames that every team-mate bowls at least once.
  const biggest = teams ? Math.ceil(players / teams) : 0;
  if (mode.id === 'classic' && frames !== undefined && biggest > frames) {
    const enough = strikeFrameOptions.find(option => option >= biggest);
    return enough ? `Teams of ${biggest} need at least ${enough} frames so every team-mate bowls. Choose ${enough} frames or more teams.`
      : `Teams of ${biggest} are too big for Classic. Choose more teams.`;
  }
  return '';
}

// ---------------------------------------------------------------------------------------------------------------
// Lobby lines (game-views.js, night-settings.js): what the chosen setup is, in a few words.
const strikeCounted = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export function strikeSetupSummary({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const teams = strikeTeams ? ` · ${strikeTeams} teams` : '';
  if (mode.id === 'storm') return `Pin Storm · ${STORM_THROWS} throws at about 100 pins · everyone throws at once${teams}`;
  if (mode.id === 'lastpin') return `Last Pin Standing · first to ${strikeCounted(strikeTarget, 'round')} · bumpers up${teams}`;
  if (mode.id === 'finalpin') return `Final Pin · first to ${strikeCounted(strikeTarget, 'rack')} (heats and a final for 6+) · pins never reset${teams}`;
  return `${strikeCounted(strikeFrames, 'frame')} · standard ten-pin scoring · same start spot for everyone${strikeTeams ? ` · ${strikeTeams} teams take turns by frame` : ''}`;
}
export function strikeGroupingLine({strikeMode, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  if (strikeTeams) return `${strikeTeams} teams, picked automatically · up to ${TEAM_MAX_PLAYERS} bowlers`;
  const range = `${mode.min}–${mode.max} bowlers`;
  if (mode.id === 'storm' || mode.id === 'lastpin') return `${range} · everyone aims on their own phone at the same time`;
  if (mode.id === 'finalpin') return `${range} · turns in a random order`;
  return `${range} · the bowler whose turn it is aims on their phone`;
}
export function strikeNightParts({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const main = mode.id === 'classic' ? `${strikeFrames} frames` : mode.id === 'storm' ? `Pin Storm` : `${mode.name}, first to ${strikeTarget}`;
  return [main, ...(strikeTeams ? [`${strikeTeams} teams`] : []), 'No turn timer'];
}
// The Night Broker's host rules, shared by the server (offer-game.js), the setup form and the lobby summary. Kept here
// with the other host settings so the home screen loads no extra module; public/offer-rules.js re-exports them.
// Defaults follow the brief's recommendations (docs/BRIEF_THE_OFFER_2026-12-13.md, built 13 December 2026).
export const OFFER_FORMATS = Object.freeze(['auto', 'everyone', 'teams', 'draw']);
export const DEFAULT_OFFER_RULES = Object.freeze({size:'full', finalSwap:true, ranking:'total', spot:false, format:'auto', teams:3, draw:4});
/** "auto" plays Teams from this many players up (the brief's recommendation for 9+), otherwise everyone plays. */
export const AUTO_TEAMS_FROM = 9;

/** Normalised host rules, or undefined when anything is out of range. Missing keys take their defaults. */
export function readOfferRules(input) {
  if (input === undefined || input === null) return {...DEFAULT_OFFER_RULES};
  if (typeof input !== 'object' || Array.isArray(input)) return undefined;
  if (Object.keys(input).some(key => !Object.hasOwn(DEFAULT_OFFER_RULES, key))) return undefined;
  const rules = {...DEFAULT_OFFER_RULES, ...input};
  if (!['full', 'quick'].includes(rules.size) || typeof rules.finalSwap !== 'boolean' || !['total', 'best'].includes(rules.ranking)
    || typeof rules.spot !== 'boolean' || !OFFER_FORMATS.includes(rules.format)
    || ![2, 3, 4].includes(rules.teams) || !Number.isInteger(rules.draw) || rules.draw < 2 || rules.draw > 6) return undefined;
  return {size:rules.size, finalSwap:rules.finalSwap, ranking:rules.ranking, spot:rules.spot, format:rules.format, teams:rules.teams, draw:rules.draw};
}

/**
 * "Everyone takes a turn" seats at most this many contestants: a bigger group (up to 30, 19 December 2026)
 * plays Teams instead, so the game stays near an hour (one contestant turn is about five minutes).
 */
export const OFFER_EVERYONE_LIMIT = 12;
/** The format a room of this size actually plays. */
export const resolvedOfferFormat = (rules, playerCount) => rules.format === 'auto'
  ? playerCount >= AUTO_TEAMS_FROM ? 'teams' : 'everyone'
  : rules.format === 'everyone' && playerCount > OFFER_EVERYONE_LIMIT ? 'teams' : rules.format;

const formatLabel = (rules, players) => {
  const format = resolvedOfferFormat(rules, players ?? 0);
  if (format === 'teams') return `${rules.teams} teams take a turn each`;
  if (format === 'draw') return `${rules.draw} contestants drawn`;
  return rules.format === 'auto' ? `Everyone takes a turn (teams from ${AUTO_TEAMS_FROM} players)` : `Everyone takes a turn (teams above ${OFFER_EVERYONE_LIMIT} players)`;
};

/** One short lobby line describing the chosen rules. */
export function offerSummary(input, players) {
  const rules = readOfferRules(input) ?? DEFAULT_OFFER_RULES;
  return [rules.size === 'quick' ? 'Quick hall · 12 lockers · 4 offers' : 'Full hall · 20 lockers · 6 offers',
    rules.ranking === 'best' ? 'Best result wins' : 'Result + tips', rules.finalSwap ? 'Final swap on' : 'No final swap',
    formatLabel(rules, players), 'Fictional points only'].join(' · ');
}

export const difficulties = [
  ['standard', 'Standard question bank'],
  ['family', 'Family mix · ages 8+'],
  ['challenge', 'Challenge mix'],
];

export const formats = [
  ['mixed', 'Mixed formats'],
  ['choice', 'Multiple choice only'],
  ['boolean', 'True or false only'],
  ['estimate', 'Closest number only'],
  ['order', 'Put in order only'],
];

// The four question types a quiz can draw on. A room's `format` is either one
// type id, 'mixed' (all four), or a hand-picked combination joined with '+'
// in this order, e.g. 'choice+boolean'. One canonical spelling per choice
// keeps rematches, playlists and saved state comparable.
export const questionTypes = [
  ['choice', 'Multiple choice'],
  ['boolean', 'True or false'],
  ['estimate', 'Closest number'],
  ['order', 'Put in order'],
];
const typeIds = questionTypes.map(([id]) => id);
export const formatTypes = format => format === 'mixed' ? [...typeIds]
  : typeof format === 'string' ? format.split('+') : [];
export const formatId = types => {
  const picked = typeIds.filter(id => types.includes(id));
  return picked.length === typeIds.length ? 'mixed' : picked.join('+');
};
export const isQuestionFormat = format => {
  const types = formatTypes(format);
  return types.length > 0 && types.every(type => typeIds.includes(type))
    && new Set(types).size === types.length && formatId(types) === format;
};

export const teams = [
  ['Ruby', '#ff91ae'],
  ['Sapphire', '#96bcff'],
  ['Jade', '#83edc0'],
  ['Amber', '#ffd381'],
  ['Violet', '#c9a4ff'],
  ['Coral', '#ff9a76'],
  ['Teal', '#62d6e4'],
  ['Lime', '#c5ec74'],
];
// Board Race fits eight pieces on a space; every other team game plays 2 to 4 teams.
export const BOARD_PIECES = 8;
export const maximumTeams = mode => mode === 'board' ? BOARD_PIECES : 4;

export const wheelCategories = includeChristmas => categories.filter(([id]) =>
  id !== 'mixed' && !isSpecialist(id) && (includeChristmas || id !== 'christmas'));
export const categoryName = id => categories.find(category => category[0] === id)?.[1] ?? '';

export function questionCounts(mode, format, category) {
  if (cardTableModes.includes(mode) || mode === 'slamdeck') return [1];
  if (mode === 'bank' || mode === 'strike' || mode === 'offer' || mode === 'debate' || mode === 'bloodmoon' || mode === 'catchup' || mode === 'shade' || mode === 'dontlook') return [1];
  if (mode === 'knockout') return [60];
  // Tumble Tray: Short, Standard and Long games (owner approval, 13 December 2026).
  if (mode === 'edge') return [6, 10, 15];
  if (mode === 'wayoff') return [5];
  if (mode === 'gridgambit') return [36];
  if (mode === 'brain') return [5, 7, 10];
  if (mode === 'moreless') return [3, 5, 7, 10];
  if (mode === 'topanswers') return [3, 5, 7];
  if (mode === 'rare' || mode === 'sketch') return [3, 5, 7];
  if (['punchline','cards','bluff'].includes(mode)) return [3, 5, 7];
  if (mode === 'spotlight') return [1, 2, 3];
  if (['tracks','samepage'].includes(mode)) return [3, 5, 7];
  if (mode === 'board') return [12, 18, 24, 36, 48, 60, 72, 96, 120];
  // Single topics hold at least 15 multiple-choice and 15 true/false questions
  // (enforced by test/question-supply.test.js) but only five or six estimates
  // and orders, so those formats stay at one five-question round.
  // A combination that includes multiple choice or true/false tops itself up
  // from those types, so only estimate/order-only picks are capped.
  const singleTopic = mode !== 'wheel' && category !== 'mixed';
  const scarce = formatTypes(format).every(type => ['estimate', 'order'].includes(type));
  return singleTopic && scarce ? [5] : [5, 10, 15];
}

export const categoryGroups = [
  ['All topics', []],
  ['Science & nature', ['science', 'animals', 'space', 'technology', 'maths']],
  ['Culture', ['art', 'entertainment', 'music', 'books', 'language']],
  ['World & history', ['geography', 'history', 'news']],
  ['Leisure', ['sports', 'games', 'food', 'christmas']],
  ['Sport', ['sports', 'football', 'nba', 'nfl', 'nhl', 'f1', 'olympics']],
  ['Fandoms', ['disney', 'superheroes', 'entertainment']],
];

export const fixedQuestionModes = ['classic', 'dice', 'knockout', 'showdown', 'soclose', 'wayoff'];
// Closest-number shows share the wheel, the live board and the staged reveal.
export const estimateShows = ['soclose', 'wayoff'];
export const isEstimateShow = mode => estimateShows.includes(mode);

export const socialModes = ['punchline', 'cards', 'tracks'];
export const cardTableModes = Object.freeze(['relicriot', 'colourcircuit']);
export const partyModes = [...cardTableModes,'bank','strike','offer','edge','slamdeck','gridgambit','moreless','debate','bluff', 'bloodmoon', 'catchup', 'shade', 'dontlook', 'potato', 'samepage', 'spotlight', 'brain', 'topanswers', 'rare', 'sketch', ...socialModes];
export const scoreIntervals = [0, 1, 3, 5];
export const defaultScoreInterval = 3;
export const supportsScoreCheckpoints = mode => !['quizrace', 'knockout'].includes(mode) && !isEstimateShow(mode) && modes.some(([id]) => id === mode) && !partyModes.includes(mode);
export const minimumPlayers = mode => mode === 'debate' ? 4 : [...cardTableModes,'bank','offer','slamdeck','quizrace','soclose','gridgambit'].includes(mode) ? 2 : mode === 'wayoff' ? 3 : ['bluff', 'punchline', 'cards', 'samepage', 'spotlight', 'topanswers', 'rare', 'sketch'].includes(mode) ? 3
  : mode === 'brain' ? 2
  : mode === 'bloodmoon' ? 5
  : mode === 'catchup' ? 2
  : mode === 'shade' ? 3
  : mode === 'dontlook' ? 2
  : mode === 'tracks' ? 3 : ['potato', 'showdown'].includes(mode) ? 2 : 1;
// Tumble Tray is 1–12 individual players (solo is a score chase on the same tray), or up to 30 in 2–4 Teams.
export const edgeIndividualLimit = 12;
// One shared rule for how many players a game supports. `playStyle` matters
// only for Board Race, where individual racing uses at most eight pieces; the
// room itself can still hold a larger group that switches to Teams.
// Games with an adults-only After Hours prompt set. The host must switch it on.
export const afterHoursModes = Object.freeze(['tracks', 'punchline', 'cards', 'bluff', 'samepage', 'debate', 'dontlook']);
export const roomCapacity = 300;
// Big groups (owner, 19 December 2026: "every game should allow a large amount of people"): these games take up to
// 30, each with its own way of keeping everyone playing (docs/BIG_GROUPS_OTHER_GAMES_2026-12-19.md). This line comes
// first, so older entries for these games further down no longer apply.
export const bigGroupModes = Object.freeze(['debate', 'quizrace', 'gridgambit', 'strike', 'bloodmoon', 'shade', 'spotlight']);
export const BIG_GROUP_MAX = 30;
// Big groups (owner, 19 December 2026): the card tables seat up to their balanced number and deal a bigger
// group into crews that share a seat (table-crews.js); The Night Broker plays teams; Tumble Tray takes 30 in Teams.
export const bigGroupLimit = BIG_GROUP_MAX;

// The number of seats controlled collectively, or zero when everyone plays independently.
// Kept in sync with the authoritative table and stable limits by the crew tests.
export function sharedSeats(mode, players) {
  if (mode === 'bank' && players > 12) return 6;
  if (mode === 'relicriot' && players > 12) return 12;
  if ((mode === 'colourcircuit' || mode === 'slamdeck') && players > 8) return 8;
  return 0;
}
export const maximumPlayers = (mode, playStyle) =>
  bigGroupModes.includes(mode) ? BIG_GROUP_MAX
  : ['relicriot', 'colourcircuit', 'bank', 'offer'].includes(mode) ? bigGroupLimit
  : mode === 'edge' ? playStyle === 'individual' ? edgeIndividualLimit : bigGroupLimit
  // Turnbuckle Tussle: up to 8 wrestlers; from 9 players everyone shares them in eight stables (19 December 2026).
  : mode === 'slamdeck' ? 30
  : mode === 'catchup' ? 30
  : mode === 'dontlook' ? 30
  : mode === 'wayoff' ? 30
  : ['brain', 'topanswers', 'rare', 'moreless'].includes(mode) ? 30
  : mode === 'board' && playStyle === 'individual' ? BOARD_PIECES
  : roomCapacity;
// Room capacity is a configurable ceiling; smaller, game-specific limits are
// meaningful on a tile before the group chooses to host.
export function playerRange(mode) {
  const min = minimumPlayers(mode), max = maximumPlayers(mode);
  return max === roomCapacity ? `${min}+` : `${min}–${max}`;
}
export const capacityError = (mode, playStyle, players) => {
  const limit = maximumPlayers(mode, playStyle);
  if (players <= limit) return undefined;
  const name = modes.find(([id]) => id === mode)?.[1] ?? 'This game';
  if (mode === 'edge' && playStyle === 'individual') return `Tumble Tray supports up to ${edgeIndividualLimit} individual players. Choose Teams for a bigger group (up to ${bigGroupLimit}).`;
  return mode === 'board' && playStyle === 'individual'
    ? 'Individual Board Race supports up to eight racers. Choose Teams for larger groups.'
    : `${name} supports up to ${limit} players; this room has ${players}. Choose another game or a smaller group.`;
};
export const boardRollDuration = 5400;
// Dice Rally: the dice tumble, land, and stay up long enough to read what they pay.
export const diceRollDuration = 4600;

// Owner, 22 December 2026 (evening): only the question games are open. Games built on written prompts wait until the
// owner has gone through the prompts; 3D games wait because they slow the TV down; card, bluffing and drawing games
// wait too ("only have the ones that are question based"). To open a game again, add it here. Nothing was removed.
// Symbol Dash came back first, on 23 December 2026: it is flat now, and it needs no prompts. Pinfall Party is next, and
// is the one 3D view on the public site ("let's keep the 3D bowler"); a TV that cannot keep up gets its flat lane.
export const openGameIds = Object.freeze(['classic', 'wheel', 'board', 'dice', 'knockout', 'potato', 'showdown', 'spotlight',
  'brain', 'rare', 'soclose', 'wayoff', 'catchup', 'moreless', 'gridgambit', 'edge', 'quizrace', 'strike']);
export const isOpenGame = mode => openGameIds.includes(mode);
// The server marks the public page. Previews (the operator's switch, and the tests) open every game and the 3D views,
// so the waiting games keep being checked. Without the marker (standalone Node fixtures) every mode works.
const publicRelease = () => Boolean(globalThis.document?.querySelector('meta[name="jambaloop-coming-soon"][content="on"]'));
export const isComingSoon = mode => Boolean(mode) && !isOpenGame(mode) && publicRelease();
/** Three-dimensional views are off in the public release: each game shows its flat version. Pinfall Party's lane is the exception. */
export const flatViewsOnly = publicRelease;
/** Symbol Dash in two dimensions: always in the public release, and with ?flat while the 3D track can still be previewed. */
const askedFlat = new URLSearchParams(globalThis.location?.search ?? '').has('flat'); // read once: the address is tidied after loading
export const flatRace = () => flatViewsOnly() || askedFlat;
/** A list of [id, …] games with the ones that cannot be played yet at the back. */
export const openFirst = list => [...list.filter(([id]) => !isComingSoon(id)), ...list.filter(([id]) => isComingSoon(id))];
