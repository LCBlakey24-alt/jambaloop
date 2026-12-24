// The everyday sounds (owner, 22 and 23 December 2026: "sounds on all pages", "sound effects on every game"). Works out
// which moment the TV has just reached: a press, somebody joining, an answer going in, a result, somebody out. Pure
// functions that read only what the TV already shows. What each moment sounds like is in sound-plan.js. Phones stay silent.
import { isEstimateShow } from './game-config.js';
import { soundsFor } from './sound-plan.js';

export { dipFor, recordingsFor, soundsFor } from './sound-plan.js';
export { playMotif } from './game-motifs.js';
export { sinceSound } from './sound-out.js';

const switches = 'select, summary, input[type="checkbox"], input[type="radio"], [role="switch"], [aria-pressed]';
const presses = 'button, a[href], label, [role="button"], [data-action]';

/** The moment a press on `target` is, or undefined for the page itself and for Sound's own button. */
export function pressMoment(target) {
  if (!target?.closest || target.closest('[data-action="sound"], [data-action="home-sound"], :disabled')) return undefined;
  if (target.closest(switches)) return 'switch';
  return target.closest(presses) ? 'press' : undefined;
}

/** How many answers the TV says are in, for the party games. The quizzes stamp each face instead (show-moments.js). */
export function answersIn(s) {
  const party = s?.party;
  if (!party) return s?.phase === 'ready' ? s.twist?.chosen ?? 0 : 0;
  const count = party.submissions ?? (party.type === 'moreless' ? party.count : undefined) ?? party.answered ?? party.playingAlong;
  return typeof count === 'number' ? count : 0;
}

/** Whether the room did well on this result, where the TV shows it: true, false, or undefined when it isn't that sort of result. */
export function resultWent(s) {
  const party = s?.party ?? {};
  switch (s?.phase) {
    case 'reveal': {
      const answered = s.lockCount ?? s.lockIns?.length ?? 0;
      return answered ? (s.lockRight ?? s.lockIns.filter(entry => entry.won).length) > 0 : undefined;
    }
    case 'brain-reveal': return party.outcomes?.length ? party.outcomes.some(row => row.correct ?? row.gained > 0) : undefined;
    case 'moreless-reveal': return party.counts?.length && party.counts[0] + party.counts[1] ? party.counts[party.correct] > 0 : undefined;
    case 'rare-reveal': return party.results?.responded ? party.results.valid > 0 : undefined;
    case 'edge-reveal': return party.results?.length ? party.results.some(row => row.right) : undefined;
    case 'edge-verdict': return party.verdict && !party.verdict.empty && !party.verdict.noQuestion ? Boolean(party.verdict.right) : undefined;
    case 'grid-reveal': return party.result ? party.result.points > 0 : undefined;
    case 'spotlight-reveal': return party.points === undefined ? undefined : party.points > 0;
    default: return undefined;
  }
}

/** What follows the answer in a quiz: right or wrong, points up or down, a twist. Asked as the answer appears. */
export function verdictMoments(s) {
  const went = resultWent(s), result = s?.twist?.result ?? {};
  const owed = [['reveal', 0]];
  if (went !== undefined) owed.push([went ? 'right' : 'wrong', .2]);
  if (result.twist === 'steal' && result.outcome === 'stolen') owed.push(['twist', 1]);
  else if (result.wrong > 0 || result.riderCount > 0 && result.ride === 0) owed.push(['loss', 1]);
  else if (went && s.mode !== 'knockout') owed.push(['points', 1]);
  return owed;
}

// The stages in which people answer, and those in which only one of them does.
const answering = /^(question|moreless-vote|brain-question|rare-write|grid-question|spotlight-expert|spotlight-answer|edge-question|edge-pot|party-build|catch-leg)$/;
const alone = /^(grid-question|spotlight-expert|spotlight-answer|edge-pot)$/;
// The stages in which a party game shows its answer, and those where a fresh question or turn begins.
const results = new Set(['moreless-reveal', 'brain-reveal', 'rare-reveal', 'grid-reveal', 'spotlight-reveal', 'edge-reveal', 'edge-verdict', 'party-reveal']);
const questions = /^(question|brain-question|moreless-vote|rare-write|grid-question|spotlight-expert|catch-leg|edge-question|edge-pot|party-build|party-potato)$/;
const rounds = /^(ready|spotlight-ready|grid-pick|catch-ready|party-teams)$/;
const turns = /^(spotlight-answer|party-judge|rare-review|edge-drop)$/;

/** Which round this is, and how many there are, whatever the game calls them. */
function roundOf(s) {
  const party = s.party ?? {};
  if (party.rounds) return [party.round, party.rounds];
  if (party.type === 'gridgambit') return [s.index, s.total];
  return [s.index, s.total];
}
function lastRound(s) {
  if (s.mode === 'knockout') return Boolean(s.decider);
  const [round, all] = roundOf(s);
  return all > 1 && round === all - 1;
}

/** How a stage people were answering in came to an end: time, or everybody in. Undefined when the host moved it on. */
function closed(before, next) {
  if (!answering.test(before.phase)) return undefined;
  if (before.ends && !before.pausedAt && (next.now ?? 0) >= before.ends - 250) return 'time-up';
  if (alone.test(before.phase)) return 'all-in';
  const count = s => s.party ? s.party.submissions ?? s.party.count ?? s.party.answered : s.answered;
  const target = before.party ? before.party.responseTarget ?? before.party.target : before.responseTarget;
  const was = count(before) ?? 0, is = count(next);
  return target > 0 && (is >= was ? is : was + 1) >= target ? 'all-in' : undefined;
}

const newlyReady = (before, next) => {
  if (!next.players?.length) return (next.readyCount ?? 0) > (before.readyCount ?? 0);
  const was = new Map((before.players ?? []).map(player => [player.id, player.ready]));
  return next.players.some(player => player.ready && was.get(player.id) === false);
};

function lobbyMoments(before, next) {
  if (before.gathering && !next.gathering) return [['begin', 0]];
  // Every choice of game or setting starts the lobby's game afresh.
  if (before.game !== next.game) return [[before.picker && !next.picker || before.mode !== next.mode ? 'picked' : 'setting', 0]];
  if ((next.playerCount ?? 0) > (before.playerCount ?? 0)) return [['join', 0]];
  if ((next.playerCount ?? 0) < (before.playerCount ?? 0)) return [['leave', 0]];
  // Somebody's own press, never a phone that dropped out and came back.
  if (newlyReady(before, next)) return next.notReadyCount === 0 ? [['ready', 0], ['all-ready', 0]] : [['ready', 0]];
  if (before.picker && !next.picker || before.mode !== next.mode) return [['picked', 0]];
  if (Boolean(before.settingUp) !== Boolean(next.settingUp)) return [[next.settingUp ? 'settings-open' : 'settings-close', 0]];
  if (before.lobbyVersion !== undefined && before.lobbyVersion !== next.lobbyVersion || Boolean(before.afterHoursNight) !== Boolean(next.afterHoursNight)) return [['setting', 0]];
  return [];
}

/** What happened within one stage: an answer in, the potato passed, a card down. */
function stepMoments(before, next) {
  const was = before.party, party = next.party;
  if (next.mode === 'potato' && next.phase === 'party-potato') return party?.passes > was?.passes ? [['right', 0]] : party?.step > was?.step ? [['wrong', 0]] : [];
  if (next.mode === 'catchup' && next.phase === 'catch-leg') return party?.step > was?.step && party.last ? party.last.correct ? [['right', 0], ['points', .15]] : [['wrong', 0]] : [];
  if (next.phase === 'party-placed') return party?.showing !== was?.showing ? [['place', 0]] : [];
  if (next.phase === 'party-build' && party?.step !== was?.step) return [['question', 0]];
  // Rare Find: a tap for each answer as it comes up, and the verdict with the last of them, the rarest.
  if (next.phase === 'rare-reveal') {
    const up = s => (s.party?.results?.groups ?? []).length;
    if (party?.showing === 'some') return up(next) > up(before) ? [[party.results.sealed ? 'place' : 'reveal', 0]] : [];
    return was?.showing === 'some' ? [[party.results?.valid ? 'right' : 'wrong', 0], ...(party.results?.valid ? [['points', .3]] : [])] : [];
  }
  if (next.phase === 'rare-review') return party?.remaining < was?.remaining ? [['review', 0]] : [];
  if (next.phase === 'edge-drop' && party?.dropper?.id !== was?.dropper?.id) return [['turn', 0]];
  // So Close and Way Off: the results follow the answer within the same stage; who is out drops in after the winner.
  if (next.wayOut?.length && !before.wayOut) return [['out', .9]];
  if (next.wayLevel && !before.wayLevel) return [['twist', 0]];
  if (answersIn(next) > answersIn(before)) return [['lock-in', 0]];
  // Somebody new is waiting for the next game.
  return (next.waitingCount ?? 0) > (before.waitingCount ?? 0) ? [['join', 0]] : [];
}

/** The answer in a party game: it is up as the page turns, so the build-up is short and the rest follows it. */
function resultMoments(before, next) {
  // Rare Find's answers come up one by one: here only the build-up (stepMoments has the rest).
  if (next.phase === 'rare-reveal' && next.party?.showing === 'some') return [['rise', 0]];
  const party = next.party ?? {}, went = resultWent(next), owed = [['rise', 0], ['reveal', .4]];
  if (went !== undefined) owed.push([went ? 'right' : 'wrong', .6]);
  const scored = next.phase === 'party-reveal' ? next.mode === 'tracks' : went;
  if (scored) owed.push(['points', 1.4]);
  const lost = (party.outcomes ?? []).filter(row => row.correct === false && !row.freeMiss);
  const out = party.outcomes?.some(row => row.eliminated) || next.phase === 'moreless-reveal' && party.style === 'elimination' && !party.reprieve && party.counts?.[1 - party.correct] > 0;
  if (out) owed.push(['out', 2]);
  else if (lost.length) owed.push(['hurt', 2]);
  if (party.reprieve) owed.push(['twist', 1.6]);
  return owed;
}

/**
 * The moments owed for the move from one TV state to the next, as [moment, delay in seconds].
 * `staged`: the page plays the answer out itself and will ask for each beat (show-moments.js).
 * `ceremony`: the results are read out one at a time, so the winner's fanfare waits for the winner.
 * `still`: less motion was asked for, so nothing is played out and each result is heard at once.
 */
export function momentsOf(before, next, { staged = false, ceremony = false, still = false } = {}) {
  if (!before || !next || before.code !== next.code) return [];
  if (next.phase === 'lobby') return before.phase === 'lobby' ? lobbyMoments(before, next) : [['lobby', 0]];
  if (before.phase === 'lobby') return []; // the title sting has the start of the game to itself
  if (before.game !== next.game || before.mode !== next.mode) return [];
  if (Boolean(before.pausedAt) !== Boolean(next.pausedAt)) return [[next.pausedAt ? 'pause' : 'resume', 0]];
  if (next.mode === 'strike' && next.phase !== 'finished') return bowlingMoments(before.strike, next.strike);
  const [round] = roundOf(next), [oldRound] = roundOf(before);
  if (before.phase === next.phase && before.index === next.index && round === oldRound) return stepMoments(before, next);
  const caught = before.phase === 'party-potato' && next.phase !== 'party-potato' && !next.party?.practice;
  if (next.phase === 'finished') {
    const at = caught ? 1.6 : 0;
    // Without a countdown the results come up all together, so the winner follows straight on.
    return [...(caught ? [['out', 0]] : []), ['finish', at], ...(ceremony ? [] : [['winner', at + 1.1]])];
  }
  if (caught) return [['out', 0]];

  const ended = closed(before, next);
  const owed = ended ? [[ended, 0]] : [];
  if (next.phase === 'score-break') return [['score-break', 0]];
  if (next.phase === 'hearts') return still ? [...owed, [next.hearts?.outNowCount ? 'out' : 'reveal', .4]] : owed;
  if (next.phase === 'reveal') {
    if (staged || isEstimateShow(next.mode)) return owed;
    return [...owed, ['rise', 0], ...verdictMoments(next).map(([moment, at]) => [moment, at + .4])];
  }
  if (next.phase === 'catch-result') return [...owed, ['rise', 0], ['reveal', .4], [next.party?.result?.caught ? 'out' : 'safe', .6], ['points', 1.8]];
  if (results.has(next.phase)) return [...owed, ...resultMoments(before, next)];
  if (next.phase === 'edge-watch') return [['place', 0], ...watchMoments(next.party?.replay)];
  if (next.phase === 'party-placed') return [...owed, ['place', .15]];
  // Dice Rally: once the dice have landed, what they pay the riders.
  if (next.phase === 'rolling') return next.motion?.ride === undefined ? [] : [[next.motion.ride ? 'twist' : 'out', 1.9]];
  // Symbol Dash: the lights go out. The race calls its own moments after that (race-audio.js).
  if (before.phase === 'race-countdown' && next.phase === 'race') return [['next-round', 0]];
  const final = lastRound(next) && !lastRound(before);
  const newRound = round !== oldRound || before.index !== next.index;
  if (rounds.test(next.phase)) {
    if (next.mode === 'catchup' && next.party?.chasing) return [...owed, ['twist', .6]];
    return [[final ? 'final-round' : 'next-round', 0]];
  }
  if (questions.test(next.phase)) return [[final ? 'final-round' : newRound ? 'next-round' : 'question', 0], ...(special(next) ? [[special(next), .55]] : [])];
  if (turns.test(next.phase)) return next.mode === 'edge' && round !== oldRound ? [[final ? 'final-round' : 'next-round', 0], ['turn', .9]] : [...owed, ['turn', .3]];
  return owed;
}

/** What makes this question different: doubled points, a lane, a ride or a twist from the wheel. */
function special(s) {
  if (s.phase !== 'question') return undefined;
  if (s.twist?.twist === 'danger') return 'danger';
  if (s.motion?.twist && s.motion.twist !== 'straight' || s.motion?.ride > 1 || s.motion?.multiplier > 1 || s.motion?.reward || s.boost > 1 || s.levelUp) return 'twist';
  return undefined;
}

/** Tumble Tray: the counter has dropped, and what it knocked down lands a moment later. */
function watchMoments(replay) {
  if (!replay) return [];
  const lands = Math.max(1.2, ((replay.lead ?? 0) + (replay.run ?? 1800)) / 1000);
  if (replay.lighthouse) return [['points', lands], ['twist', lands + .3]];
  return replay.points > 0 ? [['points', lands]] : replay.gutters > 0 ? [['loss', lands]] : [];
}

/** Pinfall Party: the next bowler or volley, and each ball locked in for a volley. The roll sounds itself (strike-view.js). */
function bowlingMoments(was, now) {
  if (!was || !now || now.phase !== 'aim') return [];
  const { active, volley, last } = now;
  if (volley) {
    const locked = rows => (rows ?? []).filter(row => row.locked).length;
    if (was.phase === 'aim') return locked(volley.bowlers) > locked(was.volley?.bowlers) ? [['lock-in', 0]] : [];
    return [[now.mode === 'storm' && volley.throwNo === now.target ? 'final-round' : 'next-round', 0]];
  }
  if (!active || was.phase === 'aim' && was.active?.id === active.id) return [];
  if (now.frames > 1 && active.frame === now.frames && (last?.frame ?? 0) < now.frames) return [['final-round', 0]];
  // A second ball at the pins left standing is the same turn.
  return last?.id === active.id && last.frame === active.frame && was.phase !== 'aim' && active.ball > 1 ? [] : [['turn', 0]];
}

/** Every sound owed for the move from one TV state to the next, as [name, volume, delay in seconds]. */
export const everydaySounds = (before, next, options) => momentsOf(before, next, options)
  .flatMap(([moment, at]) => soundsFor(next.mode, moment).map(([name, volume, wait]) => [name, volume, at + wait]));

/**
 * What to play when nothing else has been heard for a while: a soft clock while people think, a sparkle over a result.
 * As [moment, how many seconds of only music may go by first], or nothing where the game should be left to itself.
 */
export function quietMoment(s, now = 0) {
  if (!s || s.pausedAt || s.phase === 'lobby') return undefined;
  if (s.mode === 'strike' && s.phase !== 'finished') return s.strike?.phase === 'aim' ? ['thinking', 6] : undefined;
  if (s.phase === 'edge-watch') return ['watching', 1.6];
  if (s.phase === 'catch-leg') return ['thinking', 2.4];
  // The clock is heard more often in its last twenty seconds, until it ticks for itself.
  if (answering.test(s.phase) || turns.test(s.phase) || s.phase === 'party-potato') return ['thinking', s.ends && s.ends - now < 20000 ? 1.9 : 3.9];
  if (s.phase === 'finished' || /^(reveal|hearts|score-break|catch-result|party-placed)$/.test(s.phase) || results.has(s.phase) || rounds.test(s.phase)) return ['resting', 4.4];
  return undefined;
}

/** Which second of the question on its own has just begun, 4 down to 1, from the milliseconds left before its answers. */
export const leadBeat = left => left > 0 && left <= 4000 ? Math.ceil(left / 1000) : undefined;

/** The seconds that tick aloud: the last ten of any clock on the TV, the last five sharper. Untimed play never ticks. */
export function clockTick(s, remainingMs) {
  if (!s?.ends || s.pausedAt || !(remainingMs > 0) || remainingMs > 10000 || s.phase === 'party-potato' || s.phase === 'lobby') return undefined;
  if ((s.opened ?? 0) && s.ends - s.opened < 12000) return remainingMs < 5000 ? 'urgent' : undefined;
  return remainingMs < 5000 ? 'urgent' : 'soft';
}
