import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quietMoment, answersIn, clockTick, everydaySounds, leadBeat, momentsOf, pressMoment, resultWent, verdictMoments } from '../public/everyday-sounds.js';

const names = owed => owed.map(([name]) => name);
const moments = (before, next, options) => names(momentsOf(before, next, options));
/** Just enough of an element for closest(): the selectors it, or something around it, matches. */
const press = (...matches) => ({ closest: list => list.split(',').map(part => part.trim()).some(part => matches.includes(part)) || null });

test('buttons click, switches switch, and Sound\'s own buttons and blank space stay out of it', () => {
  assert.equal(pressMoment(press('button')), 'press');
  assert.equal(pressMoment(press('a[href]')), 'press');
  assert.equal(pressMoment(press('select')), 'switch');
  assert.equal(pressMoment(press('button', '[aria-pressed]')), 'switch');
  assert.equal(pressMoment(press('button', '[data-action="sound"]')), undefined);
  assert.equal(pressMoment(press('button', '[data-action="home-sound"]')), undefined);
  assert.equal(pressMoment(press('button', ':disabled')), undefined);
  assert.equal(pressMoment(press()), undefined);
  assert.equal(pressMoment(undefined), undefined);
});

const seat = (id, ready = false, more = {}) => ({ id, ready, ...more });
const lobby = { code: '1', game: 1, mode: 'classic', phase: 'lobby', playerCount: 2, readyCount: 1, notReadyCount: 1, lobbyVersion: 4, players: [seat('a', true), seat('b')] };

test('the lobby is heard: joining, leaving, getting ready, everybody ready, a game or a setting chosen', () => {
  assert.deepEqual(moments(lobby, { ...lobby, playerCount: 3 }), ['join']);
  assert.deepEqual(moments(lobby, { ...lobby, playerCount: 1 }), ['leave']);
  assert.deepEqual(moments({ ...lobby, notReadyCount: 2 }, { ...lobby, players: [seat('a', true), seat('b', true)], readyCount: 2 }), ['ready']);
  assert.deepEqual(moments(lobby, { ...lobby, players: [seat('a', true), seat('b', true)], readyCount: 2, notReadyCount: 0 }), ['ready', 'all-ready']);
  assert.deepEqual(moments(lobby, { ...lobby, mode: 'wheel' }), ['picked']);
  assert.deepEqual(moments({ ...lobby, picker: { mode: 'classic' } }, { ...lobby, game: 2 }), ['picked'], 'the same game as before is still a choice');
  assert.deepEqual(moments(lobby, { ...lobby, game: 2 }), ['setting']);
  assert.deepEqual(moments({ ...lobby, gathering: true }, lobby), ['begin']);
  assert.deepEqual(moments(lobby, { ...lobby, settingUp: { by: 'captain', mode: 'classic' } }), ['settings-open']);
  assert.deepEqual(moments({ ...lobby, settingUp: { by: 'tv', mode: 'classic' } }, lobby), ['settings-close']);
  assert.deepEqual(moments({ ...lobby, phase: 'finished' }, { ...lobby, game: 2 }), ['lobby']);
});

test('nothing is heard for a repeat, a refreshed page, another room or somebody\'s connection', () => {
  assert.deepEqual(momentsOf(lobby, { ...lobby }), []);
  assert.deepEqual(momentsOf(undefined, lobby), []);
  assert.deepEqual(momentsOf(lobby, { ...lobby, code: '2', playerCount: 9 }), []);
  // A ready phone drops out and comes back: the counts move, and nobody pressed anything.
  const gone = { ...lobby, players: [seat('a', true, { connected: false }), seat('b')], readyCount: 0, connected: 1 };
  assert.deepEqual(momentsOf(lobby, gone), []);
  assert.deepEqual(momentsOf(gone, lobby), []);
  // In play, a phone coming or going changes the target and no more.
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, connected: 3, party: { submissions: 1, responseTarget: 3 } };
  assert.deepEqual(momentsOf(asking, { ...asking, connected: 2, party: { submissions: 1, responseTarget: 2 } }), []);
  const quiz = { code: '1', game: 1, mode: 'classic', phase: 'question', index: 2, answered: 1, responseTarget: 3, connected: 3 };
  assert.deepEqual(momentsOf(quiz, { ...quiz, responseTarget: 2, connected: 2 }), []);
});

test('an answer going in is heard once in a party game, and says nothing about the answer', () => {
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, party: { submissions: 1 } };
  assert.equal(answersIn(asking), 1);
  assert.deepEqual(moments(asking, { ...asking, party: { submissions: 2 } }), ['lock-in']);
  assert.deepEqual(everydaySounds(asking, { ...asking, party: { submissions: 2, ownAnswer: 1 } }), everydaySounds(asking, { ...asking, party: { submissions: 2, ownAnswer: 3 } }));
  assert.equal(answersIn({ party: { type: 'moreless', count: 3 } }), 3);
  assert.equal(answersIn({ party: { type: 'other', count: 3 } }), 0);
  assert.equal(answersIn({ phase: 'ready', twist: { chosen: 2 } }), 2, 'Dice Rally\'s bank or ride');
  assert.equal(resultWent(asking), undefined, 'never while the question is open');
});

test('how a question ended is heard: everybody in, or out of time', () => {
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, ends: 50000, party: { submissions: 2, responseTarget: 3 } };
  const shown = { ...asking, phase: 'brain-reveal', ends: 0, now: 30000, party: { submissions: 3, responseTarget: 3, outcomes: [] } };
  assert.equal(moments(asking, shown)[0], 'all-in');
  assert.equal(moments(asking, { ...shown, now: 50010, party: { ...shown.party, submissions: 2 } })[0], 'time-up');
  assert.ok(!moments(asking, { ...shown, party: { ...shown.party, submissions: 2 } }).includes('time-up'), 'the host moved it on');
  const quiz = { code: '1', game: 1, mode: 'classic', phase: 'question', index: 2, answered: 2, responseTarget: 3, ends: 50000 };
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'reveal', answered: 3, now: 20000 }, { staged: true }), ['all-in'], 'the page plays the answer out itself');
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'reveal', now: 50000 }, { staged: true }), ['time-up']);
});

test('a result sounds right or wrong only once the TV shows it', () => {
  const asking = { code: '1', game: 1, mode: 'brain', phase: 'brain-question', index: 0, party: {} };
  const shown = outcomes => ({ ...asking, phase: 'brain-reveal', party: { outcomes } });
  assert.deepEqual(moments(asking, shown([{ correct: false }, { correct: true }])), ['rise', 'reveal', 'right', 'points', 'hurt']);
  assert.deepEqual(moments(asking, shown([{ correct: false, eliminated: true }])), ['rise', 'reveal', 'wrong', 'out']);
  assert.deepEqual(moments(asking, shown([])), ['rise', 'reveal'], 'nobody answered: no verdict');
  const rare = { code: '1', game: 1, mode: 'rare', phase: 'rare-write', index: 0, party: {} };
  assert.deepEqual(moments(rare, { ...rare, phase: 'rare-reveal', party: { results: { responded: 2, valid: 1 } } }), ['rise', 'reveal', 'right', 'points']);
  assert.deepEqual(moments(rare, { ...rare, phase: 'rare-reveal', party: { results: { responded: 2, valid: 0 } } }), ['rise', 'reveal', 'wrong']);
  const vote = { code: '1', game: 1, mode: 'moreless', phase: 'moreless-vote', index: 0, party: {} };
  const result = party => ({ ...vote, phase: 'moreless-reveal', party: { type: 'moreless', style: 'elimination', correct: 0, ...party } });
  assert.deepEqual(moments(vote, result({ counts: [2, 1] })), ['rise', 'reveal', 'right', 'points', 'out']);
  assert.deepEqual(moments(vote, result({ counts: [0, 3], reprieve: true })), ['rise', 'reveal', 'wrong', 'twist'], 'everybody missed, so nobody goes');
});

test('a quiz answer is right or wrong for the room, and never says who', () => {
  const shown = { code: '1', game: 1, mode: 'classic', phase: 'reveal', index: 1, lockCount: 3, lockIns: [] };
  assert.deepEqual(names(verdictMoments({ ...shown, lockRight: 1 })), ['reveal', 'right', 'points']);
  assert.deepEqual(names(verdictMoments({ ...shown, lockRight: 0 })), ['reveal', 'wrong']);
  assert.deepEqual(names(verdictMoments({ ...shown, lockCount: 0, lockRight: 0 })), ['reveal']);
  assert.deepEqual(names(verdictMoments({ ...shown, mode: 'knockout', lockRight: 2 })), ['reveal', 'right'], 'Knockout has no points');
  assert.deepEqual(names(verdictMoments({ ...shown, mode: 'wheel', lockRight: 2, twist: { result: { twist: 'steal', outcome: 'stolen' } } })), ['reveal', 'right', 'twist']);
  assert.deepEqual(names(verdictMoments({ ...shown, mode: 'wheel', lockRight: 2, twist: { result: { twist: 'danger', wrong: 1 } } })), ['reveal', 'right', 'loss']);
});

test('scores, drops, passes and new turns each have a sound of their own', () => {
  const quiz = { code: '1', game: 1, mode: 'classic', phase: 'reveal', index: 2, total: 5 };
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'score-break' }), ['score-break']);
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'question', index: 3 }), ['next-round']);
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'question', index: 4 }), ['final-round']);
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'question', index: 3, boost: 2 }), ['next-round', 'twist']);
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'finished' }), ['finish', 'winner'], 'no countdown: the winner follows straight on');
  assert.deepEqual(moments(quiz, { ...quiz, phase: 'finished' }, { ceremony: true }), ['finish'], 'the fanfare waits for the winner');
  assert.deepEqual(moments(quiz, { ...quiz, pausedAt: 7 }), ['pause']);
  assert.deepEqual(moments({ ...quiz, pausedAt: 7 }, quiz), ['resume']);
  const tray = { code: '1', game: 1, mode: 'edge', phase: 'edge-drop', index: 0, party: {} };
  assert.deepEqual(moments(tray, { ...tray, phase: 'edge-watch', party: { replay: { points: 0 } } }), ['place']);
  assert.deepEqual(moments(tray, { ...tray, phase: 'edge-watch', party: { replay: { points: 4 } } }), ['place', 'points']);
  const potato = { code: '1', game: 1, mode: 'potato', phase: 'party-potato', index: 0, total: 2, party: { step: 3, passes: 1 } };
  assert.deepEqual(moments(potato, { ...potato, party: { step: 4, passes: 2 } }), ['right']);
  assert.deepEqual(moments(potato, { ...potato, party: { step: 4, passes: 1 } }), ['wrong']);
  assert.deepEqual(moments(potato, { ...potato, phase: 'potato-break' }), ['out']);
  assert.deepEqual(moments(potato, { ...potato, phase: 'finished' }, { ceremony: true }), ['out', 'finish']);
  const chase = { code: '1', game: 1, mode: 'catchup', phase: 'catch-leg', index: 0, party: { step: 1, count: 0 } };
  assert.deepEqual(moments(chase, { ...chase, party: { step: 2, count: 1, last: { correct: true } } }), ['right', 'points']);
  assert.deepEqual(moments(chase, { ...chase, party: { step: 2, count: 0, last: { correct: false } } }), ['wrong']);
});

test('Fork in the Tracks: a stage, a card and a prompt at a time', () => {
  const fork = { code: '1', game: 1, mode: 'tracks', phase: 'party-reveal', index: 0, total: 3, party: { type: 'fork', step: 0 } };
  assert.deepEqual(moments(fork, { ...fork, phase: 'party-teams', index: 1 }), ['next-round']);
  assert.deepEqual(moments({ ...fork, phase: 'party-teams' }, { ...fork, phase: 'party-build' }), ['question']);
  const placed = { ...fork, phase: 'party-placed', party: { ...fork.party, showing: 0 } };
  assert.deepEqual(moments({ ...fork, phase: 'party-build', party: { ...fork.party, submissions: 3, responseTarget: 4 } }, placed), ['all-in', 'place']);
  assert.deepEqual(moments(placed, { ...placed, party: { ...placed.party, showing: 1 } }), ['place']);
  assert.deepEqual(moments(placed, { ...fork, phase: 'party-judge' }), ['turn']);
  assert.deepEqual(moments({ ...fork, phase: 'party-judge' }, fork), ['rise', 'reveal', 'points']);
});

test('the last ten seconds tick on every clock, and an untimed or paused one never does', () => {
  const clock = { phase: 'question', opened: 1000, ends: 31000 };
  assert.equal(clockTick(clock, 12000), undefined);
  assert.equal(clockTick(clock, 9000), 'soft');
  assert.equal(clockTick(clock, 4000), 'urgent');
  assert.equal(clockTick(clock, 0), undefined);
  assert.equal(clockTick({ ...clock, ends: undefined }, 4000), undefined, 'untimed');
  assert.equal(clockTick({ ...clock, pausedAt: 5 }, 4000), undefined, 'paused');
  assert.equal(clockTick({ ...clock, phase: 'party-potato' }, 4000), undefined, 'Hot Potato never gives its end away');
  assert.equal(clockTick({ phase: 'catch-leg', opened: 1000, ends: 11000 }, 9000), undefined, 'a short clock only ticks at the end');
});

test('sound is on for the TV unless it was turned off, and a phone never makes any', async () => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  try {
    const { rememberSound, soundWanted } = await import('../public/device.js');
    assert.equal(soundWanted(), true, 'a first visit');
    rememberSound(false);
    assert.equal(soundWanted(), false, 'turned off lasts');
    rememberSound(true);
    assert.equal(soundWanted(), true);
  } finally { delete globalThis.sessionStorage; }
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /const soundScreen = \(\) => session \? Boolean\(session\.host\) : !smallScreen\(\);/);
  assert.match(app, /if \(current\.host\) restoreSound\(\); else quietController\(\);/);
  assert.match(app, /const plan = soundEnabled && everyday\(\);\n  if \(!plan\) return;/, 'a muted TV plays nothing');
});

test('the question on its own has four soft beats, then the answers; the clock is silent until they open', () => {
  assert.deepEqual([5000, 4001, 4000, 3001, 3000, 2000, 1, 0].map(leadBeat), [undefined, undefined, 4, 4, 3, 2, 1, undefined]);
  const app = readFileSync('public/app.js', 'utf8');
  assert.match(app, /if \(opened\) return playMoment\(state\.mode, 'answers-in'\);/);
  assert.match(app, /const tick = [^\n]*!leadLeft\(state, Date\.now\(\) \+ offset\) \? everyday\(\)\?\.clockTick/);
});

test('the room is never left with only the music for long, and never spoken over', () => {
  const at = (mode, phase, more = {}) => quietMoment({ mode, phase, ...more }, 0);
  // Nobody answering: a soft clock, closer together as the time runs down, and still there with no clock at all.
  assert.deepEqual(at('classic', 'question', { ends: 30000 }), ['thinking', 3.9]);
  assert.deepEqual(at('classic', 'question', { ends: 15000 }), ['thinking', 1.9]);
  assert.deepEqual(at('classic', 'question'), ['thinking', 3.9]);
  assert.deepEqual(at('catchup', 'catch-leg', { ends: 40000 }), ['thinking', 2.4]);
  assert.deepEqual(at('edge', 'edge-watch'), ['watching', 1.6]);
  for (const [mode, phase] of [['classic', 'reveal'], ['knockout', 'hearts'], ['wheel', 'score-break'], ['rare', 'rare-reveal'], ['brain', 'finished']])
    assert.equal(at(mode, phase)[0], 'resting', mode + ' ' + phase);
  // The lobby has its own music, a pause is quiet, and a wheel, dice, a race and a rolling ball make their own noise.
  assert.equal(at('classic', 'question', { pausedAt: 5 }), undefined);
  for (const [mode, phase] of [['classic', 'lobby'], ['dice', 'rolling'], ['quizrace', 'race'], ['quizrace', 'race-countdown']]) assert.equal(at(mode, phase), undefined, phase);
  assert.equal(at('strike', 'strike-play', { strike: { phase: 'roll' } }), undefined);
  assert.equal(at('strike', 'strike-play', { strike: { phase: 'aim' } })[0], 'thinking');
  assert.equal(quietMoment(undefined), undefined);
});
