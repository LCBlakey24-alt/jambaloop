// What the TV may read aloud, and which recorded clips read it (moved from moment-calls.js, 6 December 2026).
//
// Its recorded-prompt and debate tables are large and only matter on a TV with Sound and Read questions on, so the
// TV loads this file then (public/view-loader.js), never with the home screen.
import { recordedDebateClips } from './debate-recordings.js';
import { recordedChoiceClips, recordedPromptClips } from './prompt-recordings.js';

const publicQuizModes = new Set(['classic', 'wheel', 'board', 'dice', 'knockout', 'showdown', 'soclose', 'wayoff']);

// After Hours prompts that the hosts may read, under their own clip names (public/prompt-recordings.js).
const afterHoursReadModes = new Set(['punchline', 'cards', 'samepage']);

/** Only content that is on the shared TV during an open question or pitch. */
export function publicPrompt(state, registry) {
  if (!state || state.privateQuestions) return undefined;
  const { mode, phase, party = {} } = state;
  let prompt, clips;
  if (publicQuizModes.has(mode) && phase === 'question') {
    prompt = state.question?.prompt;
    // So Close and Way Off share one recorded set of measurement questions.
    if (['soclose', 'wayoff'].includes(mode)) clips = recordedPromptClips('estimate', prompt, registry);
  }
  else if ((mode === 'gridgambit' && phase === 'grid-question') || (mode === 'edge' && ['edge-question', 'edge-pot'].includes(phase)) || (mode === 'brain' && phase === 'brain-question') || (mode === 'spotlight' && phase === 'spotlight-expert')) prompt = party?.question?.prompt;
  else if ((mode === 'rare' && phase === 'rare-write') || (mode === 'topanswers' && phase === 'top-poll')) prompt = party?.prompt;
  else if (['punchline', 'cards', 'samepage'].includes(mode) && phase === 'party-write') prompt = party?.prompt;
  else if ((mode === 'debate' && phase === 'debate-first') || (mode === 'moreless' && phase === 'moreless-vote')) {
    const scenario = party?.scenario;
    const premise = mode === 'debate' ? scenario?.premise ?? party?.topic?.[0] : party?.prompt;
    const choices = mode === 'debate' ? scenario?.choices ?? party?.topic?.slice(1) : party?.options;
    if (typeof premise !== 'string' || !Array.isArray(choices) || choices.length !== 2 || !choices.every(item => typeof item === 'string' && item.trim())) return undefined;
    const lines = [premise, ...choices];
    prompt = lines.map(line => /[.?!]$/.test(line) ? line : line + '.').join(' ');
    // After Hours debates are found only under their own clip names; family recordings never play in an adult room.
    clips = mode !== 'debate' ? recordedChoiceClips('moreless', premise, choices, registry)
      : state.afterDark ? recordedChoiceClips('ah-debate', premise, choices, registry) : recordedDebateClips(scenario?.id, premise, choices);
  }
  if (typeof prompt !== 'string' || !prompt.trim()) return undefined;
  // Family party prompts recorded by the hosts; anything else is read by the device voice.
  clips ??= state.afterDark ? (afterHoursReadModes.has(mode) ? recordedPromptClips('ah-' + mode, prompt, registry) : undefined) : recordedPromptClips(mode, prompt, registry);
  return [JSON.stringify([state.code, state.game, mode, state.index]), prompt.replace(/_{2,}/g, 'blank'), clips];
}
