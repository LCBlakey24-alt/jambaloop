// Findings the party screen harness accepts, each with its reason. A finding is accepted only when its kind and
// text match an entry here (and, where given, its game); anything else fails the run. Reviewed 2 December 2026:
// see docs/SCREEN_REVIEW_2026-12-01.md.
const accepted = [
  // ---- Phone buttons under 44px --------------------------------------------------------------------------
  { kind: 'short', games: ['shade'], match: /tall (BUTTON|is-mine|is-near|is-target|shade-)/i,
    reason: 'The 480-square colour board is a two-step picker: a rough tap opens a magnified patch whose squares are finger-sized.' },
];

export function allowed(name, kind, detail) {
  const game = name.split('-')[0];
  return accepted.some(entry => entry.kind === kind && (!entry.games || entry.games.includes(game)) && entry.match.test(String(detail)));
}
export const acceptedFindings = accepted;
