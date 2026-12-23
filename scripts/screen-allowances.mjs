// Findings the screen harnesses accept, each with its reason. A finding is accepted only when its kind and text
// match an entry here (and, where given, its game and screen); anything else fails the run.
// Reviewed by eye on 5 December 2026: see docs/SCREEN_REVIEW_2026-12-05.md.
const accepted = [
  // ---- Content scrolled inside a panel -------------------------------------------------------------------
  { kind: 'cut', screen: /-question-phone/, match: /hidden in ruler-wheel:/,
    reason: 'The number wheel on the phone is meant to scroll: the guess is chosen by turning it, with the arrows, step buttons and typed box beside it.' },
  { kind: 'cut', games: ['quizrace'], screen: /-phone/, match: /hidden in race-driver-view:/,
    reason: 'The kart\'s painted bonnet runs off the bottom of the driver view on purpose. The steering and Tilt buttons sit inside it.' },
];

export function allowed(name, kind, detail) {
  const game = name.split('-')[0];
  return accepted.some(entry => entry.kind === kind && (!entry.games || entry.games.includes(game))
    && (!entry.screen || entry.screen.test(name)) && entry.match.test(String(detail)));
}
export const acceptedFindings = accepted;
