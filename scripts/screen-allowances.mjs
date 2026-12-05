// Findings the screen harnesses accept, each with its reason. A finding is accepted only when its kind and text
// match an entry here (and, where given, its game and screen); anything else fails the run.
// Reviewed by eye on 5 December 2026: see docs/SCREEN_REVIEW_2026-12-05.md.
const accepted = [
  // ---- Phone buttons under 44px --------------------------------------------------------------------------
  // Only the board squares themselves (7px to 22px): any other Shade control under 44px still fails.
  { kind: 'short', games: ['shade'], match: /^(\d|1\d|2[0-4])(\.\d)?px tall /,
    reason: 'The 480-square colour board is the first of two steps: a rough tap on it opens the magnifier, where the guess is actually placed and whose squares are finger-sized.' },
  // ---- Content scrolled inside a panel -------------------------------------------------------------------
  { kind: 'cut', screen: /-question-phone/, match: /hidden in ruler-wheel:/,
    reason: 'The number wheel on the phone is meant to scroll: the guess is chosen by turning it, with the arrows, step buttons and typed box beside it.' },
];

export function allowed(name, kind, detail) {
  const game = name.split('-')[0];
  return accepted.some(entry => entry.kind === kind && (!entry.games || entry.games.includes(game))
    && (!entry.screen || entry.screen.test(name)) && entry.match.test(String(detail)));
}
export const acceptedFindings = accepted;
