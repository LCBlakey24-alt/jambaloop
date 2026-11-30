import assert from 'node:assert/strict';
import test from 'node:test';
import { nightResultLimit, publicNightResults as projectNightResults, recordNightResult } from '../game-night-results.js';
import { gameNightRecapView } from '../public/game-night-recap.js';
import { decodeRoom, encodeRoom } from '../room-handover.js';

const player = (id, name = id) => ({ id, name, score: 9000, key: `private-key-${id}`, avatar: `/api/rooms/123456/avatar/${id}` });
const makeRoom = (names = ['Ada', 'Bo', 'Cal']) => ({
  code: '123456', game: 1, mode: 'classic', phase: 'finished',
  players: new Map(names.map((name, index) => [`secret-${index}`, player(`p${index}`, name)])), waiting: new Map(),
  night: { queue: [], played: 0, version: 0, results: [], standings: [], completed: 0 },
  party: { roles: new Map([['secret-0', 'oracle']]), ballots: ['PRIVATE_BALLOT'], answers: ['PRIVATE_ANSWER'] },
});
const ranksFor = room => new Map([...room.players.values()].map((person, index) => [person.id, index + 1]));
// The recap dialog requests all details; live room updates use the compact default.
const publicNightResults = room => projectNightResults(room, { full: true });
const publicState = room => ({ night: publicNightResults(room) });

test('recaps record only finished games and preserve the existing shared podium awards', () => {
  const room = makeRoom();
  const ranks = new Map([['p0', 1], ['p1', 2], ['p2', 2]]);
  room.phase = 'party-vote';
  const before = structuredClone(room.night);
  assert.equal(recordNightResult(room, { ranks }), false);
  assert.deepEqual(room.night, before);
  room.phase = 'finished';
  assert.equal(recordNightResult(room, { ranks }), true);
  const result = publicNightResults(room);
  assert.deepEqual(result.standings.map(({ name, stars, wins, podiums, games, rank }) => ({ name, stars, wins, podiums, games, rank })), [
    { name: 'Ada', stars: 3, wins: 1, podiums: 1, games: 1, rank: 1 },
    { name: 'Bo', stars: 2, wins: 0, podiums: 1, games: 1, rank: 2 },
    { name: 'Cal', stars: 2, wins: 0, podiums: 1, games: 1, rank: 2 },
  ]);
  assert.deepEqual(result.results[0].winners, ['p0']);
  assert.equal(result.completed, 1);
  assert.equal(result.recap.completedIsLowerBound, false);
});

test('duplicate publications and sealed recovery cannot award a finished game twice', () => {
  const room = makeRoom();
  const ranks = ranksFor(room);
  recordNightResult(room, { ranks });
  const expected = publicNightResults(room);
  assert.equal(recordNightResult(room, { ranks }), false);
  const encoded = encodeRoom(room);
  assert.deepEqual(encoded.skipped, []);
  const restored = decodeRoom(encoded.data, encoded.images);
  assert.equal(recordNightResult(restored, { ranks }), false);
  assert.deepEqual(publicNightResults(restored), expected);
  delete restored.night.lastScoredGame;
  assert.equal(recordNightResult(restored, { ranks }), false, 'existing game snapshot is a second retry guard');
  assert.deepEqual(publicNightResults(restored), expected);
});

test('completed results keep the names and awards from that game after a rematch', () => {
  const room = makeRoom();
  recordNightResult(room, { ranks: ranksFor(room) });
  const first = structuredClone(publicNightResults(room).results[0]);
  room.game++;
  room.players.get('secret-0').name = 'New nickname';
  room.players.get('secret-0').score = 0;
  recordNightResult(room, { ranks: new Map([['p0', 3], ['p1', 1], ['p2', 2]]) });
  const now = publicNightResults(room);
  assert.deepEqual(now.results[0], first);
  assert.equal(now.results[0].participants[0].name, 'Ada');
  assert.equal(now.recap.participants.find(row => row.id === 'p0').name, 'New nickname');
  assert.equal(now.completed, 2);
});

test('every room member appears, including large-room zero-star players, waiting players and an unplaced watcher', () => {
  const room = makeRoom(Array.from({ length: 300 }, (_, index) => `Person ${String(index).padStart(3, '0')}`));
  const ranks = ranksFor(room);
  ranks.delete('p299'); // For example, a Bloodmoon spectator who was not dealt a role.
  room.waiting.set('waiting-secret', player('later', 'Late arrival'));
  recordNightResult(room, { ranks });
  const result = publicNightResults(room);
  assert.equal(result.standings.length, 299);
  assert.equal(result.recap.participants.length, 301);
  assert.equal(result.recap.participants.find(row => row.id === 'p298').stars, 0);
  assert.equal(result.recap.participants.find(row => row.id === 'p298').games, 1);
  assert.deepEqual(result.recap.participants.filter(row => ['p299', 'later'].includes(row.id)).map(row => [row.id, row.rank, row.games, row.waiting]), [
    ['later', null, 0, true], ['p299', null, 0, false],
  ]);
  assert.equal(result.results[0].participants.find(row => row.id === 'p299').placing, null);
  assert.equal(result.results[0].participants.some(row => row.id === 'later'), false, 'a waiting player did not play this game');
  const html = gameNightRecapView({ night: result });
  assert.equal((html.match(/class="night-recap-person"/g) ?? []).length, 301, 'the recap never truncates to the leading five');
  assert.match(html, /Person 299/);
  assert.match(html, /Late arrival/);
});

test('overall places compare stars and then wins, with equal totals sharing the same place', () => {
  const room = makeRoom();
  room.night.standings = [
    { ...player('d', 'D'), stars: 2, wins: 1, podiums: 1, games: 1 },
    { ...player('c', 'C'), stars: 3, wins: 0, podiums: 3, games: 9 },
    { ...player('a', 'A'), stars: 3, wins: 1, podiums: 1, games: 1 },
    { ...player('b', 'B'), stars: 3, wins: 0, podiums: 1, games: 2 },
  ];
  const standings = publicNightResults(room).standings;
  assert.deepEqual(standings.map(row => [row.id, row.rank]), [['a', 1], ['b', 2], ['c', 2], ['d', 4]]);
  const html = gameNightRecapView(publicState(room));
  assert.match(html, /Equal stars and wins share a place/);
  assert.equal((html.match(/aria-label="Shared place 2"/g) ?? []).length, 2);
});

test('untimed Hot Potato is a completed practice with no stars, wins, podiums or scored games', () => {
  const room = makeRoom();
  room.mode = 'potato';
  room.potatoSeconds = 0;
  recordNightResult(room, { ranks: ranksFor(room) });
  const result = publicNightResults(room);
  assert.deepEqual(result.standings, []);
  assert.equal(result.completed, 1);
  assert.deepEqual(result.results[0].outcome, { kind: 'unscored', practice: true });
  assert.equal(result.results[0].scored, false);
  assert.deepEqual(result.results[0].winners, []);
  assert.ok(result.recap.participants.every(row => row.stars === 0 && row.wins === 0 && row.games === 0 && row.rank === null));
  assert.match(gameNightRecapView({ night: result }), /Practice · no stars awarded/);
});

test('being caught in a two-player Hot Potato still awards zero despite a second placing', () => {
  const room = makeRoom(['Ada', 'Bo']);
  room.mode = 'potato';
  room.potatoSeconds = 60;
  recordNightResult(room, { ranks: new Map([['p0', 2], ['p1', 1]]), caughtId: 'p0' });
  const result = publicNightResults(room);
  const caught = result.standings.find(row => row.id === 'p0');
  assert.equal(caught.stars, 0);
  assert.equal(caught.wins, 0);
  assert.equal(caught.podiums, 0);
  assert.equal(caught.games, 1);
  assert.deepEqual(result.results[0].winners, ['p1']);
});

test('team and faction outcomes retain the factual grouping instead of mislabeling every group victory as a tie', () => {
  for (const outcome of [
    { kind: 'team', names: ['Moon Team'] },
    { kind: 'shared-team', names: Array.from({ length: 8 }, (_, index) => `Team ${index + 1}`) },
    { kind: 'faction', names: ['Village'] },
  ]) {
    const room = makeRoom();
    recordNightResult(room, { ranks: new Map([['p0', 1], ['p1', 1], ['p2', 2]]), outcome });
    const result = publicNightResults(room);
    assert.deepEqual(result.results[0].outcome, outcome);
    assert.deepEqual(result.results[0].winners, ['p0', 'p1']);
    const html = gameNightRecapView({ night: result });
    if (outcome.kind === 'team') assert.match(html, /Moon Team win/);
    if (outcome.kind === 'shared-team') assert.match(html, /Team 8 share victory/);
    if (outcome.kind === 'faction') assert.match(html, /Village win/);
    assert.doesNotMatch(html, /Shared victory/);
  }
});

test('individual winners share victory only when the authoritative rank map shares first place', () => {
  const room = makeRoom();
  recordNightResult(room, { ranks: new Map([['p0', 1], ['p1', 1], ['p2', 3]]) });
  assert.deepEqual(publicNightResults(room).results[0].outcome, { kind: 'shared' });
  room.game++;
  recordNightResult(room, { ranks: ranksFor(room) }); // A race can have equal raw scores and distinct places.
  assert.deepEqual(publicNightResults(room).results[1].outcome, { kind: 'individual' });
  assert.deepEqual(publicNightResults(room).results[1].winners, ['p0']);
});

test('one-group Don’t Look reports playing together while keeping existing shared first-place stars', () => {
  const room = makeRoom(['Ada', 'Bo']);
  room.mode = 'dontlook';
  recordNightResult(room, { ranks: new Map([['p0', 1], ['p1', 1]]), outcome: { kind: 'cooperative' } });
  const result = publicNightResults(room);
  assert.deepEqual(result.results[0].outcome, { kind: 'cooperative' });
  assert.deepEqual(result.results[0].winners, ['p0', 'p1']);
  assert.ok(result.standings.every(row => row.stars === 3 && row.wins === 1));
  const html = gameNightRecapView({ night: result });
  assert.match(html, /Played together/);
  assert.match(html, /First-place stars/);
  assert.doesNotMatch(html, /Shared victory|Winning players/);
});

test('recent history is bounded while completed counts, accumulated awards and historical unscored people remain', () => {
  const room = makeRoom(['Original practice player', 'Bo']);
  room.mode = 'potato';
  room.potatoSeconds = 0;
  recordNightResult(room, { ranks: new Map() });
  room.players.delete('secret-0');
  room.mode = 'classic';
  for (let game = 2; game <= 30; game++) {
    room.game = game;
    recordNightResult(room, { ranks: ranksFor(room) });
  }
  const result = publicNightResults(room);
  assert.equal(result.results.length, nightResultLimit);
  assert.equal(result.results[0].game, 7);
  assert.equal(result.results.at(-1).game, 30);
  assert.equal(result.completed, 30);
  assert.equal(result.recap.historyTruncated, true);
  assert.equal(result.recap.completedIsLowerBound, false);
  assert.equal(result.standings[0].stars, 29 * 3);
  assert.equal(result.recap.participants.find(row => row.id === 'p0').name, 'Original practice player');
  assert.equal(result.recap.participants.find(row => row.id === 'p0').games, 0);
  assert.match(gameNightRecapView({ night: result }), /Showing the latest 24 recorded games/);
});

test('legacy winner-only rows remain readable and never claim a fabricated individual or team tie', () => {
  const room = makeRoom();
  delete room.night.completed;
  room.night.results = [{ game: 1, mode: 'showdown', winners: ['p0', 'p1'] }];
  room.night.lastScoredGame = 1;
  let result = publicNightResults(room);
  assert.equal(result.completed, 1);
  assert.equal(result.recap.completedIsLowerBound, true);
  assert.deepEqual(result.results[0].outcome, { kind: 'recorded' });
  let html = gameNightRecapView({ night: result });
  assert.match(html, /Recorded winners/);
  assert.match(html, /At least 1 completed game/);
  assert.match(html, /Only the winning players were saved/);
  assert.doesNotMatch(html, /Shared victory/);
  room.game = 2;
  recordNightResult(room, { ranks: ranksFor(room) });
  result = publicNightResults(room);
  assert.equal(result.completed, 2);
  assert.equal(result.recap.completedIsLowerBound, true);
  assert.equal(result.results[0].participants, undefined);
  html = gameNightRecapView({ night: result });
  assert.match(html, /completed-game count is a minimum/);
});

test('an older unrecorded practice still establishes an honest minimum completed count', () => {
  const room = makeRoom();
  delete room.night.completed;
  room.night.lastScoredGame = 4;
  assert.equal(publicNightResults(room).completed, 1);
  assert.equal(publicNightResults(room).recap.completedIsLowerBound, true);
  room.game = 5;
  recordNightResult(room, { ranks: ranksFor(room) });
  assert.equal(publicNightResults(room).completed, 2);
});

test('the public projection is a whitelist of awards and identities, never raw game state or arbitrary avatar data', () => {
  const room = makeRoom();
  room.players.get('secret-1').avatar = { data: 'PRIVATE_IMAGE' };
  room.players.get('secret-2').avatar = 'https://example.com/PRIVATE_AVATAR';
  recordNightResult(room, { ranks: ranksFor(room), outcome: { kind: 'faction', names: ['Village', 'Oracle'], role: 'PRIVATE_ROLE' } });
  room.night.settings = { customQuiz: { questions: [{ correct: 'PRIVATE_KEY' }] } };
  room.night.results[0].deck = ['PRIVATE_DECK'];
  room.night.results[0].participants[0].answer = 'PRIVATE_ANSWER';
  room.night.standings[0].key = 'PRIVATE_PLAYER_KEY';
  const result = publicNightResults(room);
  const json = JSON.stringify(result);
  assert.doesNotMatch(json, /PRIVATE_|private-key|secret-|oracle|Oracle|score\"|ballots|answers|roles|customQuiz|deck/);
  assert.equal(result.results[0].participants[0].avatar, '/api/rooms/123456/avatar/p0');
  assert.equal(result.results[0].participants[1].avatar, undefined);
  assert.equal(result.results[0].participants[2].avatar, undefined);
  assert.deepEqual(result.results[0].outcome, { kind: 'faction', names: ['Village'] });
  assert.deepEqual(Object.keys(result).sort(), ['completed', 'recap', 'results', 'standings']);
});

test('the recap escapes names and team labels and leaves its dialog controls to the app', () => {
  const room = makeRoom(['<img src=x onerror=alert(1)>', 'Bo']);
  recordNightResult(room, { ranks: ranksFor(room), outcome: { kind: 'team', names: ['<script>bad()</script>'] } });
  const html = gameNightRecapView(publicState(room));
  assert.doesNotMatch(html, /<img|<script|<dialog|<button/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt; win/);
  assert.match(html, /data-room-avatar="\/api\/rooms\/123456\/avatar\/p0"/);
});

test('a full 300-player, 24-game tied night stays compact on live updates and complete in the requested recap', () => {
  const room = makeRoom(Array.from({ length: 300 }, (_, index) => `Participant number ${index}`));
  // Use the actual token/name scale rather than unusually short fixture IDs.
  room.players = new Map([...room.players].map(([key, value], index) => {
    const id = `012345678901234567890123456789${String(index).padStart(3, '0')}`;
    return [key, { ...value, id, avatar: `/api/rooms/${room.code}/avatar/${id}` }];
  }));
  const ranks = new Map([...room.players.values()].map(person => [person.id, 1]));
  for (let game = 1; game <= 24; game++) {
    room.game = game;
    recordNightResult(room, { ranks });
  }
  const live = projectNightResults(room);
  assert.ok(Buffer.byteLength(JSON.stringify(live)) < 128 * 1024, 'the live night update stays below the stream backpressure threshold');
  assert.equal(live.recap.participantCount, 300);
  assert.equal(live.recap.participants, undefined);
  assert.ok(live.results.every(result => result.participants === undefined && result.winners.length === 12 && result.winnerCount === 300 && result.winnersTruncated));
  const full = publicNightResults(room);
  assert.equal(full.recap.participants.length, 300);
  assert.ok(full.results.every(result => result.participants.length === 300 && result.winners.length === 300));
});
