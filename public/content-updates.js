// Content changes are not a whole-bank fact-check. Keep factsCheckedOn separate.
// Record only editions that actually receive additions in the dated review.
// Reviews: docs/CONTENT_DEPTH_REVIEW_2026-11-30.md and
// docs/PARTY_DEPTH_AND_RECOVERY_RELEASE_2026-12-01D.md (Floor Time and Fork).
const questionModes = ['classic','wheel','board','dice','knockout','showdown','quizrace',
  'potato','catchup','spotlight','gridgambit','soclose','wayoff','moreless','rare'];
const promptModes = ['punchline','cards','bluff','samepage','topanswers','dontlook','sketch','tracks','debate','brain'];
const adultModes = ['punchline','cards','bluff','samepage','tracks','debate'];
const selectableFormats = ['classic','wheel','board','dice','knockout','showdown'];
const dates = modes => Object.freeze(Object.fromEntries(modes.map(mode =>
  [mode, ['tracks','debate'].includes(mode) ? '2026-12-01' : '2026-11-30'])));
export const contentUpdates = Object.freeze({family:dates([...questionModes,...promptModes]), afterHours:dates(adultModes)});

export function contentUpdatedOn(state) {
  if (!state || state.quizTitle || state.mode === 'quizrace' && state.raceStyle === 'symbols') return undefined;
  // The measured panel and the two separately curated quiz packs have not changed.
  if (state.mode === 'rare' && state.rareScoring !== 'room') return undefined;
  if (questionModes.includes(state.mode) && ['family','challenge'].includes(state.difficulty)) return undefined;
  if (selectableFormats.includes(state.mode) && state.format === 'boolean') return undefined;
  return contentUpdates[state.afterDark ? 'afterHours' : 'family'][state.mode];
}

export function contentUpdatedLabel(state) {
  const date = contentUpdatedOn(state);
  if (!date) return '';
  const [year,month,day] = date.split('-').map(Number);
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const kind = questionModes.includes(state.mode) ? 'Question bank'
    : state.mode === 'debate' ? 'Debates' : state.mode === 'tracks' ? 'Cards' : state.mode === 'brain' ? 'Puzzles'
      : state.mode === 'dontlook' ? 'Clues' : state.mode === 'sketch' ? 'Drawing prompts' : 'Prompts';
  return `${kind} updated ${day} ${months[month-1]} ${year}`;
}
