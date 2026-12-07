// The second 1 December 2026 voice batch (docs/ELEVENLABS_BATCH_2026-12-01B.md)
// and the staged 26 December batch (docs/ELEVENLABS_STAGED_2026-12-26.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { afterHoursCalls, boardCalls, hostPoolFor, hosts, momentCalls, raceCalls, reactionTakes, reactions, spoken, stagedPool } from '../public/duo-scripts.js';
import { duoRecordings, duoTake } from '../public/duo-recordings.js';
import { recordedStaged } from '../public/host-calls-2026-12-26.js';
import { stagedAfterHours, stagedFamily, stagedLines, stagedReadAloud, stagedStatus } from '../public/host-calls-staged-2026-12-26.js';
import { fifthPass, sixthPass } from '../public/host-calls-2026-12-01b.js';
import { afterHoursModes } from '../public/game-config.js';
import { momentFor } from '../public/moment-calls.js';
import { publicPrompt } from '../public/public-prompt.js';
import { promptClipId, promptClipModes, recordedChoiceClips, recordedPromptClips } from '../public/prompt-recordings.js';
import { recordedPrompts } from '../public/prompt-recordings-2026-12-01.js';

const root = new URL('../', import.meta.url);
const ledger = JSON.parse(readFileSync(new URL('public/audio/mastered.json', root)));
const asTake = line => Array.isArray(line[0]) ? line : [line];
const say = take => asTake(take).map(([, text]) => spoken(text)).join(' / ');
const livePoolTexts = prefix => new Set(Object.entries(reactionTakes)
  .filter(([key]) => key.replace(/-\d+$/, '') === prefix).map(([, take]) => say(take)));

test('the most repeated calls gained recorded, mastered variants', () => {
  const sizes = { 'react-everybody': 14, 'react-streak': 10, 'react-nobody': 12, 'react-onlyone': 12, 'react-funny-vote': 8, 'react-funny-votes': 8,
    'react-sketch-first': 9, 'react-bank-banked': 11, 'react-bank-bust': 10, 'react-top-guess': 7, 'react-rare-review': 7, 'react-race-ram': 7,
    'react-race-boost': 7, 'react-tracks-lever': 6, 'react-bluff-vote': 7, 'react-spotlight-right': 7 };
  for (const [prefix, size] of Object.entries(sizes)) assert.ok(livePoolTexts(prefix).size >= size, `${prefix} has ${size} different variants`);
  const added = [fifthPass, sixthPass].flatMap(pass => [
    ...Object.values(pass.reactions ?? {}), ...Object.values(pass.race ?? {}), ...Object.values(pass.board ?? {}),
    ...Object.values(pass.moments).flatMap(kinds => Object.values(kinds))].flat());
  assert.equal(added.length, 107, 'the 107 takes recorded on 1 December (second batch)');
  const recorded = new Map(Object.entries(reactionTakes).map(([key, take]) => [JSON.stringify(take[0]), key]));
  for (const line of added) {
    const key = recorded.get(JSON.stringify(line));
    assert.ok(key, `${spoken(line[1])} is in a live pool`);
    assert.ok(duoRecordings[key] && existsSync(new URL('public' + duoTake(key), root)), `${key} is recorded`);
    assert.ok(ledger[`duo/${key}.mp3`], `${key} is mastered`);
  }
  // Appending kept every earlier recording key on its old line.
  assert.equal(spoken(reactions.everybody[9][1]), 'One hundred per cent. Brilliant.');
  assert.equal(spoken(momentCalls.bank.banked[5][1]), 'In the bank! Wise move.');
  assert.ok(raceCalls.ram.length === 7 && boardCalls.corner.length === 6 && boardCalls.junction.length === 6);
});

test('staged scripts are marked NOT RECORDED and nothing loads them at runtime', () => {
  assert.equal(stagedStatus, 'NOT RECORDED');
  assert.match(readFileSync(new URL('public/host-calls-staged-2026-12-26.js', root), 'utf8'), /^\/\/ =+\n\/\/ {2}NOT RECORDED\./);
  const files = (folder, pattern) => readdirSync(new URL(folder, root), { recursive: true })
    .filter(name => pattern.test(name)).map(name => folder + name);
  const runtime = [...files('public/', /\.(m?js|html|json|webmanifest)$/), ...readdirSync(root).filter(name => /\.m?js$/.test(name))]
    .filter(path => path !== 'public/host-calls-staged-2026-12-26.js');
  for (const path of runtime) {
    if (path.startsWith('public/audio/')) continue;
    assert.doesNotMatch(readFileSync(new URL(path, root), 'utf8'), /['"`][^'"`\n]*host-calls-staged/, `${path} must not load the staged scripts`);
  }
});

test('a staged line joins a pool only with its mp3 and timings', () => {
  for (const group of ['family', 'afterHours']) {
    const promoted = recordedStaged[group];
    for (const [path, lines] of Object.entries(stagedLines(group))) {
      const { prefix } = stagedPool(group, path);
      const live = Object.entries(reactionTakes).filter(([key]) => key.replace(/-\d+$/, '') === prefix);
      const done = new Set((promoted[path] ?? []).map(line => JSON.stringify(asTake(line))));
      for (const line of lines) {
        const take = asTake(line);
        const playing = live.filter(([, liveTake]) => JSON.stringify(liveTake) === JSON.stringify(take));
        if (!done.has(JSON.stringify(take))) assert.equal(playing.length, 0, `${path}: "${say(take)}" is staged, not recorded`);
        for (const [key] of playing) {
          assert.ok(duoRecordings[key], `${key} has timings`);
          assert.ok(existsSync(new URL('public' + duoTake(key), root)), `${key}.mp3 exists`);
        }
      }
    }
    // Everything the recorder promoted is a recorded take.
    for (const [path, lines] of Object.entries(promoted)) {
      const { prefix } = stagedPool(group, path);
      const keys = Object.entries(reactionTakes).filter(([key, take]) => key.replace(/-\d+$/, '') === prefix
        && lines.some(line => JSON.stringify(asTake(line)) === JSON.stringify(take))).map(([key]) => key);
      assert.equal(keys.length, lines.length, `${path}: every promoted line is in its pool`);
      for (const key of keys) assert.ok(duoRecordings[key] && existsSync(new URL('public' + duoTake(key), root)), `${key} is recorded`);
    }
  }
  // Nothing After Hours is recorded yet, so no adult pool is live.
  assert.deepEqual(Object.keys(recordedStaged.afterHours), []);
  assert.ok(Object.values(afterHoursCalls).every(kinds => Object.values(kinds).every(lines => lines.length === 0)));
  assert.equal(Object.keys(reactionTakes).filter(key => key.startsWith('react-ah-')).length, 0);
});

test('staged lines are clean, original to their pool and in the right voices', () => {
  const seen = new Set();
  const adultWords = /\b(dirty|naughty|naughtiest|shameless|shamelessly|filthy|drunk|therapy|divorce|reprobates?|ex|liars?|gutter|regrets?)\b/i;
  const explicit = /\b(sex|sexy|naked|nude|porn|orgasm|shag|bonk)\b/i;
  for (const group of ['family', 'afterHours']) {
    for (const [path, lines] of Object.entries(stagedLines(group))) {
      const { prefix } = stagedPool(group, path);
      const existing = livePoolTexts(prefix);
      assert.ok(lines.length >= (group === 'afterHours' ? 5 : 2), `${path}: enough variants to rotate`);
      for (const line of lines) {
        const take = asTake(line);
        const text = say(take);
        assert.ok(!existing.has(text), `${path}: "${text}" repeats a live line`);
        assert.ok(!seen.has(prefix + text), `${path}: "${text}" is staged twice`);
        seen.add(prefix + text);
        for (const [speaker, written] of take) {
          assert.ok(hosts[speaker], `${path}: ${speaker} is a known voice`);
          assert.match(written, /^\[[a-z ,]+\] /, `${path}: opens with a delivery tag`);
          assert.doesNotMatch(spoken(written), /[[\]—–]/, `${path}: clean caption`);
          assert.ok(spoken(written).length <= 110, `${path}: short enough never to hold up play`);
          assert.doesNotMatch(spoken(written), explicit, `${path}: nothing explicit`);
          assert.doesNotMatch(spoken(written), /\b(the answer (is|was)|the word (is|was)|the vampire (is|was)|the bluffer (is|was))\b/i, `${path}: reveals nothing`);
          if (group === 'family') assert.doesNotMatch(spoken(written), adultWords, `${path}: family-safe`);
        }
        const speakers = take.map(([speaker]) => speaker);
        if (path.startsWith('knockout.')) assert.deepEqual(speakers, ['baz', 'clive'], path);
        else if (path.startsWith('race.')) assert.deepEqual(speakers, ['vince'], path);
        else if (path.startsWith('vesper.')) assert.deepEqual(speakers, ['vesper'], path);
        else assert.ok(['max', 'poppy'].includes(speakers[0]) && speakers.length === 1, path);
      }
    }
  }
});

test('the staged batch covers every pool and is about 120,000 characters with its read-aloud decks', () => {
  const family = stagedLines('family');
  const live = new Set(Object.keys(reactionTakes).filter(key => !key.startsWith('react-rivalry-') && key !== 'react-ko-final-1').map(key => key.replace(/-\d+$/, '')));
  const staged = new Set(Object.keys(family).map(path => stagedPool('family', path).prefix));
  for (const prefix of live) assert.ok(staged.has(prefix), `${prefix} has staged variants`);
  const characters = group => Object.values(stagedLines(group)).flat().map(asTake).flat().reduce((sum, [, text]) => sum + text.length, 0);
  const readAloud = stagedReadAloud.reduce((sum, deck) => sum + deck.characters, 0);
  const total = characters('family') + characters('afterHours') + readAloud;
  assert.ok(total > 105000 && total < 135000, `about 120,000 characters staged (${total})`);
  const recorder = readFileSync(new URL('scripts/generate-prompt-clips.mjs', root), 'utf8');
  for (const { deck, clips } of stagedReadAloud) {
    assert.ok(recorder.includes(`'${deck}':`) || recorder.includes(`  ${deck}:`), `${deck} is a recorder deck`);
    assert.ok(promptClipModes.includes(clips), `${clips} is a clip name`);
  }
});

test('After Hours pools are the moments the six After Hours games reach', () => {
  const momentGames = new Set(['funny', 'tracks', 'bluff', 'samepage', 'floor', 'finale', 'last', 'kickoff', 'pause']);
  for (const [game, kinds] of Object.entries(stagedAfterHours)) {
    assert.ok(momentGames.has(game), game);
    for (const kind of Object.keys(kinds)) {
      assert.ok(momentCalls[game]?.[kind], `${game}/${kind} is a real moment with a family fallback`);
      if (['finale', 'last', 'kickoff'].includes(game)) assert.ok(afterHoursModes.includes(kind), `${game}/${kind} is an After Hours game`);
    }
  }
  // Every moment an After Hours game reaches in momentFor has adult lines staged.
  const s = (mode, phase, extra = {}) => ({ game: 1, mode, phase, index: 0, total: 5, party: {}, afterDark: true, ...extra });
  const reached = [
    momentFor(s('punchline', 'party-reveal'), s('punchline', 'party-write', { index: 4, party: { votePoints: 200 } })),
    momentFor(s('cards', 'party-write'), s('cards', 'party-vote')),
    momentFor(s('tracks', 'party-build'), s('tracks', 'party-judge')),
    momentFor(s('bluff', 'party-write'), s('bluff', 'party-vote')),
    momentFor(s('samepage', 'party-write'), s('samepage', 'party-reveal', { party: { groups: [{ count: 3 }] } })),
    momentFor(s('debate', 'debate-first'), s('debate', 'debate-second')),
    momentFor(s('debate', 'lobby'), s('debate', 'debate-first')),
    momentFor(s('samepage', 'party-write'), s('samepage', 'party-write', { pausedAt: 5 })),
    momentFor(s('bluff', 'party-reveal'), s('bluff', 'finished')),
  ];
  for (const moment of reached) {
    assert.ok(moment, 'a moment');
    const [game, kind] = moment;
    assert.ok(stagedAfterHours[game]?.[kind]?.length >= 5, `${game}/${kind} has staged adult lines`);
  }
});

test('After Hours rooms pick adult lines once recorded; Family rooms never do', () => {
  const adult = { funny: { vote: [['max', '[amused] Adult vote line.']] }, pause: { paused: [['poppy', '[playfully] Adult pause line.']] } };
  const room = (mode, afterDark) => ({ mode, afterDark });
  assert.deepEqual(hostPoolFor(room('punchline', true), 'funny', 'vote', adult), ['react-ah-funny-vote', adult.funny.vote]);
  assert.deepEqual(hostPoolFor(room('cards', true), 'funny', 'vote', adult)[0], 'react-ah-funny-vote');
  assert.deepEqual(hostPoolFor(room('samepage', true), 'pause', 'paused', adult)[0], 'react-ah-pause-paused');
  // Family rooms, however the flag is spelled, keep the family pool.
  for (const flag of [undefined, false, 0, 'true', null]) {
    assert.deepEqual(hostPoolFor(room('punchline', flag), 'funny', 'vote', adult), ['react-funny-vote', momentCalls.funny.vote]);
  }
  // An adult room falls back to the family line for a moment with no recorded adult line.
  assert.deepEqual(hostPoolFor(room('punchline', true), 'funny', 'tie', adult), ['react-funny-tie', momentCalls.funny.tie]);
  // A game outside the After Hours list never hears an adult line, even with the flag set.
  assert.deepEqual(hostPoolFor(room('classic', true), 'pause', 'paused', adult), ['react-pause-paused', momentCalls.pause.paused]);
  // Today nothing adult is recorded, so the live selection is the family pool everywhere.
  for (const [game, kinds] of Object.entries(stagedAfterHours)) for (const kind of Object.keys(kinds)) {
    for (const mode of afterHoursModes) assert.deepEqual(hostPoolFor(room(mode, true), game, kind), [`react-${game}-${kind}`, momentCalls[game][kind]]);
  }
  // The TV routes every momentFor call through the selection and checks that
  // its original public moment and TV session still apply when the delay ends.
  const app = readFileSync(new URL('public/app.js', root), 'utf8');
  assert.match(app, /const \[prefix, lines\] = hostPoolFor\(next, game, kind\);\n\s+const current = session, momentKey = commentaryMomentKey\(next\);\n\s+return lines\?\.length && setTimeout\(\(\) => \{\n\s+if \(session !== current \|\| !session\?\.host \|\| reconnecting \|\| document\.hidden\n\s+\|\| commentaryMomentKey\(state\) !== momentKey\) return;\n(?:\s+\/\/[^\n]*\n)?\s+sayReaction\(prefix, lines, \{allowed:relicAllowedVariants\(prefix, lines\.length, state\.cardTable\)\}\);\n\s+\}, delay\);/);
  assert.doesNotMatch(app, /say\(game, momentCalls\[game\], kind, delay\)/);
});

test('After Hours read-aloud clips are separate from the family recordings', () => {
  for (const mode of ['ah-punchline', 'ah-cards', 'ah-samepage', 'ah-debate', 'ah-debate-option']) assert.ok(promptClipModes.includes(mode), mode);
  assert.ok(Object.keys(recordedPrompts).every(id => existsSync(new URL(`public/audio/prompts/${id}.mp3`, root))), 'every registered clip exists');
  const prompt = 'What is the worst thing to say at a test?';
  assert.notEqual(promptClipId('ah-punchline', prompt), promptClipId('punchline', prompt));
  const registry = { [promptClipId('ah-punchline', prompt)]: 'poppy', [promptClipId('punchline', 'A family prompt?')]: 'max' };
  assert.equal(recordedPromptClips('ah-punchline', prompt, registry)[0].url, `/audio/prompts/${promptClipId('ah-punchline', prompt)}.mp3`);
  assert.equal(recordedPromptClips('punchline', prompt, registry), undefined, 'an adult clip is never found under the family name');
  const write = (afterDark, text) => ({ code: 'ABCD', game: 1, mode: 'punchline', index: 0, phase: 'party-write', afterDark, party: { prompt: text } });
  assert.equal(publicPrompt(write(true, prompt), registry)[2][0].speaker, 'poppy', 'an After Hours room plays its own recording');
  assert.equal(publicPrompt(write(undefined, prompt), registry)[2], undefined, 'a Family room never plays an adult recording');
  assert.equal(publicPrompt(write(true, 'A family prompt?'), registry)[2], undefined, 'an After Hours room never plays a family recording');
  assert.equal(publicPrompt(write(true, prompt))[2], undefined, 'nothing After Hours is recorded yet: the device voice reads it');
  // Floor Time: the premise and both choices, all under the After Hours names, or nothing.
  const scenario = { id: 'ah-test', premise: 'Which is worse?', choices: ['A', 'B'] };
  const debateRegistry = { [promptClipId('ah-debate', 'Which is worse?')]: 'max', [promptClipId('ah-debate-option', 'A')]: 'max', [promptClipId('ah-debate-option', 'B')]: 'max' };
  const debate = afterDark => ({ code: 'ABCD', game: 1, mode: 'debate', index: 0, phase: 'debate-first', afterDark, party: { scenario } });
  assert.equal(publicPrompt(debate(true), debateRegistry)[2].length, 3);
  assert.equal(publicPrompt(debate(undefined), debateRegistry)[2], undefined);
  assert.equal(recordedChoiceClips('ah-debate', 'Which is worse?', ['A', 'C'], debateRegistry), undefined, 'all three parts or none');
  // Bluff and Fork in the Tracks prompts are never read.
  assert.equal(publicPrompt({ ...write(true, prompt), mode: 'bluff' }, registry), undefined);
});

test('the staged plan names one command per batch and keeps the reserve', () => {
  const plan = readFileSync(new URL('docs/ELEVENLABS_STAGED_2026-12-26.md', root), 'utf8');
  assert.match(plan, /NOT RECORDED/);
  for (const command of ['--staged=family', '--staged=afterHours', 'generate-prompt-clips.mjs brain-upper',
    'generate-prompt-clips.mjs ah-punchline ah-cards ah-samepage ah-debate ah-debate-option', 'master-audio.mjs', 'npm test'])
    assert.ok(plan.includes(command), command);
  assert.ok(stagedFamily.moments.finale && stagedAfterHours.finale, 'finales staged for both');
});
