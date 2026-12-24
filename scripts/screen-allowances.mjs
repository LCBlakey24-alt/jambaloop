// Findings the screen harnesses accept, each with its reason. A finding is accepted only when its kind and text
// match an entry here (and, where given, its game and screen); anything else fails the run.
// Reviewed by eye on 5 December 2026: see docs/SCREEN_REVIEW_2026-12-05.md.
const accepted = [
  // ---- Content scrolled inside a panel -------------------------------------------------------------------
  { kind: 'cut', screen: /-question-phone/, match: /hidden in ruler-wheel:/,
    reason: 'The number wheel on the phone is meant to scroll: the guess is chosen by turning it, with the arrows, step buttons and typed box beside it.' },
  // ---- Contrast measured against the wrong thing ---------------------------------------------------------
  { kind: 'faint', games: ['catchup'], screen: /-tv\d+$/, match: /span in li:/,
    reason: 'The names stand above their team desk, on the dark stage, in white. The check measures them against the desk they belong to. Reviewed by eye on 24 December 2026.' },
];

export function allowed(name, kind, detail) {
  const game = name.split('-')[0];
  return accepted.some(entry => entry.kind === kind && (!entry.games || entry.games.includes(game))
    && (!entry.screen || entry.screen.test(name)) && entry.match.test(String(detail)));
}
export const acceptedFindings = accepted;
