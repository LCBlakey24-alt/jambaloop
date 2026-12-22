// Content changes are not a whole-bank fact-check. Keep factsCheckedOn separate.
// Record only editions that actually receive additions in the dated review.
// Reviews: docs/CONTENT_DEPTH_REVIEW_2026-11-30.md and
// docs/PARTY_DEPTH_AND_RECOVERY_RELEASE_2026-12-01D.md (Floor Time and Fork).
const questionModes = ['classic','wheel','board','dice','knockout','showdown',
  'potato','catchup','spotlight','gridgambit','soclose','wayoff','moreless','rare'];
const promptModes = ['punchline','cards','bluff','samepage','topanswers','dontlook','sketch','tracks','debate','brain'];
const adultModes = ['punchline','cards','bluff','samepage','tracks','debate','dontlook'];
const selectableFormats = ['classic','wheel','board','dice','knockout','showdown'];
const dates = modes => Object.freeze(Object.fromEntries(modes.map(mode =>
  [mode, ['tracks','debate'].includes(mode) ? '2026-12-01' : '2026-11-30'])));
// Spot the Bluff's family prompts gained a 145-prompt batch on 6 December 2026 (docs/POTATO_AND_BLUFF_PACING_2026-12-06.md);
// its After Hours prompts did not change then. Every After Hours edition gained the 12 December 2026 round, and
// Don't Look! gained its first After Hours list (docs/AFTER_HOURS_ROUND_2026-12-12.md).
// Family Floor Time gained 30 three-sided scenes in debate-family-dilemmas.js on 20 December.
export const contentUpdates = Object.freeze({family:Object.freeze({...dates([...questionModes,...promptModes]), bluff:'2026-12-06', debate:'2026-12-20'}),
  afterHours:Object.freeze(Object.fromEntries(adultModes.map(mode => [mode, '2026-12-12'])))});

export function contentUpdatedOn(state) {
  if (!state || state.quizTitle) return undefined;
  if (state.mode === 'potato' && state.potatoStyle === 'symbols') return undefined;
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
