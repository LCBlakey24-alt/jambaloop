// Settings describe actual game phases. Zero always means no deadline.
// Every question gives people at least 30 seconds, and that is also what a new game starts with (owner, 22 December
// 2026; it was 20). Off is still offered. Racing is Symbol Dash, which times a symbol and not a question.
export const STANDARD_QUESTION_SECONDS = 30;
/** A question time chosen before the 30-second minimum (15 or 20, in a playlist, a saved setup or a room) is lifted to it. */
export const questionTime = seconds => seconds > 0 ? Math.max(seconds, STANDARD_QUESTION_SECONDS) : seconds;
export const defaultRaceAnswerSeconds = style => style === 'symbols' ? 4 : STANDARD_QUESTION_SECONDS;
const commonQuestions = new Set(['classic', 'dice', 'wheel', 'knockout', 'showdown', 'board', 'soclose', 'wayoff']);
export const defaultCommonAnswerSeconds = mode => commonQuestions.has(mode) ? STANDARD_QUESTION_SECONDS : 0;
export const answerDurations = Object.freeze([30, 45, 60, 90, 120]);
/** Times that used to be offered: still accepted, then lifted to the minimum. */
export const oldAnswerDurations = Object.freeze([15, 20]);
export const symbolDurations = Object.freeze([4, 8, 12, 15, 20, ...answerDurations]);
/** Hot Potato: seconds on the shared clock. Five minutes unless the host picks another time (owner, 22 December 2026; it was two). */
export const potatoDurations = Object.freeze([60, 90, 120, 180, 300]);
export const defaultPotatoSeconds = 300;
/** Hot Potato: what the holder does to pass it (owner, 22 December 2026). A room or saved setup without the field asks questions. */
export const potatoStyles = Object.freeze([['questions', 'Answer a question'], ['symbols', 'Find the symbol']]);
export const defaultPotatoStyle = 'questions';
/** Find the symbol: squares on the holder's phone. It grows with this potato's passes, so a long one stays tense. */
export const potatoGridSize = passes => passes >= 10 ? 12 : passes >= 4 ? 9 : 6;
/** A longer clock in words: 90 seconds, 1 minute, 5 minutes. */
export const clockWords = seconds => seconds % 60 ? `${seconds} seconds` : seconds === 60 ? '1 minute' : `${seconds / 60} minutes`;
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
/** A stage where people answer a question: never shorter than the question minimum. */
const question = (id, label, phases, optional = true) => Object.freeze({...field(id, label, phases, STANDARD_QUESTION_SECONDS, optional), question: true});
export const durationsFor = field => field.question ? turnDurations.filter(seconds => seconds >= STANDARD_QUESTION_SECONDS) : turnDurations;
const writing = () => field('write','Answer / writing timer',['party-write']);
const voting = () => field('vote','Voting timer',['party-vote']);
export const phaseTimerFields = Object.freeze({
  punchline:[writing(),voting()], cards:[writing(),voting()], samepage:[writing()],
  bluff:[writing(),field('discussion','Discussion timer',['bluff-discuss']),voting()],
  tracks:[field('teams','Time to find your team',['party-teams'],30),field('choose','Team card choice timer',['party-build'])],
  topanswers:[question('poll','Favourite-choice timer',['top-poll']),question('guess','Prediction timer',['top-guess'])],
  rare:[question('write','Answer timer',['rare-write'])],
  moreless:[question('answer','Answer timer',['moreless-vote'])],
  gridgambit:[question('answer','Answer timer',['grid-question'])],
  // Tumble Tray's drop timer is always on by default so an idle dropper cannot hold the game (13 December 2026).
  // Tumble Tray's Pot mode question has its own clock, on by default, so one answerer cannot hold the room (15 December 2026).
  edge:[question('answer','Answer timer',['edge-question']),field('drop','Drop timer',['edge-drop'],20,false),question('pot','Pot question timer',['edge-pot'],false)],
  spotlight:[question('advice','Expert advice timer',['spotlight-expert']),question('answer','Contestant answer timer',['spotlight-answer'])],
  brain:[question('answer','Puzzle answer timer',['brain-question'])],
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
export const phaseSeconds = (room, id, fallback) => {
  const field = timerFieldsFor(room.mode).find(field => field.id === id);
  const seconds = room.phaseTimers?.[id] ?? fallback ?? field?.seconds ?? 0;
  return field?.question ? questionTime(seconds) : seconds;
};
export function validatePhaseTimers(mode, value) {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const fields = timerFieldsFor(mode);
  if (Object.keys(value).some(id => !fields.some(field => field.id === id)) ||
    Object.values(value).some(seconds => seconds !== 0 && !turnDurations.includes(seconds))) return;
  return Object.fromEntries(Object.entries(value).map(([id, seconds]) => [id, fields.find(field => field.id === id).question ? questionTime(seconds) : seconds]));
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
// What a question race was given when nobody chose a time: 20 seconds in its last days, and the 12 seconds used
// before that (and the old Brisk pace). Any other time was the host's own choice, and so is Off (0).
const questionDefaults = new Set([20, 12]);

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
  ['mixed', 'Mixed · 6 to 16'], ['easy', 'Easy · 6 symbols'], ['medium', 'Medium · 9 symbols'],
  ['hard', 'Hard · 12 symbols'], ['expert', 'Expert · 16 symbols'],
]);

// Vince's recorded calls were written for the question race. In Symbol Dash a boost takes ten matches and fire takes
// fifteen, and nobody answers anything, so a call that counts to three or five or talks about answers is skipped.
const questionCall = /\b(three|five)\b|\banswers?\b|knows their stuff/i;
export const raceCallsAllowed = (lines, style) => lines.map(([, text]) => style !== offeredRaceStyle || !questionCall.test(text));
/** Hot Potato's calls say "answer fast": skipped when the holder is finding a symbol. */
export const potatoCallsAllowed = (lines, style) => lines.map(take => style !== 'symbols' || !questionCall.test(JSON.stringify(take)));

// ---- Spin the Wheel: everyone gets a turn (wheel-turns.js) ----
/** With more players than this, a question has a small crew who flick together instead of one spinner. */
export const WHEEL_MAX_QUESTIONS = 12;
/** Enough questions for everyone to spin once: the chosen number, or one each up to twelve. */
export const wheelQuestionCount = (chosen, players) => Math.max(chosen, Math.min(players, WHEEL_MAX_QUESTIONS));
