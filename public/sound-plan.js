// What every moment of every game sounds like on the TV (owner, 23 December 2026: "Big thing is sound, and sound
// effects on every game"). Data only: everyday-sounds.js works out which moment it is, app.js plays it.
// A sound is [name, volume, delay in seconds]. A plain name is a recording in public/audio/sfx; a name starting with @
// is a tune made in code in that game's own notes (game-motifs.js).
import { titleStingFor } from './game-media.js';

/** The moments, in plain words. The first list belongs to a game; the second to the pages round it. */
export const gameMoments = Object.freeze({
  picked: 'The game is picked', 'all-ready': 'Everyone is ready', start: 'The game starts',
  question: 'A question appears', 'next-round': 'The next round', 'final-round': 'The last round',
  lead: 'The question on its own', 'answers-in': 'The answers open',
  'clock-10': 'Ten seconds left', 'clock-5': 'Five seconds left',
  'lock-in': 'Somebody locks in', 'all-in': 'Everybody is in', 'time-up': 'Time runs out',
  'build-up': 'The build-up to the answer', reveal: 'The answer', right: 'Right', wrong: 'Wrong', points: 'Points go up',
  'score-break': 'The score break', out: 'Somebody is out', twist: 'A twist or a power',
  thinking: 'People are thinking', resting: 'A result stays up',
  finish: 'The final result', podium: 'A place on the podium', winner: 'The winner', award: 'An award',
});
export const pageMoments = Object.freeze({
  press: 'A button', switch: 'A switch or a choice', move: 'The remote or the carousel moves', back: 'A page closes',
  join: 'Somebody joins', leave: 'Somebody leaves', ready: 'Somebody is ready', begin: 'The party starts', lobby: 'Back to the lobby',
  'settings-open': 'A settings page opens', 'settings-close': 'A settings page closes', setting: 'A setting changes',
  pause: 'The clock is paused', resume: 'The clock runs again',
});

/** What a game plays unless it has something of its own. */
export const house = Object.freeze({
  press: [['ui-click', .5, 0]], switch: [['ui-switch', .45, 0]], move: [['ui-tap', .45, 0]], back: [['@close', .8, 0]],
  join: [['sketch-ding', .5, 0]], leave: [['@leave', 1, 0]], ready: [['lockin', .45, 0]], begin: [['whoosh', .45, 0], ['bell', .4, .2]],
  lobby: [['whoosh', .4, 0], ['@open', .9, .15]],
  'settings-open': [['@open', 1, 0]], 'settings-close': [['@close', 1, 0]], setting: [['ui-switch', .45, 0]],
  pause: [['@pause', 1, 0]], resume: [['@resume', 1, 0]],

  picked: [['ui-switch', .5, 0], ['@picked', 1, .08]],
  'all-ready': [['@allready', 1, .12]],
  start: [['@start', 1, 0]],
  question: [['whoosh', .4, 0], ['@question', 1, .14]],
  'next-round': [['whoosh', .4, 0], ['@turn', 1, .14]],
  'final-round': [['whoosh', .45, 0], ['@final', 1, .12]],
  // The question stands alone for five seconds: a soft beat each second over quieter music, then the answers land.
  lead: [['@wait', 1, 0]], 'answers-in': [['card-place-1', .7, 0], ['@answers', 1, .05]],
  'lock-in': [['lockin', .5, 0], ['@lock', .8, .04]],
  'all-in': [['@allin', 1, 0]], 'time-up': [['@timeup', 1, 0]],
  'build-up': [['drumroll', .55, 0]],
  // The short build-up, for the games that show the answer as the page turns.
  rise: [['@riser', 1, 0]],
  drop: [['whoosh', .4, 0]],
  reveal: [['reveal', .5, 0]],
  right: [['correct', .45, 0], ['@right', .8, .12]], wrong: [['wrong', .45, 0], ['@wrong', .9, .1]],
  points: [['@points', 1, 0]], loss: [['@loss', 1, 0]],
  'score-break': [['drumroll', .4, 0], ['reveal', .45, 1.1], ['@scores', 1, 1.15]],
  out: [['@out', 1, 0]],
  twist: [['@twist', 1, 0]],
  // Between the moments, so the room is never left with only the music (owner, 23 December 2026: "noises constantly,
  // but not too much"). Quiet, a few seconds apart, and only when nothing else has been heard (quietMoment).
  thinking: [['@tock', 1, 0]], watching: [['@tock', 1, 0]], resting: [['@sparkle', 1, 0]],
  finish: [['bell', .45, 0], ['@final', 1, .15], ['cheer', .3, .7]],
  podium: [['reveal', .8, 0], ['@podium', 1, .1]],
  winner: [['fanfare', .95, 0], ['cheer', .7, 0], ['@winner', .8, .15]],
  award: [['correct', .6, 0], ['cheer', .35, 0], ['@award', 1, .1]],
});

/** Each game's own. */
export const own = Object.freeze({
  classic: { right: [['correct', .5, 0], ['@right', .9, .12], ['cheer', .18, .3]] },
  wheel: { 'next-round': [['ui-tap', .6, 0], ['ui-tap', .6, .11], ['ui-tap', .6, .22], ['@turn', 1, .3]], danger: [['@danger', 1, 0]] },
  board: { 'next-round': [['card-place-2', .8, 0], ['@turn', 1, .16]], twist: [['@power', 1, 0]], points: [['card-place-1', .7, 0], ['card-place-2', .7, .18], ['@points', 1, .3]] },
  dice: { 'next-round': [['dice-throw-2', .7, 0], ['@turn', 1, .2]], twist: [['@power', 1, 0]] },
  knockout: { question: [['bell', .3, 0], ['@question', 1, .3]], 'next-round': [['bell', .3, 0], ['@question', 1, .3]], twist: [['@ladder', 1, 0]],
    // The hearts have their own 8-bit sounds (playChiptune), so these are what goes with them.
    out: [['bell', .5, .9], ['@out', .8, .1]], safe: [['correct', .4, 0], ['@right', .8, .12]] },
  potato: { thinking: [['sizzle', .16, 0]], question: [['whoosh', .4, 0], ['@question', 1, .14]], 'next-round': [['bell', .35, 0], ['@turn', 1, .3]],
    right: [['whoosh', .4, 0], ['@right', .7, .06]], wrong: [['wrong', .4, 0]],
    out: [['sizzle', .65, 0], ['wrong', .45, .5], ['@out', 1, .7]] },
  showdown: { 'next-round': [['@stomp', 1, 0], ['@turn', 1, .6]], question: [['@stomp', 1, 0], ['@question', 1, .6]], right: [['correct', .45, 0], ['cheer', .3, .1], ['@right', .8, .12]] },
  spotlight: { 'next-round': [['@spotlight', 1, 0], ['@turn', .9, .35]] },
  brain: { 'next-round': [['whoosh', .3, 0], ['@ladder', 1, .1]], hurt: [['@loss', 1, 0]], out: [['@out', 1, .25]] },
  rare: { points: [['bank-coins', .4, 0], ['@points', .9, .1]], review: [['card-slide', .9, 0], ['ui-switch', .4, .1]], 'next-round': [['card-slide', .9, 0], ['@turn', 1, .16]] },
  soclose: { 'next-round': [['whoosh', .35, 0], ['@question', 1, .14]], right: [['correct', .5, 0], ['@right', 1, .12], ['cheer', .25, .2]] },
  wayoff: { 'next-round': [['@stomp', .8, 0], ['@question', 1, .5]], out: [['@out', 1, .5]], twist: [['@allready', 1, 0]] },
  catchup: { thinking: [['@pulse', 1, 0]], 'next-round': [['@stomp', 1, 0], ['@turn', 1, .5]], question: [['bell', .4, 0], ['whoosh', .4, .1], ['@question', 1, .3]], twist: [['whoosh', .4, 0], ['@chase', 1, .1]],
    right: [['correct', .4, 0]], wrong: [['wrong', .4, 0]], out: [['@out', 1, .45]], safe: [['correct', .45, .3], ['cheer', .3, .4]] },
  moreless: { 'next-round': [['card-slide', 1, 0], ['card-place-2', .7, .2], ['@question', 1, .3]], question: [['card-slide', 1, 0], ['@question', 1, .2]] },
  gridgambit: { question: [['@question', 1, .3]], 'next-round': [['card-place-2', .8, 0], ['@turn', 1, .15]] },
  edge: { watching: [['bank-coins', .2, 0]], 'next-round': [['@buoy', 1, 0]], turn: [['card-slide', .9, 0], ['@turn', .9, .15]], place: [['card-place-1', .9, 0], ['@lock', 1, .05]],
    points: [['bank-coins', .55, 0], ['@points', .9, .15]], twist: [['@buoy', 1, 0], ['@power', 1, .5]] },
  // A race never stops for a page, so its moments are its own (race-audio.js): a soft note for each right tap, a new
  // leader, somebody on fire, the first racer home to a bell and a cheer.
  quizrace: { 'lock-in': [['@lock', .4, 0]], twist: [['whoosh', .5, 0], ['@twist', .9, .1]], safe: [['bell', .5, 0], ['cheer', .45, .1]] },
  // The balls and pins sound themselves, in time with the picture (bowling-sound.js). The game opens with a strike; for
  // each new bowler the pins are set down.
  strike: { thinking: [['bowl-pins', .12, 0]], start: [['bowl-strike', .7, 0], ['@start', 1, .8]], turn: [['bowl-pin-2', .3, 0], ['bowl-pin', .25, .13], ['@turn', .9, .3]],
    'next-round': [['bowl-pin-2', .3, 0], ['bowl-pin', .25, .13], ['@turn', 1, .3]], 'final-round': [['bowl-pins', .4, 0], ['@final', 1, .4]] },
  tracks: { 'next-round': [['@horn', 1, 0]], question: [['card-slide', 1, 0], ['@question', 1, .16]], place: [['card-place-1', 1, 0], ['@lock', 1, .05]],
    turn: [['@danger', .8, 0]], rise: [['@lever', 1, 0], ['@stomp', .8, .3], ['@horn', .8, .55]], reveal: [['reveal', .5, .45]], points: [['@points', 1, .5], ['cheer', .3, .5]] },
});

/** The games that show the answer as the page turns: their build-up is the short one. */
const answersAtOnce = new Set(['brain', 'rare', 'moreless', 'gridgambit', 'spotlight', 'edge', 'catchup', 'tracks']);
/** The games whose rounds are each one question, so the question and the next round are the same moment. */
const questionIsRound = new Set(['classic', 'knockout', 'showdown', 'soclose', 'wayoff', 'brain', 'rare', 'moreless', 'potato']);

/** What the page makes for itself as it happens, by the function that makes it (app.js and wheel-spin.js). */
const ticks = { 'clock-10': 'playTick', 'clock-5': 'playTick' };
export const elsewhere = Object.freeze({
  knockout: { points: 'playChiptune' },
  // Its end is a secret: the music speeds up over a quickening heartbeat, the same however long is left.
  potato: { 'build-up': 'playHeartbeat', 'clock-10': 'playHeartbeat', 'clock-5': 'playHeartbeat' },
  // The roll, the crash, and the room's cheer or groan (strike-view.js).
  // The engines run from the lights to the flag (race-audio.js).
  quizrace: { thinking: 'createRaceSound' },
  strike: { 'build-up': 'playBowling', reveal: 'playBowling', right: 'playBowling', wrong: 'playBowling', out: 'playBowling' },
});

const scoresEachTime = 'The scores are on every result, so there is no score break.';
const nobodyOut = 'Nobody goes out.';
const noTwist = 'It has no twists or powers.';
const noLead = { lead: 'Its questions come straight with their answers.', 'answers-in': 'Its questions come straight with their answers.' };
const noAwards = { award: 'It gives no awards.' };
const together = { ...noAwards, podium: 'Its results come up all together, with the winner.' };
/** The moments a game does not have, and why. */
export const without = Object.freeze({
  classic: { out: nobodyOut }, wheel: { out: nobodyOut }, board: { out: nobodyOut }, dice: { out: nobodyOut }, showdown: { out: nobodyOut },
  knockout: { 'score-break': 'Hearts, not scores: the hearts page follows every question.' },
  potato: { ...together, ...noLead, 'lock-in': 'Each answer is heard at once, as a pass or a slip.', reveal: 'There is no answer to show: the potato is the only secret.', points: 'It has no points.', 'score-break': 'It has no points.', twist: noTwist,
    'all-in': 'One player holds the potato.', 'time-up': 'Running out of time is being caught.' },
  spotlight: { ...noAwards, 'score-break': scoresEachTime, out: nobodyOut, twist: noTwist },
  brain: { ...noAwards, 'score-break': scoresEachTime, twist: noTwist },
  rare: { ...noAwards, 'score-break': scoresEachTime, out: nobodyOut, twist: noTwist },
  soclose: { 'score-break': scoresEachTime, out: nobodyOut, twist: noTwist, wrong: 'The closest number wins; nobody is wrong.' },
  wayoff: { 'score-break': 'It has no scores.', points: 'It has no points: the furthest guess is out.', wrong: 'The furthest number is out instead.' },
  catchup: { ...together, ...noLead, 'score-break': scoresEachTime, 'lock-in': 'Each answer is heard at once, as right or wrong.', 'all-in': 'One side answers against the clock.' },
  moreless: { ...noAwards, 'score-break': scoresEachTime },
  gridgambit: { ...noAwards, 'score-break': scoresEachTime, out: nobodyOut, twist: noTwist },
  edge: { ...noAwards, 'score-break': scoresEachTime, out: nobodyOut },
  quizrace: { ...noAwards, lead: 'Its symbols come straight with their squares.', 'answers-in': 'Its symbols come straight with their squares.', question: 'The symbols are on the phones, one after another.',
    'all-in': 'Everybody taps in their own time.', 'time-up': 'The race closes with its result.', 'build-up': 'The race is the build-up.', reveal: 'There is no answer to wait for: the cars show who was right.', 'score-break': 'The cars are the scores.', out: nobodyOut },
  strike: { ...noAwards, lead: 'It has balls to bowl, not a question to answer.', 'answers-in': 'It has balls to bowl, not a question to answer.', question: 'It has no questions.',
    'all-in': 'The balls roll at once, and are heard rolling.', 'time-up': 'Nobody is out of time: the balls that are in roll.', points: 'The pins are the points, and are heard falling.', 'score-break': 'The scores are always on show.', twist: noTwist,
    'clock-10': 'Most throws have no clock.', 'clock-5': 'Most throws have no clock.' },
  tracks: { ...together, lead: 'It has cards to play, not a question to answer.', 'answers-in': 'It has cards to play, not a question to answer.', 'score-break': scoresEachTime, out: 'The trolley hits cards, not players.', right: 'The driver picks a track; there is no right answer.', wrong: 'The driver picks a track; there is no wrong answer.', twist: noTwist },
});

/** What a moment sounds like in a game: a list of [name, volume, delay]. */
export function soundsFor(mode, moment) {
  if (moment === 'start') { const sting = titleStingFor(mode); return sting ? [[sting, .55, 0]] : own[mode]?.start ?? house.start; }
  if (moment === 'turn' && !own[mode]?.turn) return soundsFor(mode, 'next-round');
  if (moment === 'build-up' && answersAtOnce.has(mode)) return soundsFor(mode, 'rise');
  return own[mode]?.[moment] ?? house[moment] ?? [];
}

/** How long the music steps back for a moment, in seconds. */
const dips = { lead: 1.3, 'answers-in': .4, start: 3, 'build-up': 2.8, rise: .8, reveal: 1.8, right: 1.2, wrong: 1.2, out: 1.8, 'final-round': 1.4, 'score-break': 2.6, twist: .9, danger: 1.2, finish: 2, podium: 2, winner: 3.2, award: 1.8 };
export const dipFor = moment => dips[moment] ?? 0;

/** Every recording a game can call for, so the TV can have them ready. */
export const recordingsFor = mode => [...new Set([...Object.keys(house), ...Object.keys(own[mode] ?? {})]
  .flatMap(moment => soundsFor(mode, moment)).map(([name]) => name).filter(name => name[0] !== '@'))];

/** One line of the sound table: what a moment plays, what makes it, or why the game has none. */
export function tableEntry(mode, moment) {
  if (without[mode]?.[moment]) return { none: without[mode][moment] };
  if (moment === 'question' && questionIsRound.has(mode)) return { sounds: soundsFor(mode, 'next-round') };
  const by = elsewhere[mode]?.[moment] ?? ticks[moment];
  return by ? { by, sounds: soundsFor(mode, moment) } : { sounds: soundsFor(mode, moment) };
}
