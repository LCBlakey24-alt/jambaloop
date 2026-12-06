// Screens for the Spin the Wheel and Dice Rally twists (owner, 6 December 2026). The server decides everything;
// these only draw what `state.twist` says. A phone is never shown another player's bank-or-ride choice.
import { wheelTwist, wheelTwists } from './quiz-twists.js';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const points = value => Number(value ?? 0).toLocaleString();
const plural = (count, one, many = one + 's') => `${count} ${count === 1 ? one : many}`;
const teamName = (s, id) => s.teams?.[id]?.name;

/** True when this game is playing its twist (state.twist is only sent then). */
export const twistLive = s => Boolean(s.twist) && ['wheel', 'dice'].includes(s.mode);

/** A small chip naming one wheel twist. */
const twistChip = (id, extra = '') => {
  const twist = wheelTwist(id);
  return twist ? `<span class="twist-chip twist-${twist.id}${extra}">${twist.tag}</span>` : '';
};

/** The four twists, for the TV while the wheel waits: players learn them before the first spin. */
function wheelLegend() {
  return `<ul class="twist-legend" aria-label="Twists the wheel can land on">${wheelTwists.map(twist =>
    `<li>${twistChip(twist.id)}<span>${twist.rule}</span></li>`).join('')}</ul>`;
}

/** The twist this spin landed on. While the wheel turns it waits for the landing (the CSS delay), unless motion is reduced. */
function twistCard(s, { landing = false } = {}) {
  const twist = wheelTwist(s.twist?.twist);
  if (!twist) return '';
  const cost = s.scoring?.base;
  const detail = twist.id === 'steal' ? `The fastest right answer takes up to ${points(cost)} from the leader.`
    : twist.id === 'danger' ? `A wrong answer costs ${points(cost)}. Not sure? Pass: it costs nothing.`
    : twist.rule;
  return `<div class="twist-card twist-${twist.id}${landing ? ' is-landing' : ''}" role="status" style="--twist-delay:${landing ? Math.max(0, (s.motion?.duration ?? 0) - 200) : 0}ms">
    <span class="twist-card-label">TWIST</span><strong>${twist.name}</strong><small>${detail}</small></div>`;
}

const rideTable = '<div class="dice-rules ride-rules" aria-label="Ride the dice"><span>2–6 <b>×0</b></span><span>7–10 <b>×2</b></span><span>11–12 <b>×3</b></span></div>';

/**
 * Before the roll. The wheel shows its twists; Dice Rally asks each phone to bank or ride (its one current
 * action), and the TV counts how many have chosen without saying who chose what.
 */
export function twistTurnPanel(s, { host }) {
  if (!twistLive(s)) return '';
  const rolling = s.phase === 'rolling';
  if (s.mode === 'wheel') return rolling ? twistCard(s, { landing: true }) : host ? wheelLegend() : '';
  if (rolling) return host ? '' : rideStatus(s);
  if (host) return `<div class="ride-choice-tv"><p class="ride-question"><strong>Bank ×1</strong> or <strong>ride the dice</strong>? Everyone chooses privately on their phone.</p>
    ${rideTable}<p class="ride-count" role="status">${plural(s.twist.chosen ?? 0, 'player has', 'players have')} chosen. No choice means bank.</p></div>`;
  if (!s.player) return '';
  const own = s.twist.own;
  return `<div class="ride-choice" role="group" aria-label="Bank or ride">
    <button type="button" class="ride-option is-bank" data-action="dice-choice" data-choice="bank" aria-pressed="${own === 'bank'}"><b>Bank</b><small>Safe ×1, whatever the roll</small></button>
    <button type="button" class="ride-option is-ride" data-action="dice-choice" data-choice="ride" aria-pressed="${own === 'ride'}"><b>Ride</b><small>7–10 ×2 · 11–12 ×3 · 2–6 ×0</small></button>
    <p class="ride-own" role="status">${own === 'ride' ? 'You’re riding the dice. Tap Bank to play safe instead.' : own === 'bank' ? 'You’ve banked ×1. Tap Ride to gamble instead.' : 'Choose before the roll. No choice means bank.'}</p>
  </div>`;
}

/** A phone's own stake once the dice have landed. */
function rideStatus(s) {
  const own = s.twist?.own;
  if (!s.player) return '';
  if (s.phase === 'rolling') return `<p class="ride-own" role="status">${own === 'ride' ? 'You’re riding these dice…' : 'You banked ×1.'}</p>`;
  const stake = s.twist.stake;
  if (own !== 'ride') return '<p class="ride-stake is-bank" role="status"><strong>Banked · ×1</strong></p>';
  return stake ? `<p class="ride-stake is-ride" role="status"><strong>Riding · ×${stake}</strong> Get it right for ${stake === 3 ? 'triple' : 'double'} points.</p>`
    : '<p class="ride-stake is-bust" role="status"><strong>Bust · ×0</strong> The roll was 6 or under, so this one scores nothing for you.</p>';
}

/** The line above the answers while the question is live, on the TV and on each phone. */
export function twistQuestionBanner(s, { host }) {
  if (!twistLive(s) || !['question', 'reveal'].includes(s.phase)) return '';
  if (s.mode === 'dice') {
    if (host) return s.phase === 'question' ? `<p class="ride-stake is-tv" role="status">${s.motion?.ride ? `<strong>Riders ×${s.motion.ride}</strong> · bankers ×1` : '<strong>Riders bust</strong> · bankers ×1'}</p>` : '';
    return s.phase === 'question' ? rideStatus(s) : '';
  }
  return s.phase === 'question' ? twistCard(s) : '';
}

/** True while this phone may Pass: a Spin the Wheel Danger question that is still open (state.twist is the server's say). */
export const twistCanPass = s => twistLive(s) && s.mode === 'wheel' && s.twist.twist === 'danger' && s.phase === 'question' && Boolean(s.player);

/**
 * Pass on Danger: a phone's Pass button beside the answers. A pass scores nothing and loses nothing, and counts as
 * answered. Tapping an answer replaces a pass; after an answer, the same button swaps it for a pass.
 */
export function dangerPassButton(s, { locked = false, sending = false, disabled = false } = {}) {
  if (!twistCanPass(s)) return '';
  const passed = Boolean(s.twist.passed);
  // An answer locks in on the first tap, as in every quiz: once one is in, there is no switching to a pass.
  if (locked && !passed) return '';
  const label = passed ? 'Passed' : 'Pass';
  const note = passed ? 'Nothing to lose. Tap an answer to play instead.' : 'Pass scores nothing and loses nothing.';
  return `<div class="danger-pass"><button type="button" class="danger-pass-button" data-action="danger-pass" aria-pressed="${passed}" ${passed || sending || disabled ? 'disabled' : ''}>
    <b>${label}</b><small>${note}</small></button></div>`;
}

/** The TV sidebar after the reveal: what the twist did. */
export function twistHud(s) {
  if (!twistLive(s) || s.phase !== 'reveal' || !s.twist.result) return '';
  const result = s.twist.result;
  let body = '';
  if (s.mode === 'dice') {
    const rows = result.riders.map(row => `<li class="${row.won ? 'is-right' : 'is-wrong'}"><span>${safe(row.name)}</span><b>${row.won ? result.ride ? '✓ ×' + result.ride : '✓ bust' : row.answered ? '✗' : '–'}</b></li>`).join('');
    body = `<div class="eyebrow">BANK OR RIDE</div><p><strong>${plural(result.riderCount, 'rider')}</strong> · ${result.banked} banked · ${result.ride ? 'ride paid ×' + result.ride : 'the ride bust'}</p>
      ${rows ? `<ul class="ride-results">${rows}</ul>` : '<p>Nobody rode this time.</p>'}${result.riderCount > result.riders.length ? `<p class="tv-leaders-more">+${result.riderCount - result.riders.length} more riders</p>` : ''}`;
  } else if (result.twist === 'danger') {
    const passed = result.passed ? ` ${plural(result.passed, 'player')} passed.` : '';
    body = `<div class="eyebrow">${twistChip('danger')} WHEEL TWIST</div><p>${result.wrong ? `${plural(result.wrong, 'wrong answer')} lost up to ${points(result.cost)}.` : 'Nobody fell for it. No points lost.'}${passed}</p>`;
  } else if (result.twist === 'steal') {
    const thief = result.team !== undefined && s.teams?.length ? 'Team ' + safe(teamName(s, result.team)) : safe(result.thief?.name);
    const victim = result.victimTeam !== undefined ? 'Team ' + safe(teamName(s, result.victimTeam)) : result.victim ? safe(result.victim.name) : 'the leader';
    body = `<div class="eyebrow">${twistChip('steal')} WHEEL TWIST</div><p>${result.outcome === 'nobody' ? 'Nobody got it right, so nothing was stolen.'
      : result.outcome === 'empty' ? `${thief} was fastest, but there was nothing to steal yet.`
      : `<strong>${thief}</strong> stole ${points(result.amount)} from ${victim}.`}</p>`;
  }
  return body ? `<section class="game-panel twist-hud">${body}</section>` : '';
}

/** A phone's own line at the reveal: points lost, stolen or taken from it, or a bust ride. */
export function twistPhoneOutcome(s) {
  if (!twistLive(s) || s.phase !== 'reveal' || !s.player) return '';
  const twist = s.twist;
  if (s.mode === 'dice') {
    if (twist.own === 'ride' && s.answerCorrect && !twist.stake) return '<p class="twist-outcome is-bust" role="status">Right answer, but your ride bust: no points this time.</p>';
    if (twist.own === 'ride' && s.answerCorrect) return `<p class="twist-outcome is-good" role="status">Your ride paid ×${twist.stake}.</p>`;
    return '';
  }
  if (twist.stole) return `<p class="twist-outcome is-good" role="status">Fastest right answer: you stole ${points(twist.stole)}!</p>`;
  if (twist.robbed) return `<p class="twist-outcome is-bad" role="status">Steal! ${points(twist.robbed)} was taken from you.</p>`;
  if (twist.lost) return `<p class="twist-outcome is-bad" role="status">Danger: that wrong answer cost you ${points(twist.lost)}.</p>`;
  if (twist.lost === 0) return '<p class="twist-outcome" role="status">Danger: wrong, but you had no points to lose.</p>';
  return '';
}

/** The roll summary for Dice Rally's twist (game-views rollRecap). */
export const rideOutcome = motion => motion.ride ? `Riders ×${motion.ride} · bankers ×1` : 'Riders bust ×0 · bankers ×1';
