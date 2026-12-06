// The server side of the Spin the Wheel and Dice Rally twists (owner, 6 December 2026).
// docs/WHEEL_AND_DICE_TWISTS_2026-12-06.md. Everything here runs inside reveal(), which runs once per question,
// so each twist is scored exactly once. Room fields are plain data (a Map and plain objects) so a sealed room
// copy carries them across a deploy, and none of this needs a timer of its own.
import { presentDuringQuestion } from './room-presence.js';
import { stakeFor, usesTwists } from './public/quiz-twists.js';

const face = player => ({ id: player.id, name: player.name, avatar: player.avatar });

/** The multiplier this player's answer earns: their own Dice Rally stake, otherwise 1. */
export function answerStake(room, key) {
  if (room.mode !== 'dice' || !usesTwists(room.mode, room.classicRules)) return 1;
  return stakeFor(room.diceChoices?.get(key), room.motion);
}

/**
 * Danger: each wrong answer loses the question's base points, never taking a score below zero. No answer
 * costs nothing, so a phone that slept through the question loses nothing. Team play takes the loss out of
 * the team's tally before it is averaged over the members who were here. A pass costs nothing either.
 */
export function scoreDanger(room, question, tallies) {
  const cost = room.scoring?.base ?? 0;
  let wrong = 0;
  let passed = 0;
  for (const [key, answer] of room.answers) {
    const player = room.players.get(key);
    if (answer.won || !player) continue;
    // A pass is the safe way out: it costs nothing.
    if (answer.pass) { passed++; continue; }
    wrong++;
    const lost = Math.min(cost, Math.max(0, player.score));
    answer.lost = lost;
    player.score -= lost;
    if (room.teams.length && room.teams[player.team]) tallies[player.team] -= lost;
  }
  return { twist: 'danger', cost, wrong, passed, type: question.type };
}

/**
 * Steal: the fastest right answer takes the question's base points from the leader, or as many as the leader
 * has. The leader is the highest scorer who was here for the question (or answered it): a phone that was away
 * is never robbed. In team play the thief's team takes them from the leading team that had someone here.
 * Called after this question's points (and team averages) are in.
 */
export function scoreSteal(room, { compareTeams, comparePlayers, present }) {
  const amount = room.scoring?.base ?? 0;
  let thiefKey;
  for (const [key, answer] of room.answers) {
    if (!answer.won || !room.players.has(key)) continue;
    if (thiefKey === undefined || answer.elapsed < room.answers.get(thiefKey).elapsed) thiefKey = key;
  }
  if (thiefKey === undefined) return { twist: 'steal', outcome: 'nobody', amount };
  const thief = room.players.get(thiefKey);
  const answer = room.answers.get(thiefKey);
  if (room.teams.length) {
    const side = room.teams[thief.team];
    const victim = side && room.teams.filter(team => team.id !== side.id && present[team.id] > 0 && team.score > 0).sort(compareTeams)[0];
    if (!victim) return { twist: 'steal', outcome: 'empty', amount, thief: face(thief), team: side?.id };
    const taken = Math.min(amount, victim.score);
    victim.score -= taken;
    side.score += taken;
    answer.stole = taken;
    return { twist: 'steal', outcome: 'stolen', amount: taken, thief: face(thief), team: side.id, victimTeam: victim.id };
  }
  const victims = [...room.players].filter(([key, player]) => key !== thiefKey && player.score > 0
    && (room.answers.has(key) || presentDuringQuestion(room, key))).sort(([, a], [, b]) => comparePlayers(a, b));
  if (!victims.length) return { twist: 'steal', outcome: 'empty', amount, thief: face(thief) };
  const [victimKey, victim] = victims[0];
  const taken = Math.min(amount, victim.score);
  victim.score -= taken;
  thief.score += taken;
  answer.stole = taken;
  // The victim's key stays on the server: screens are told only about their own phone (publicTwist).
  return { twist: 'steal', outcome: 'stolen', amount: taken, thief: face(thief), victim: face(victim), victimKey };
}

/** Dice Rally at the reveal: who rode and how each did. Shown on the TV only once the question has closed. */
export function rideResult(room) {
  const riders = [];
  let banked = 0;
  for (const [key, player] of room.players) {
    if (room.diceChoices?.get(key) !== 'ride') { banked++; continue; }
    const answer = room.answers.get(key);
    riders.push({ ...face(player), won: Boolean(answer?.won), answered: Boolean(answer), points: answer?.won ? answer.points : 0 });
  }
  return { ride: room.motion?.ride, riders, banked };
}

/**
 * What a screen may see of the twists. The TV sees how many have chosen during the choice and, after the
 * question closes, who rode. A phone sees only its own choice, stake and outcome; never anyone else's choice.
 */
export function publicTwist(room, key, { isHost, hiddenScores }) {
  if (!usesTwists(room.mode, room.classicRules) || ['lobby', 'finished'].includes(room.phase)) return undefined;
  const revealed = room.phase === 'reveal';
  if (room.mode === 'dice') {
    const own = room.diceChoices?.get(key);
    const view = { rules: 'ride' };
    if (room.phase === 'ready') view.chosen = room.diceChoices?.size ?? 0;
    if (room.players.has(key)) {
      view.own = own ?? null;
      if (['question', 'reveal'].includes(room.phase)) view.stake = stakeFor(own, room.motion);
    }
    if (isHost && revealed && room.twistResult) {
      const { riders, banked, ride } = room.twistResult;
      // Sized for a big room: twelve riders plus the totals.
      view.result = { ride, riderCount: riders.length, banked, riders: riders.slice(0, 12).map(({ points, ...row }) => hiddenScores ? row : { ...row, points }) };
    }
    return view;
  }
  const view = { rules: 'twist', twist: room.motion?.twist };
  // This phone's own Danger pass, never anyone else's (the TV learns who passed only at the reveal, via lockIns).
  if (room.answers.get(key)?.pass && ['question', 'reveal'].includes(room.phase)) view.passed = true;
  if (!revealed || !room.twistResult) return view;
  const result = room.twistResult;
  if (result.twist === 'danger') view.result = { twist: 'danger', cost: result.cost, wrong: result.wrong, passed: result.passed ?? 0 };
  if (result.twist === 'steal') {
    // Naming who was robbed would say who leads while the scores are hidden between checkpoints.
    view.result = { twist: 'steal', outcome: result.outcome, amount: result.amount, thief: result.thief,
      victim: hiddenScores ? undefined : result.victim, team: result.team, victimTeam: hiddenScores ? undefined : result.victimTeam };
  }
  const answer = room.answers.get(key);
  if (answer?.lost !== undefined) view.lost = answer.lost;
  if (answer?.stole) view.stole = answer.stole;
  if (!hiddenScores && result.twist === 'steal' && result.victimKey === key) view.robbed = result.amount;
  return view;
}
