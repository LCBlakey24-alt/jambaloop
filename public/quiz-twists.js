// Spin the Wheel and Dice Rally each have a rule of their own (owner, 6 December 2026). Both started as Classic
// Quiz with a spin or a roll in front; see docs/WHEEL_AND_DICE_TWISTS_2026-12-06.md.
//
// - Spin the Wheel: every spin lands on a topic and a twist for that question: Double, Steal, Danger or Straight.
// - Dice Rally: before the roll, each player privately banks a safe ×1 or rides the dice (7–10 ×2, 11–12 ×3,
//   6 or under scores nothing).
//
// The host can switch either game back to its earlier rules ("classic rules"). Shared by the server and screens.

export const twistModes = Object.freeze(['wheel', 'dice']);
/** Whether this game plays its twist (the default) rather than the classic rules. */
export const usesTwists = (mode, classicRules) => twistModes.includes(mode) && classicRules !== true;

export const wheelTwists = Object.freeze([
  Object.freeze({ id: 'double', name: 'Double', tag: '×2', rule: 'Every right answer scores double.' }),
  Object.freeze({ id: 'steal', name: 'Steal', tag: 'STEAL', rule: 'The fastest right answer steals points from the leader.' }),
  Object.freeze({ id: 'danger', name: 'Danger', tag: 'DANGER', rule: 'A wrong answer loses points. Not sure? Pass: it costs nothing.' }),
  Object.freeze({ id: 'straight', name: 'Straight', tag: 'STRAIGHT', rule: 'No twist: a straight question.' }),
]);
export const wheelTwist = id => wheelTwists.find(twist => twist.id === id);

/**
 * Draw each eligible twist once per bag. Mixed games can save Danger for
 * a later question, but estimate-only games cycle through three twists.
 * Nobody has points on the first question, so it is never Steal or Danger; a closest-number question has no
 * wrong answers, so it is never Danger. `pick(n)` returns a whole number below n.
 */
export function drawWheelTwist(bag, { index, questionType, estimateOnly = false, pick }) {
  if (estimateOnly && bag.includes('danger')) bag.splice(bag.indexOf('danger'), 1); // restored game
  if (!bag.length) {
    for (const { id } of wheelTwists) if (!estimateOnly || id !== 'danger') bag.push(id);
  }
  const fits = id => !(index === 0 && ['steal', 'danger'].includes(id)) && !(questionType === 'estimate' && id === 'danger');
  const options = bag.filter(fits);
  if (!options.length) return 'straight';
  const id = options[pick(options.length)];
  bag.splice(bag.indexOf(id), 1);
  return id;
}

/**
 * Pass on Danger (owner, 6 December 2026): only a Spin the Wheel Danger question offers a Pass, which scores
 * nothing and loses nothing. Classic rules and every other twist have no Pass.
 */
export const canPass = (mode, classicRules, motion) => mode === 'wheel' && usesTwists(mode, classicRules) && motion?.twist === 'danger';

/** Dice Rally's ride: 6 or under busts (×0), 7–10 doubles, 11–12 trebles. Banking is always ×1. */
export const rideStake = sum => sum >= 11 ? 3 : sum >= 7 ? 2 : 0;
/** The classic rules: the roll sets everyone's multiplier, and a low roll is still ×1. */
export const classicStake = sum => sum >= 11 ? 3 : sum >= 7 ? 2 : 1;
export const diceChoices = Object.freeze(['bank', 'ride']);

/** The points a player stakes on this question: a rider takes the roll, everyone else (undecided included) ×1. */
export const stakeFor = (choice, motion) => choice === 'ride' && Number.isInteger(motion?.ride) ? motion.ride : 1;

/** One TV sentence for each game, used by the lobby, guides and setup. */
export const twistSentence = Object.freeze({
  wheel: 'Everyone gets a turn to spin. Each spin lands on a topic and a twist: Double points, Steal from the leader, Danger where a wrong answer costs points, or a Straight question.',
  dice: 'Before each roll, privately bank a safe ×1 or ride the dice: 7–10 doubles your points, 11–12 trebles them, 6 or under scores nothing.',
});
/** How to play with the classic rules switched on (the lobby's steps follow the room's rules). */
export const classicSteps = Object.freeze({
  wheel: Object.freeze(['Take turns to flick the wheel on your phone for the next category.', 'Answer the question on your phone.', 'Score points across the rounds.']),
  dice: Object.freeze(['Roll two dice to set everyone’s points multiplier.', 'Totals of 2–6 score ×1, 7–10 ×2 and 11–12 ×3.', 'Answer on your phone to cash it in.']),
});
export const classicSentence = Object.freeze({
  wheel: 'Classic rules: the wheel picks the topic only, with no twists.',
  dice: 'Classic rules: the roll sets everyone’s multiplier: 2–6 ×1, 7–10 ×2, 11–12 ×3.',
});
