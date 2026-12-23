import {confirmedSource} from '../confirmed-sources.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {rareHardNovember30} from '../rare-find-hard-2026-11-30.js';
import {rareReviewedNovember30} from '../rare-find-reviewed-2026-11-30.js';
import {rareReferencePack} from '../rare-find-reference-pack.js';
import {answerMapFor, normaliseRare, panelBank, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';
import {inQuestionBand} from '../public/play-controls.js';

const newIds = new Set(rareHardNovember30.map(row => row.id));
const dealt = id => rareFindBank.find(row => row.id === id);
const answerKey = answers => [...answers].map(normaliseRare).sort().join('|');

test('Rare Find room scoring offers at least 20 Hard sets through the real selector', () => {
  const hard = rareFindBank.filter(row => inQuestionBand(row.difficulty, 'hard'));
  assert.ok(hard.length >= 20, 'Hard room sets: ' + hard.length);
  assert.ok(rareHardNovember30.length >= 15);
  // Draw every Hard set through the selector by playing without repeats.
  const played = new Set();
  for (let i = 0; i < hard.length; i++) {
    const prompt = selectRarePrompt(new Set(), 'room', played, 'hard');
    assert.ok(inQuestionBand(prompt.difficulty, 'hard'), prompt.id);
    assert.ok(!played.has(prompt.id), 'no repeat before the Hard pool is exhausted');
    played.add(prompt.id);
  }
  for (const id of newIds) assert.ok(played.has(id), id + ' is reachable at Hard');
  // The measured panel gained its own Hard categories on 6 December 2026; room sets stay room-scored.
  assert.ok(inQuestionBand(selectRarePrompt(new Set(), 'panel', new Set(), 'hard').difficulty, 'hard'));
});

test('every new Hard set is sourced, finite, alias-safe, rejects near misses and is not a duplicate', () => {
  const older = rareFindBank.filter(row => !newIds.has(row.id));
  const olderKeys = new Set(older.map(row => answerKey(row.answers)));
  assert.equal(new Set(rareFindBank.map(row => row.id)).size, rareFindBank.length, 'ids unique across banks');
  assert.equal(new Set(rareFindBank.map(row => row.historyId)).size, rareFindBank.length, 'history ids unique');
  for (const added of rareHardNovember30) {
    const row = dealt(added.id);
    assert.ok(row, added.id + ' is in the assembled bank');
    assert.ok(inQuestionBand(row.difficulty, 'hard'), added.id + ' is Hard');
    assert.ok(row.source.startsWith('https://'), added.id + ' has a source');
    for (const url of row.sources ?? []) assert.ok(url.startsWith('https://'), added.id);
    assert.equal(row.verifiedOn, '2026-11-30');
    assert.equal(row.reviewedOn, '2026-11-30');
    assert.equal(row.status, 'verified');
    assert.ok(row.evidence && row.factualScope, added.id + ' records evidence and scope');
    if (row.mayChange) assert.equal(row.asOf, '2026-11-30', added.id + ' names its as-of date');
    assert.ok(row.prompt.endsWith('.'));
    assert.ok(Array.isArray(row.answers) && row.answers.length >= 4 && row.answers.length <= 30, added.id + ' finite and manageable');
    assert.equal(new Set(row.answers).size, row.answers.length);
    assert.equal(row.counts, undefined, 'room scoring only, no invented frequencies');
    assert.equal(row.panelSize, undefined);
    assert.ok(!panelBank.some(panel => panel.id === row.id));
    const map = answerMapFor(row);
    for (const answer of row.answers) assert.equal(map.get(normaliseRare(answer)), answer, added.id);
    for (const [canonical, aliases] of Object.entries(row.aliases)) {
      assert.ok(row.answers.includes(canonical), added.id + ' alias target ' + canonical);
      for (const alias of aliases) assert.equal(map.get(normaliseRare(alias)), canonical, added.id + ': ' + alias);
    }
    assert.ok(row.nearMisses.length >= 3, added.id + ' lists plausible invalid answers');
    for (const miss of row.nearMisses) assert.equal(map.get(normaliseRare(miss)), undefined, added.id + ' rejects ' + miss);
    assert.ok(!older.some(old => old.prompt === row.prompt || old.historyId === row.historyId), added.id + ' prompt is new');
    assert.ok(!olderKeys.has(answerKey(row.answers)), added.id + ' answer set duplicates an existing set');
  }
  for (const id of newIds) {
    assert.ok(!rareReviewedNovember30.some(row => row.id === id));
    assert.ok(!rareReferencePack.some(row => row.id === id));
  }
});

test('specific Hard boundary cases accept fair aliases and reject near misses', () => {
  const cases = [
    ['euro-area-members-2026', 'Holland', 'Netherlands', 'Montenegro'],
    ['si-prefixes-2022', 'deka', 'Deca', 'Kibi'],
    ['icc-full-members-2026', 'Windies', 'West Indies', 'Scotland'],
    ['germany-nine-land-neighbours', 'Czechia', 'Czech Republic', 'Liechtenstein'],
    ['china-fourteen-land-neighbours', 'Burma', 'Myanmar', 'South Korea'],
    ['european-communities-founding-six', 'West Germany', 'Germany', 'United Kingdom'],
    ['canada-ten-provinces', 'PEI', 'Prince Edward Island', 'Yukon'],
    ['lanthanoid-elements', ' LUTETIUM ', 'Lutetium', 'Yttrium'],
    ['alkaline-earth-metals', 'radium', 'Radium', 'Sodium'],
    ['six-quark-flavours', 'Beauty', 'Bottom', 'Gluon'],
    ['iau-dwarf-planets-2026', 'Makemake', 'Makemake', 'Sedna'],
    ['uranus-five-major-moons', 'Titania', 'Titania', 'Puck'],
    ['atmosphere-five-layers', 'the Exosphere', 'Exosphere', 'Ionosphere'],
    ['ivy-league-eight', 'UPenn', 'Penn', 'Penn State'],
    ['nhl-original-six', 'Montreal Canadiens', 'Montréal Canadiens', 'New York Islanders'],
    ['seven-hills-of-rome', 'Coelian', 'Caelian', 'Janiculum'],
    ['nine-greek-muses', 'Polymnia', 'Polyhymnia', 'Mnemosyne'],
    ['bronte-seven-novels', 'Tenant of Wildfell Hall', 'The Tenant of Wildfell Hall', 'Emma'],
    ['dickens-fifteen-novels', 'Edwin Drood', 'The Mystery of Edwin Drood', 'A Christmas Carol'],
    ['declaration-signing-thirteen-states', 'massachusetts', 'Massachusetts', 'Maine'],
    ['caspian-sea-five-shores', 'Turkmenistan', 'Turkmenistan', 'Georgia'],
    ['switzerland-four-national-languages', 'Rumantsch', 'Romansh', 'English'],
  ];
  assert.deepEqual(new Set(cases.map(([id]) => id)), newIds, 'every new set has a boundary case');
  for (const [id, alias, canonical, outsider] of cases) {
    const history = new Set(rareFindBank.filter(row => row.id !== id).map(row => row.historyId));
    const prompt = selectRarePrompt(history, 'room', new Set(), 'hard');
    assert.equal(prompt.id, id);
    const map = answerMapFor(prompt);
    assert.equal(map.get(normaliseRare(alias)), canonical, id);
    assert.equal(map.get(normaliseRare(outsider)), undefined, id);
  }
});

async function withServer(run) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: ''},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let errors = '';
  child.stderr.on('data', chunk => errors += String(chunk));
  try {
    const [line] = await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(([code]) => { throw Error('Server exited ' + code + ': ' + errors); }),
    ]);
    const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
    assert.ok(origin, 'Server did not launch ' + errors);
    const request = async (path, key, data, status = 200) => {
      const response = await fetch(origin + '/api/rooms' + path, {
        method: data === undefined ? 'GET' : 'POST',
        headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
        ...(data === undefined ? {} : {body: JSON.stringify(data)}),
      });
      const payload = response.status === 204 ? null : await response.json();
      assert.equal(response.status, status, 'API ' + path + ': ' + JSON.stringify(payload));
      return payload;
    };
    await run(request);
  } finally { child.kill(); }
}

test('a Hard Rare Find round deals a Hard set and keeps its answer list hidden until the reveal', async () => {
  await withServer(async request => {
    const target = dealt('china-fourteen-land-neighbours');
    const room = await request('', null, {mode: 'rare', rareScoring: 'room', questionDifficulty: 'hard',
      category: 'mixed', format: 'choice', count: 3, seconds: 0}, 201);
    const base = '/' + room.code;
    const seenQuestions = rareFindBank.filter(row => row.id !== target.id).map(row => row.historyId);
    const keys = [];
    for (const name of ['Alex', 'Bailey', 'Casey'])
      keys.push((await request(base + '/join', null, {name, seenQuestions}, 201)).key);
    const state = (key = room.host) => request(base, key);
    await request(base + '/advance', room.host, {game: 1, index: 0, phase: 'lobby'}, 204);
    const assertHidden = (party, who) => {
      for (const field of ['answers', 'answerChoices', 'results', 'source', 'reviews', 'audit', 'earned', 'nearMisses', 'aliases'])
        assert.equal(party[field], undefined, who + ' must not receive ' + field + ' before the reveal');
      const text = JSON.stringify(party).toLowerCase();
      for (const answer of target.answers) assert.ok(!text.includes(answer.toLowerCase()), who + ' sees ' + answer);
    };
    let host = await state();
    assert.equal(host.phase, 'rare-write');
    assert.equal(host.party.prompt, target.prompt);
    assert.ok(inQuestionBand(host.party.difficulty, 'hard'));
    assertHidden(host.party, 'TV');
    for (const key of keys) assertHidden((await state(key)).party, 'phone');

    await request(base + '/party', keys[0], {game: 1, index: 0, action: 'write', text: 'DPRK'}, 204);
    await request(base + '/party', keys[1], {game: 1, index: 0, action: 'write', text: 'North Korea'}, 204);
    assertHidden((await state()).party, 'TV after two answers');
    await request(base + '/party', keys[2], {game: 1, index: 0, action: 'write', text: 'South Korea'}, 204);

    host = await state();
    assert.equal(host.phase, 'rare-review', 'a near miss goes to the host review, never straight to a score');
    assert.equal(host.party.results, undefined);
    assert.deepEqual(host.party.reviews.map(row => row.answer), ['South Korea']);
    for (const key of keys) {
      const phone = (await state(key)).party;
      assert.equal(phone.answerChoices, undefined, 'phones never get the answer list');
      assert.equal(phone.reviews, undefined);
      assert.equal(phone.results, undefined);
    }
    await request(base + '/party', room.host, {game: 1, index: 0, action: 'review', token: host.party.reviews[0].token,
      decision: 'reject', canonical: ''}, 204);
    await request(base + '/advance', room.host, {game: 1, index: 0, phase: 'rare-review'}, 204);

    const reveal = await state();
    assert.equal(reveal.phase, 'rare-reveal');
    assert.equal(reveal.party.source, confirmedSource(target.prompt));
    const korea = reveal.party.results.groups.find(group => group.answer === 'North Korea');
    assert.equal(korea.count, 2, 'the alias DPRK shares a group with North Korea');
    assert.equal(korea.points, 100);
    assert.equal(reveal.party.results.invalidCount, 1);
    assert.equal(reveal.party.results.invalid[0].answer, 'South Korea');
    assert.equal((await state(keys[2])).party.earned, 0);

    await request(base + '/advance', room.host, {game: 1, index: 0, phase: 'rare-reveal'}, 204);
    const next = await state();
    assert.equal(next.phase, 'rare-write');
    assert.ok(inQuestionBand(next.party.difficulty, 'hard'), 'later rounds stay in the Hard band');
    assert.notEqual(next.party.prompt, target.prompt);
  });
});
