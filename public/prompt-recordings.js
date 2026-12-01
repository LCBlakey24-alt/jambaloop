// Recorded readings of the family party prompts that the TV reads aloud
// (Same Page, Top Answers, Rare Find, Punchline Party, Fill the Blank, and
// More or Less with each of its answers, and the So Close and Way Off
// measurement questions, and the first two rungs of Brain Ladder),
// recorded on 1 December 2026 in Max's and Poppy's voices by
// scripts/generate-prompt-clips.mjs. A clip is found by a hash of the game and
// the exact prompt, so an edited or new prompt (and every After Hours prompt)
// simply falls back to the device voice instead of playing outdated words.
import { recordedPrompts } from './prompt-recordings-2026-12-01.js';

export const promptClipModes = Object.freeze(['samepage', 'topanswers', 'rare', 'punchline', 'cards', 'moreless', 'moreless-option', 'estimate', 'brain',
  // After Hours readings hash under their own names, so a Family room can never find one and an
  // After Hours room never plays a family clip. None is recorded yet (docs/ELEVENLABS_STAGED_2026-12-26.md).
  'ah-punchline', 'ah-cards', 'ah-samepage', 'ah-debate', 'ah-debate-option']);

/** FNV-1a (32-bit) of the game and the exact prompt, as eight hex digits. */
export function promptClipId(mode, prompt) {
  let hash = 0x811c9dc5;
  for (const char of `${mode}\n${prompt}`) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** The words as read: a written blank, or a lone "?" in a sequence, is read as "blank". */
export const promptSpoken = prompt => prompt.replace(/_{2,}/g, 'blank').replace(/(^|[\s,])\?(?=[\s,]|$)/g, '$1blank');

export function recordedPromptClips(mode, prompt, registry = recordedPrompts) {
  if (!promptClipModes.includes(mode) || typeof prompt !== 'string') return undefined;
  const id = promptClipId(mode, prompt);
  const speaker = Object.hasOwn(registry, id) ? registry[id] : undefined;
  if (!speaker) return undefined;
  return [{ text: promptSpoken(prompt), speaker, url: `/audio/prompts/${id}.mp3` }];
}

/** A More or Less question and its two answers, only when all three are recorded. */
export function recordedChoiceClips(mode, premise, choices, registry = recordedPrompts) {
  const parts = [recordedPromptClips(mode, premise, registry), ...choices.map(choice => recordedPromptClips(mode + '-option', choice, registry))].map(clips => clips?.[0]);
  return parts.length > 1 && parts.every(Boolean) ? parts : undefined;
}
