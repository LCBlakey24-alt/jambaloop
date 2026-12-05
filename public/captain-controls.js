// Who may move a game on (owner direction, 28 November 2026): the captain's phone is the room's remote
// control, so every step the TV host can move on, the captain can move on too, with the same checks that
// the request is for the step still on screen. The steps below are the only exceptions. Only the TV host
// moves them on, for the reason given, and the captain's phone says so where a button would otherwise be.
// The server (server.js, /advance) and the phone views both read this list, so they cannot disagree.
const tvOnlySteps = Object.freeze({
  // Rare Find's answer review: only the TV host sees the answers nobody recognised and judges them, and
  // only they know when they have finished (a decision can still be changed right up to the reveal).
  rare: Object.freeze({ phases: Object.freeze(['rare-review']),
    note: 'Only the TV host can move this step on, once every answer has been checked.' }),
  // Fork in the Tracks' card vote: closing it early lays the first card for any team that has not voted.
  // The captain plays on one of the teams, so they could pick the moment that decides the other team's card.
  // Stuck rooms (owner, 5 December 2026): once the TV has been gone for longer than the reconnect grace
  // (`whenTvGone`), the captain may close the vote, so a connected player who never votes cannot hold the room.
  tracks: Object.freeze({ phases: Object.freeze(['party-build']), whenTvGone: true,
    note: 'The vote closes by itself once both teams have chosen. Only the TV host can close it early.' }),
  // Floor Time: the captain is usually one of the two speakers or a voter, so ending a speech early, closing
  // the audience vote or moving past the verdict would let a contestant cut the other side's time or ballot.
  // The phone shows no button at these steps; the speeches end on their own clock.
  // As Fork's vote: the captain covers all four steps (and un-pausing) only while the TV is gone.
  debate: Object.freeze({ phases: Object.freeze(['debate-first', 'debate-second', 'debate-vote', 'debate-reveal']), whenTvGone: true,
    note: 'Only the TV host moves Floor Time on. Timed speeches also end when their clock runs out.' }),
  // Steps a playing captain could otherwise cut short to their own team's advantage (party audit, 30 November
  // 2026): ending another team's Don't Look! turn, closing a Sketch Sprint drawing just after their own correct
  // guess, or closing a Shade clue before others have guessed. These can run without a clock, so if the TV goes
  // away the captain may move them on again (`whenTvAway`), and the room is never stuck.
  dontlook: Object.freeze({ phases: Object.freeze(['look-turn']), whenTvAway: true,
    note: 'Only the TV host can end a turn early. The turn also ends when its clock runs out.' }),
  sketch: Object.freeze({ phases: Object.freeze(['sketch-draw']), whenTvAway: true,
    note: 'Only the TV host can close the drawing early. It also ends when everyone has guessed or the clock runs out.' }),
  shade: Object.freeze({ phases: Object.freeze(['shade-clue', 'shade-clue2', 'shade-clue3']), whenTvAway: true,
    note: 'Only the TV host can close a clue early. It moves on by itself once everyone has guessed.' }),
});

/** True when only the TV host may move this step of this game on. */
export function onlyTvMovesOn(mode, phase) {
  return Object.hasOwn(tvOnlySteps, mode) && tvOnlySteps[mode].phases.includes(phase);
}

/** True at a step the TV host normally moves on alone, but the captain may move on while the TV is away. */
export function tvStepWithFallback(mode, phase) {
  return onlyTvMovesOn(mode, phase) && tvOnlySteps[mode].whenTvAway === true;
}

/** True at a step the captain may cover once the TV has been gone for longer than the reconnect grace. */
export function tvStepWhenGone(mode, phase) {
  return onlyTvMovesOn(mode, phase) && tvOnlySteps[mode].whenTvGone === true;
}

/**
 * Whether the captain (not the TV host) may move this step on. `tvAway`: the TV has no live stream right now.
 * `tvGone`: it has had none for longer than the reconnect grace (server: room-presence.js tvGone).
 */
export function captainMayMove(mode, phase, tvAway = false, tvGone = false) {
  return !onlyTvMovesOn(mode, phase) || (tvStepWithFallback(mode, phase) && tvAway === true)
    || (tvStepWhenGone(mode, phase) && tvGone === true);
}

/** What the captain's phone says at a step only the TV host moves on (undefined for every other step). */
export function tvStepNote(mode, phase) {
  return onlyTvMovesOn(mode, phase) ? tvOnlySteps[mode].note : undefined;
}

/** Every step only the TV host moves on, as [mode, phase] pairs (for tests and audits). */
export const tvOnlyStepList = Object.freeze(Object.entries(tvOnlySteps).flatMap(([mode, { phases }]) => phases.map(phase => [mode, phase])));
