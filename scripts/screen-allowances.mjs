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
  // ---- The shortest phone on its side ----------------------------------------------------------------------
  { kind: 'short', screen: /-phone-[a-z]-568x320$/, match: /^(3[2-9]|4[0-3])(\.\d+)?px tall /,
    reason: 'A 568×320 phone on its side, under the browser\u2019s bars, has room for the page or for full-size buttons, not both. The whole page comes first (the owner\u2019s rule: nothing scrolls, nothing is hidden), so buttons step from 44 to 41 to 38px and then shrink with the page, never below 32px (public/mobile-deck.js, THUMB_STEPS and SMALLEST). Reviewed on 24 December 2026.' },
];

export function allowed(name, kind, detail) {
  const game = name.split('-')[0];
  return accepted.some(entry => entry.kind === kind && (!entry.games || entry.games.includes(game))
    && (!entry.screen || entry.screen.test(name)) && entry.match.test(String(detail)));
}
export const acceptedFindings = accepted;
