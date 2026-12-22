// Settings describe actual game phases. Zero always means no deadline.
export const STANDARD_QUESTION_SECONDS = 20;
export const defaultRaceAnswerSeconds = style => style === 'symbols' ? 4 : STANDARD_QUESTION_SECONDS;
const commonQuestions = new Set(['classic', 'dice', 'wheel', 'knockout', 'showdown', 'board', 'soclose', 'wayoff']);
export const defaultCommonAnswerSeconds = mode => commonQuestions.has(mode) ? STANDARD_QUESTION_SECONDS : 0;
export const answerDurations = Object.freeze([15, 20, 30, 45, 60, 90, 120]);
export const turnDurations = Object.freeze([15, 20, 30, 45, 60, 90, 120, 150, 180]);
export const questionDifficulties = Object.freeze([
  ['mixed', 'Mixed · levels 1–6'], ['easy', 'Easy · levels 1–2'],
  ['medium', 'Medium · levels 3–4'], ['hard', 'Hard · levels 5–6'],
]);
export function questionBand(value='mixed') {
  if(value==='mixed')return [1,6];
  const band=({easy:[1,2],medium:[3,4],hard:[5,6]})[value];
  if(!Array.isArray(band))throw new RangeError('Choose Easy, Medium, Hard or Mixed.');
  return band;
}
export const inQuestionBand = (level, value = 'mixed') => {
  const [min,max] = questionBand(value);
  return Number.isInteger(level) && level >= min && level <= max;
};
export const gradedModes = Object.freeze(['classic','dice','wheel','showdown','soclose','wayoff','potato','catchup','spotlight','rare','edge','slamdeck']);
export const bandLabel = value => questionDifficulties.find(([id]) => id === value)?.[1] ?? questionDifficulties[0][1];
export const timeLabel = seconds => seconds ? `${seconds} seconds` : 'No timer';
const field = (id, label, phases, seconds = 0, optional = true) => Object.freeze({id,label,phases:Object.freeze(phases),seconds,optional});
const writing = () => field('write','Answer / writing timer',['party-write']);
const voting = () => field('vote','Voting timer',['party-vote']);
export const phaseTimerFields = Object.freeze({
  punchline:[writing(),voting()], cards:[writing(),voting()], samepage:[writing()],
  bluff:[writing(),field('discussion','Discussion timer',['bluff-discuss']),voting()],
  tracks:[field('choose','Team card choice timer',['party-build'])],
  topanswers:[field('poll','Favourite-choice timer',['top-poll'],STANDARD_QUESTION_SECONDS),field('guess','Prediction timer',['top-guess'],STANDARD_QUESTION_SECONDS)],
  rare:[field('write','Answer timer',['rare-write'],STANDARD_QUESTION_SECONDS)],
  moreless:[field('answer','Answer timer',['moreless-vote'],STANDARD_QUESTION_SECONDS)],
  gridgambit:[field('answer','Answer timer',['grid-question'],STANDARD_QUESTION_SECONDS)],
  // Tumble Tray's drop timer is always on by default so an idle dropper cannot hold the game (13 December 2026).
  // Tumble Tray's Pot mode question has its own clock, on by default, so one answerer cannot hold the room (15 December 2026).
  edge:[field('answer','Answer timer',['edge-question'],STANDARD_QUESTION_SECONDS),field('drop','Drop timer',['edge-drop'],20,false),field('pot','Pot question timer',['edge-pot'],STANDARD_QUESTION_SECONDS,false)],
  spotlight:[field('advice','Expert advice timer',['spotlight-expert'],STANDARD_QUESTION_SECONDS),field('answer','Contestant answer timer',['spotlight-answer'],STANDARD_QUESTION_SECONDS)],
  brain:[field('answer','Puzzle answer timer',['brain-question'],STANDARD_QUESTION_SECONDS)],
  shade:[field('clue','Time for each clue and guesses',['shade-clue','shade-clue2','shade-clue3'])],
  catchup:[field('turn','Time per leg',['catch-leg'],60,false)],
  dontlook:[field('turn','Time per guessing turn',['look-turn'],60,false)],
  debate:[field('speech','Time per speech',['debate-first','debate-second'],60,false),field('vote','Audience vote timer',['debate-vote'])],
  sketch:[field('draw','Drawing timer',['sketch-draw'],90,false)],
  bloodmoon:[field('roles','Read your role',['blood-roles'],45,false),field('night','Night choices',['blood-night'],45,false),
    field('discussion','Day discussion',['blood-day'],150,false),field('vote','Banishment vote',['blood-vote'],45,false)],
});
export const timerFieldsFor = mode => phaseTimerFields[mode] ?? [];
export const phaseTimerField = (mode, phase) => timerFieldsFor(mode).find(field => field.phases.includes(phase));
export const phaseSeconds = (room, id, fallback) => room.phaseTimers?.[id] ?? fallback ?? timerFieldsFor(room.mode).find(field => field.id === id)?.seconds ?? 0;
export function validatePhaseTimers(mode, value) {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const fields = timerFieldsFor(mode);
  if (Object.keys(value).some(id => !fields.some(field => field.id === id)) ||
    Object.values(value).some(seconds => seconds !== 0 && !turnDurations.includes(seconds))) return;
  return {...value};
}
// Tumble Tray has two styles and each uses one question clock: the everyone-answers timer in the classic style,
// the pot question timer in Pot mode. The lobby lists only the one this room will use (16 December 2026).
const unusedTimer = state => state.mode === 'edge' ? (state.edgeStyle === 'pot' ? 'answer' : 'pot') : undefined;
export const timerSummary = state => timerFieldsFor(state.mode).filter(field => field.id !== unusedTimer(state))
  .map(field => `${field.label}: ${timeLabel(phaseSeconds(state,field.id))}`).join(' · ');

// Racing is Symbol Dash (owner, 22 December 2026): every new game matches symbols, and the question race is no
// longer offered. The game keeps its `quizrace` id, and its settings keep `raceStyle`, so playlists, saved rooms
// and replays made before then still load. A question race that was already under way in a restored room finishes
// as it began (quiz-race.js still runs it); the next game in that room is Symbol Dash.
export const offeredRaceStyle = 'symbols';
// What a question race was given when nobody chose a time: today's standard, and the 12 seconds used before it
// (still the old Brisk pace). Any other time was the host's own choice, and so is Off (0).
const questionDefaults = new Set([STANDARD_QUESTION_SECONDS, 12]);

/** These settings as a new game plays them. Anything but an old question race (or one with no style) is returned untouched. */
export function offeredRaceSettings(settings) {
  if (settings?.mode !== 'quizrace' || settings.raceStyle === offeredRaceStyle) return settings;
  const seconds = settings.raceQuestionSeconds;
  const keep = seconds !== undefined && !questionDefaults.has(seconds);
  return {...settings, raceStyle: offeredRaceStyle, category: 'mixed', includeChristmas: false,
    raceQuestionSeconds: keep ? seconds : defaultRaceAnswerSeconds(offeredRaceStyle)};
}

// The setup form and the lobby need these counts; the drawings (race-symbols.js) stay out of the home screen's download.
/** How many squares are on the grid for a difficulty, at a fraction of the race run (mixed grows as you go). */
export function symbolGridSize(difficulty, progress = 0) {
  if (difficulty === 'easy') return 6;
  if (difficulty === 'medium') return 9;
  if (difficulty === 'hard') return 12;
  if (difficulty === 'expert') return 16;
  return progress < .25 ? 6 : progress < .5 ? 9 : progress < .75 ? 12 : 16;
}
export const symbolGridSummary = difficulty => difficulty === 'mixed' ? `${symbolGridSize(difficulty, 0)} to ${symbolGridSize(difficulty, 1)} symbols` : `${symbolGridSize(difficulty)} symbols`;
/** The setup choices for how many symbols are on the phone at once. */
export const symbolGridChoices = Object.freeze([
  ['mixed', 'Mixed · grows from 6 to 16'], ['easy', 'Easy · 6 symbols'], ['medium', 'Medium · 9 symbols'],
  ['hard', 'Hard · 12 symbols'], ['expert', 'Expert · 16 symbols'],
]);

// Vince's recorded calls were written for the question race. In Symbol Dash a boost takes ten matches and fire takes
// fifteen, and nobody answers anything, so a call that counts to three or five or talks about answers is skipped.
const questionCall = /\b(three|five)\b|\banswers?\b|knows their stuff/i;
export const raceCallsAllowed = (lines, style) => lines.map(([, text]) => style !== offeredRaceStyle || !questionCall.test(text));
