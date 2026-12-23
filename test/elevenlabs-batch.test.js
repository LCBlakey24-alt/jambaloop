import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { bloodmoonCalls, boardCalls, catchupCalls, closeCalls, hosts, knockoutReactions, momentCalls, presenters, raceCalls, reactionTakes, reactions, skipQuips, spoken, wayoffCalls } from '../public/duo-scripts.js';
import { duoRecordings, duoTake } from '../public/duo-recordings.js';
import { finaleModes, gameSfx, gameSfxFor, momentFor } from '../public/moment-calls.js';
import { modes } from '../public/game-config.js';
import { awaitingRecording, musicFor, themedShowIds, houseLoopIds, titleStingFor } from '../public/game-media.js';

const ledger = JSON.parse(readFileSync(new URL('../public/audio/mastered.json', import.meta.url)));
const source = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const state = (mode, phase, extra = {}) => ({ game: 1, mode, phase, index: 0, total: 5, party: {}, ...extra });
const call = (before, next) => momentFor(before, next)?.slice(0, 2).join('/');

test('every reaction take is recorded, mastered and captioned line for line', () => {
  const keys = Object.keys(reactionTakes);
  assert.ok(keys.length >= 700, 'the 1 December batch roughly doubled the reaction library');
  for (const [key, lines] of Object.entries(reactionTakes)) {
    const timings = duoRecordings[key];
    assert.ok(timings, `${key} has caption timings`);
    assert.equal(timings.length, lines.length, `${key}: one timing per line`);
    assert.ok(existsSync(new URL('../public' + duoTake(key), import.meta.url)), `${key}.mp3 is committed`);
    const master = ledger['duo/' + key + '.mp3'];
    assert.ok(master && Number.isFinite(master.loudness), `${key} is mastered`);
    assert.ok(timings.at(-1)[1] <= master.seconds + 0.02, `${key}: captions end inside the master`);
    for (const [speaker, text] of lines) {
      assert.ok(hosts[speaker], `${key}: ${speaker} is a known voice`);
      assert.doesNotMatch(spoken(text), /[\[\]—]/, `${key}: clean caption`);
      assert.ok(spoken(text).length <= 110, `${key}: a short call that never holds up play`);
    }
  }
  for (const index of skipQuips.keys()) assert.ok(duoRecordings[`skip-${index + 1}`], `skip-${index + 1} is recorded`);
});

test('every game, including the card games, has a recorded introduction and guide', () => {
  // Except games awaiting a first recording (game-media.js awaitingRecording): text and the device voice only, never a take.
  for (const [mode] of modes) {
    // A game awaiting its recording must not claim one: the device voice reads its script instead.
    if (awaitingRecording.has(mode)) {
      assert.equal(duoRecordings[mode], undefined, `${mode} has no recorded intro yet`);
      assert.equal(duoRecordings['guide-' + mode], undefined, `${mode} has no recorded guide yet`);
      continue;
    }
    assert.ok(duoRecordings[mode], `${mode} intro`);
    assert.ok(duoRecordings['guide-' + mode], `${mode} guide`);
  }
});

test('each reaction pool has a trigger in the TV code', () => {
  const triggers = source('moment-calls.js') + source('app.js') + source('show-moments.js');
  const quoted = kind => triggers.includes(`'${kind}'`);
  for (const pool of [reactions, knockoutReactions, raceCalls, bloodmoonCalls, boardCalls, wayoffCalls, catchupCalls, closeCalls])
    for (const kind of Object.keys(pool)) assert.ok(quoted(kind), `${kind} is called somewhere`);
  for (const [game, kinds] of Object.entries(momentCalls)) {
    if (game === 'finale') continue;
    assert.ok(quoted(game), `${game} lines are called`);
    for (const kind of Object.keys(kinds)) assert.ok(quoted(kind), `${game}/${kind} is called`);
  }
  assert.deepEqual(Object.keys(momentCalls.finale).sort(), [...finaleModes].sort(), 'one finale pool per game that has none of its own');
  for (const mode of ['board', 'wayoff', 'bloodmoon', 'quizrace', 'potato', 'knockout']) assert.ok(!finaleModes.has(mode), `${mode} keeps its own finish`);
});

test('pauses and finales: one line each, never during the lobby or Bloodmoon', () => {
  assert.equal(call(state('classic', 'question'), state('classic', 'question', { pausedAt: 5 })), 'pause/paused');
  assert.equal(call(state('classic', 'question', { pausedAt: 5 }), state('classic', 'question', { pausedAt: 5 })), undefined);
  assert.equal(call(state('classic', 'question', { pausedAt: 5 }), state('classic', 'question')), 'pause/resumed');
  assert.equal(call(state('bloodmoon', 'blood-day'), state('bloodmoon', 'blood-day', { pausedAt: 5 })), undefined);
  assert.equal(call(state('shade', 'shade-reveal'), state('shade', 'finished')), 'finale/shade');
  assert.equal(call(state('board', 'question'), state('board', 'finished')), undefined, 'Board Race keeps its own finish');
  assert.equal(call(state('showdown', 'reveal', { teams: [{ captain: 'max' }] }), state('showdown', 'finished', { teams: [{ captain: 'max' }] })), undefined, 'rival captains have their own lines');
  assert.equal(call(state('bank', 'bank-turn'), { ...state('bank', 'finished'), game: 2 }), undefined, 'never across games');
});

test('Shade, Don’t Look!, Grid Gambit, More or Less and Floor Time call only revealed outcomes', () => {
  assert.equal(call(state('shade', 'lobby'), state('shade', 'shade-clue')), 'shade/clue');
  assert.equal(call(state('shade', 'shade-reveal'), state('shade', 'shade-clue', { index: 1 })), undefined, 'the first round only');
  assert.equal(call(state('shade', 'shade-clue2'), state('shade', 'shade-clue3')), 'shade/final');
  const shade = rows => call(state('shade', 'shade-clue3'), state('shade', 'shade-reveal', { party: { result: { rows } } }));
  assert.equal(shade([{ points: 3, marks: [{ points: 3 }] }]), 'shade/bullseye');
  assert.equal(shade([{ points: 0, marks: [{ points: 0 }] }, { points: 0, marks: [] }]), 'shade/miles');
  assert.equal(shade([{ points: 2, marks: [{ points: 2 }] }]), 'shade/near');
  assert.equal(call(state('shade', 'shade-clue'), state('shade', 'shade-clue', { party: { target: 'secret' } })), undefined, 'no line while guessing');

  const round = (id, opens = true) => call(state('dontlook', 'look-result'), state('dontlook', 'look-ready', { index: 1, party: { round: { id, opens } } }));
  assert.equal(round('act'), 'look/act');
  assert.equal(round('act', false), undefined);
  assert.equal(call(state('dontlook', 'look-ready'), state('dontlook', 'look-turn', { party: { card: { word: 'secret' } } })), undefined, 'silent while the describer talks');
  const result = correct => call(state('dontlook', 'look-turn'), state('dontlook', 'look-result', { party: { result: { correct } } }));
  assert.equal(result(0), 'look/blank');
  assert.equal(result(7), 'look/haul');
  assert.equal(result(3), undefined);

  const tile = level => ({ selected: { level } });
  assert.equal(call(state('gridgambit', 'grid-pick'), state('gridgambit', 'grid-question', { party: tile(6) })), 'grid/big');
  assert.equal(call(state('gridgambit', 'grid-pick'), state('gridgambit', 'grid-question', { party: tile(5) })), undefined);
  const reveal = (level, result) => call(state('gridgambit', 'grid-question'), state('gridgambit', 'grid-reveal', { party: { ...tile(level), result } }));
  assert.equal(reveal(5, { correct: 2, choice: 2 }), 'grid/right');
  assert.equal(reveal(4, { correct: 2, choice: 1 }), 'grid/wrong');
  assert.equal(reveal(2, { correct: 2, choice: 1 }), undefined, 'small tiles are left to the screen');
  assert.equal(reveal(1, { correct: 2, choice: null, skipped: true }), 'grid/timeout');

  const ml = party => call(state('moreless', 'moreless-vote'), state('moreless', 'moreless-reveal', { party: { correct: 0, ...party } }));
  assert.equal(ml({ reprieve: true, counts: [0, 3] }), 'moreless/reprieve');
  assert.equal(ml({ sharedFinish: true, lastRound: true, counts: [2, 1] }), 'moreless/shared');
  assert.equal(ml({ lastRound: true, counts: [1, 2] }), 'moreless/lastone');
  assert.equal(ml({ counts: [3, 0] }), 'moreless/allright');
  assert.equal(ml({ counts: [2, 1], style: 'elimination' }), 'moreless/out');
  assert.equal(ml({ counts: [2, 1], style: 'points' }), undefined);
  assert.equal(call(state('moreless', 'lobby'), state('moreless', 'moreless-vote')), 'moreless/open');

  assert.equal(call(state('debate', 'debate-first'), state('debate', 'debate-second')), 'floor/second');
  assert.equal(call(state('debate', 'debate-second'), state('debate', 'debate-vote')), 'floor/vote');
  const verdict = counts => call(state('debate', 'debate-vote'), state('debate', 'debate-reveal', { party: { counts } }));
  assert.equal(verdict([2, 2]), 'floor/tie');
  assert.equal(verdict([4, 0]), 'floor/landslide');
  assert.equal(verdict([3, 2]), 'floor/close');
  assert.equal(verdict([5, 2]), 'floor/verdict');
  assert.equal(verdict([0, 0]), undefined);
});

test('the card games are called once per accepted card action, never from a hand', () => {
  const bank = (event, extra = {}, was = {}) => call(state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 4, run: 0, ...was } }),
    state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 5, run: 0, latestEvent: event, ...extra } }));
  assert.equal(bank({ type: 'joker' }), 'bank/joker');
  assert.equal(bank({ type: 'banked' }), 'bank/banked');
  assert.equal(bank({ type: 'wrong', runLost: 3 }), 'bank/bust');
  assert.equal(bank({ type: 'pair', runLost: 1 }), undefined, 'a tiny run is left to the screen');
  assert.equal(bank({ type: 'correct' }, { run: 4 }), 'bank/streak');
  assert.equal(bank({ type: 'correct' }, { run: 2, finalStretch: true }), 'bank/stretch');
  assert.equal(call(state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 5, latestEvent: { type: 'joker' } } }),
    state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 5, latestEvent: { type: 'joker' } } })), undefined, 'a repeated snapshot is quiet');

  const table = (mode, event, phase = 'playing') => call(state(mode, 'card-table', { cardTable: { gameId: 't', revision: 1, phase: 'playing' } }),
    state(mode, 'card-table', { cardTable: { gameId: 't', revision: 2, phase, latestEvent: event } }));
  // Relic Riot opens with its pick: the start call comes with the deal, when the cards really are in hand.
  assert.equal(call(state('relicriot', 'lobby'), state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 0, phase: 'picking' } })), undefined);
  assert.equal(call(state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 4, phase: 'picking' } }),
    state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 5, phase: 'playing' } })), 'relic/start');
  assert.equal(call(state('colourcircuit', 'lobby'), state('colourcircuit', 'card-table', { cardTable: { gameId: 't', revision: 0 } })), 'circuit/start');
  const storm = (round, stormStartsRound = 9) => call(state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 1, phase: 'playing' } }),
    state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 2, phase: 'playing', stormStartsRound, latestEvent: { type: 'storm', round, damage: 1 } } }));
  assert.equal(storm(9), 'relic/storm');
  assert.equal(storm(10), undefined, 'the storm is announced once');
  assert.equal(storm(3, 3), 'relic/storm', 'a big table’s first storm is announced too');
  assert.equal(table('relicriot', { type: 'played', eliminatedIds: ['p2'] }), 'relic/down');
  assert.equal(table('relicriot', { type: 'played', eliminatedIds: ['p2'] }, 'finished'), undefined, 'the finale takes the last knockout');
  assert.equal(table('colourcircuit', { type: 'played', lastCard: true, card: { kind: 'number' } }), 'circuit/lastcard');
  assert.equal(table('colourcircuit', { type: 'played', card: { kind: 'draw4' } }), 'circuit/surge');
  assert.equal(table('colourcircuit', { type: 'drew' }), undefined);
});

test('game-specific effects exist, are mastered, licensed and follow public events only', () => {
  const branding = readFileSync(new URL('../docs/BRANDING_ASSETS.md', import.meta.url), 'utf8');
  for (const names of Object.values(gameSfx)) for (const name of names) {
    assert.ok(existsSync(new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url)), name);
    assert.ok(ledger[`sfx/${name}.mp3`], `${name} is mastered`);
    assert.ok(branding.includes(`${name}.mp3`), `${name} is recorded in BRANDING_ASSETS.md`);
  }
  for (const mode of ['bank', 'relicriot', 'colourcircuit']) {
    assert.equal(musicFor(mode), 'game-' + mode);
    assert.equal(titleStingFor(mode), 'sting-' + mode);
    for (const file of [`music/game-${mode}.mp3`, `sfx/sting-${mode}.mp3`]) {
      assert.ok(existsSync(new URL('../public/audio/' + file, import.meta.url)), file);
      assert.ok(ledger[file], `${file} is mastered`);
      assert.ok(branding.includes(file.split('/')[1]), `${file} is recorded in BRANDING_ASSETS.md`);
    }
  }
  assert.deepEqual([...themedShowIds].sort(), modes.map(([id]) => id).filter(id => !awaitingRecording.has(id)).sort(), 'every recorded game has its own theme');
  assert.deepEqual([...houseLoopIds].sort(), [...awaitingRecording].sort(), 'the four unvoiced shows have original instrumental beds');
  for (const id of awaitingRecording) {
    assert.equal(musicFor(id), 'game-' + id, id + ' selects its original instrumental bed');
    assert.ok(existsSync(new URL(`../public/audio/music/game-${id}.mp3`, import.meta.url)), id + ' has a real music asset');
    assert.ok(branding.includes(`game-${id}.mp3`), id + ' music provenance is documented');
    assert.equal(titleStingFor(id), null, id + ' still has no recorded sting');
  }
  const names = (before, next) => gameSfxFor(before, next).map(([name]) => name);
  const bank = type => names(state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 1 } }), state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 2, latestEvent: { type } } }));
  assert.deepEqual(bank('banked'), ['bank-coins']);
  assert.deepEqual(bank('joker'), ['bank-joker']);
  assert.deepEqual(bank('wrong'), ['bank-bust']);
  const relic = event => names(state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 1 } }), state('relicriot', 'card-table', { cardTable: { gameId: 't', revision: 2, latestEvent: event } }));
  assert.deepEqual(relic({ type: 'played', effects: [{ damage: 2 }], eliminatedIds: ['p2'] }), ['relic-hit', 'relic-down']);
  assert.deepEqual(relic({ type: 'played', effects: [{ healed: 2 }] }), ['relic-heal']);
  assert.deepEqual(relic({ type: 'storm' }), ['relic-storm']);
  const circuit = (card, extra = {}) => names(state('colourcircuit', 'card-table', { cardTable: { gameId: 't', revision: 1 } }), state('colourcircuit', 'card-table', { cardTable: { gameId: 't', revision: 2, latestEvent: { type: 'played', card, ...extra } } }));
  assert.deepEqual(circuit({ kind: 'reverse' }), ['circuit-turn']);
  assert.deepEqual(circuit({ kind: 'number' }, { lastCard: true }), ['circuit-play', 'circuit-last']);
  assert.deepEqual(names(state('dontlook', 'look-turn', { party: { count: 1 } }), state('dontlook', 'look-turn', { party: { count: 2 } })), ['look-correct']);
  assert.deepEqual(names(state('dontlook', 'look-turn'), state('dontlook', 'look-result')), ['look-buzzer']);
  assert.deepEqual(names(state('shade', 'shade-clue', { party: { guesses: [] } }), state('shade', 'shade-clue', { party: { guesses: [{ squares: ['a1'] }] } })), ['shade-drop']);
  assert.deepEqual(names(state('bluff', 'party-reveal', { party: { stage: 'count' } }), state('bluff', 'party-reveal', { party: { liarId: 'p2' } })), ['bluff-unmask']);
  assert.deepEqual(names(state('bluff', 'party-vote'), state('bluff', 'party-reveal', { party: {} })), [], 'nothing before the unmasking');
  assert.deepEqual(names(state('bloodmoon', 'blood-day'), state('bloodmoon', 'blood-night')), ['blood-night']);
  assert.deepEqual(names(state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 2 } }), state('bank', 'bank-turn', { bank: { gameId: 'b', revision: 2, latestEvent: { type: 'joker' } } })), [], 'no replay on a repeated snapshot');
  const app = source('app.js');
  assert.match(app, /const own = gameSfxFor\(before, next\);\s+for \(const \[name, volume, at\] of own\) playSfx\(sound, name, \{ volume, at \}\);/);
  assert.match(app, /if \(soundEnabled && current\.host && state\) \{/, 'effects and calls play on the TV only, with sound switched on');
});

test('new calls speak only in established voices and never name the hidden', () => {
  for (const [key, lines] of Object.entries(reactionTakes)) for (const [speaker, text] of lines) {
    if (key.startsWith('react-count-')) assert.equal(speaker, 'vesper', key);
    else if (key.startsWith('react-ko-')) assert.ok(['baz', 'clive'].includes(speaker), key);
    else if (key.startsWith('react-race-')) assert.equal(speaker, 'vince', key);
    else if (key.startsWith('react-rivalry-')) assert.ok(['max', 'poppy', 'baz', 'clive'].includes(speaker), key);
    else assert.ok(presenters.includes(speaker), key);
    assert.doesNotMatch(spoken(text), /\b(the answer (is|was)|the word (is|was)|the vampire (is|was))\b/i, `${key} reveals nothing`);
  }
});

test('kick-offs follow the title sting, and the last round is announced once', async () => {
  const { kickoffModes } = await import('../public/moment-calls.js');
  assert.deepEqual(Object.keys(momentCalls.kickoff).sort(), [...kickoffModes].sort());
  assert.equal(call(state('classic', 'lobby'), state('classic', 'question')), 'kickoff/classic');
  assert.equal(call(state('wheel', 'lobby'), state('wheel', 'rolling')), 'kickoff/wheel', 'the first spin is the kick-off');
  assert.equal(call(state('punchline', 'lobby'), state('punchline', 'party-write', { party: { votePoints: 100 } })), 'funny/write', 'games with their own opener keep it');
  assert.equal(call(state('showdown', 'lobby', { teams: [{ captain: 'max' }] }), state('showdown', 'question', { teams: [{ captain: 'max' }] })), undefined);
  assert.match(source('app.js'), /sayReaction\('react-ko-opening', knockoutReactions\.opening\)/);
  const opening = (mode, phase, extra = {}) => call(state(mode, 'reveal', { index: 3 }), state(mode, phase, { index: 4, ...extra }));
  assert.equal(opening('shade', 'shade-clue'), 'last/shade');
  assert.equal(opening('sketch', 'sketch-draw'), 'last/sketch');
  assert.equal(opening('bluff', 'party-write'), 'last/bluff');
  assert.equal(opening('rare', 'rare-write', { party: { panelSize: 3 } }), undefined, 'the research panel keeps its review flow');
  assert.equal(opening('tracks', 'party-build', { party: { step: 0 } }), 'last/tracks');
  assert.equal(call(state('shade', 'shade-reveal', { index: 2 }), state('shade', 'shade-clue', { index: 3 })), undefined, 'not before the last round');
  assert.equal(call(state('dontlook', 'look-result', { index: 4 }), state('dontlook', 'look-ready', { index: 5, party: { turn: 5, turns: 6, round: { id: 'both', opens: false } } })), 'last/dontlook');
  assert.equal(call(state('gridgambit', 'grid-reveal', { index: 35 }), state('gridgambit', 'grid-pick', { index: 35, party: { remaining: 1 } })), 'last/gridgambit');
  for (const pool of [momentCalls.kickoff, momentCalls.last]) for (const lines of Object.values(pool)) assert.ok(lines.length >= 3);
});

test('Floor Time family prompts play recorded clips only while their wording still matches', async () => {
  const { debateScenarios } = await import('../debate-scenarios.js');
  const { recordedDebateClips } = await import('../public/debate-recordings.js');
  const { recordedDebateTakes } = await import('../public/debate-recordings-2026-12-01.js');
  assert.ok(Object.keys(recordedDebateTakes).length >= 100, 'the family prompts are recorded');
  let voiced = 0;
  for (const { id, premise, choices } of debateScenarios) {
    const clips = recordedDebateClips(id, premise, choices.slice(0, 2));
    if (!clips) continue;
    voiced++;
    assert.equal(clips.length, 3);
    assert.deepEqual(clips.map(clip => clip.text), [premise, ...choices.slice(0, 2)]);
    for (const clip of clips) {
      assert.ok(['max', 'poppy'].includes(clip.speaker));
      assert.ok(existsSync(new URL('../public' + clip.url, import.meta.url)), clip.url);
    }
  }
  assert.ok(voiced >= 100, `${voiced} family prompts have a recorded voice`);
  for (const [id, take] of Object.entries(recordedDebateTakes)) take.lines.forEach((_, index) =>
    assert.ok(existsSync(new URL(`../public/audio/debate/${id}-${index}.mp3`, import.meta.url)), `${id}-${index}`));
  assert.equal(recordedDebateClips('long-weekend', 'An edited premise', ['A theme park', 'A beach house']), undefined, 'edited wording falls back to the device voice');
});

test('recorded party prompts play only for the exact family wording, never After Hours', async () => {
  const { recordedPrompts } = await import('../public/prompt-recordings-2026-12-01.js');
  const { promptClipId, recordedPromptClips } = await import('../public/prompt-recordings.js');
  const { publicPrompt } = await import('../public/public-prompt.js');
  const { samePagePrompts } = await import('../same-page.js');
  const { topAnswersPrompts } = await import('../top-answers.js');
  const ids = Object.keys(recordedPrompts);
  assert.ok(ids.length >= 600, `${ids.length} prompt clips`);
  for (const id of ids) {
    assert.match(id, /^[0-9a-f]{8}$/);
    assert.ok(['max', 'poppy'].includes(recordedPrompts[id]), id);
    assert.ok(existsSync(new URL(`../public/audio/prompts/${id}.mp3`, import.meta.url)), id);
    assert.ok(ledger[`prompts/${id}.mp3`], `${id} is mastered`);
  }
  const voiced = (mode, list) => list.filter(prompt => recordedPromptClips(mode, prompt)).length;
  assert.ok(voiced('samepage', samePagePrompts) >= 250, 'Same Page prompts are recorded');
  assert.ok(voiced('topanswers', topAnswersPrompts.map(item => item.prompt)) >= 250, 'Top Answers prompts are recorded');
  const prompt = samePagePrompts.find(text => recordedPromptClips('samepage', text));
  const clip = recordedPromptClips('samepage', prompt)[0];
  assert.deepEqual(clip, { text: prompt, speaker: recordedPrompts[promptClipId('samepage', prompt)], url: `/audio/prompts/${promptClipId('samepage', prompt)}.mp3` });
  assert.equal(recordedPromptClips('samepage', prompt + ' '), undefined, 'edited wording falls back to the device voice');
  assert.equal(recordedPromptClips('topanswers', prompt), undefined, 'clips belong to one game');
  const room = (extra = {}) => ({ code: 'ABCD', game: 1, mode: 'samepage', phase: 'party-write', index: 0, party: { prompt }, ...extra });
  assert.deepEqual(publicPrompt(room())[2], [clip]);
  assert.equal(publicPrompt(room({ afterDark: true }))[2], undefined, 'After Hours never uses the family recordings');
  assert.equal(publicPrompt(room({ phase: 'party-reveal' })), undefined, 'nothing is read after the writing step');
  assert.equal(publicPrompt({ ...room(), mode: 'bluff' }), undefined, 'the bluffer must not hear the prompt');
});

test('More or Less reads its question and both answers in Max’s recorded voice', async () => {
  const { comparisons } = await import('../more-less-bank.js');
  const { recordedChoiceClips } = await import('../public/prompt-recordings.js');
  const { publicPrompt } = await import('../public/public-prompt.js');
  const voiced = comparisons.filter(item => recordedChoiceClips('moreless', item.prompt, item.options.map(option => option.label)));
  // The 6 December 2026 depth pack is text-only until it is recorded: those rows
  // fall back to the device voice. Everything reviewed before it stays voiced.
  const recordedEra = comparisons.filter(item => item.reviewedOn < '2026-12-06');
  const voicedEra = recordedEra.filter(item => voiced.includes(item));
  assert.ok(voicedEra.length >= recordedEra.length * 0.9, `${voicedEra.length} of ${recordedEra.length} earlier questions are recorded`);
  const item = voiced[0];
  const labels = item.options.map(option => option.label);
  const clips = publicPrompt({ code: 'ABCD', game: 1, mode: 'moreless', phase: 'moreless-vote', index: 0, party: { prompt: item.prompt, options: labels } })[2];
  assert.deepEqual(clips.map(clip => clip.text), [item.prompt, ...labels]);
  assert.ok(clips.every(clip => clip.speaker === 'max'));
  assert.equal(recordedChoiceClips('moreless', item.prompt, [labels[0], 'An unrecorded answer']), undefined, 'all three parts or none');
});
