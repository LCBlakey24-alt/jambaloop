// Original Jambaloop cast recordings. Exact wording prevents an edited prompt
// from accidentally playing an outdated line. Only request the two drawn choices.
// The first six were recorded by hand; the rest of the family prompts were
// recorded on 1 December 2026 by scripts/generate-debate-clips.mjs.
import { recordedDebateTakes } from './debate-recordings-2026-12-01.js';

const handRecorded = new Map([
  ['long-weekend', { speaker: 'poppy', lines: [
    "Your family has one long weekend away. Where should everyone go?",
    "A theme park",
    "A beach house",
    "A lakeside campsite",
    "A castle sleepover",
    "A city food festival",
  ] }],
  ['lucky-tickets', { speaker: 'max', lines: [
    "Your friends have won a whole row of tickets for Friday night. Which event should they pick?",
    "A concert by their favourite band",
    "A cup final",
    "A live magic show",
    "An outdoor film premiere",
    "A theatre musical",
  ] }],
  ['rainy-reunion', { speaker: 'poppy', lines: [
    "Rain has cancelled the family picnic. What should everyone do indoors instead?",
    "A board game tournament",
    "A film marathon",
    "A team bake-off",
    "A living-room treasure hunt",
    "A kitchen disco",
  ] }],
  ['dinner-help', { speaker: 'max', lines: [
    "Twelve relatives are coming for dinner. Which kitchen helper should you book for the evening?",
    "A chef to cook the meal",
    "A crew to handle the washing-up",
    "A baker to make dessert",
    "A host to keep everyone entertained",
    "A shopper to find every ingredient",
  ] }],
  ['scenic-route', { speaker: 'max', lines: [
    "Your friends want the journey to be the holiday. How should they explore the coast?",
    "A train with picture windows",
    "A road trip in a campervan",
    "A cycling tour between villages",
    "A sailing trip from port to port",
    "A walking holiday along the cliffs",
  ] }],
  ['everyday-magic', { speaker: 'poppy', lines: [
    "A travelling magician lends you one everyday power until Friday. Which one is worth having?",
    "Instantly find anything you lost",
    "Always arrive just as the bus does",
    "Grow a ripe snack from any seed",
    "Understand what pets are saying",
    "Make any queue move twice as fast",
  ] }],
]);
export const handRecordedDebateIds = [...handRecorded.keys()];
const takes = new Map([...handRecorded, ...Object.entries(recordedDebateTakes)]);

export function recordedDebateClips(id, premise, choices) {
  const take = takes.get(id);
  if (!take || take.lines[0] !== premise || choices.some(choice => take.lines.indexOf(choice) < 1)) return undefined;
  return [premise, ...choices].map(text => ({
    text, speaker: take.speaker, url: `/audio/debate/${id}-${take.lines.indexOf(text)}.mp3`,
  }));
}
