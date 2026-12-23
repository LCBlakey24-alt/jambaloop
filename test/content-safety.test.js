import assert from 'node:assert/strict';
import {test} from 'node:test';
import {textSafetyIssue, customQuizSafetyIssue, submitContentReport, resolveContentReport, publicContentSafety,
  contentSafetyDetails, maxOpenReports} from '../content-safety.js';

const room = () => ({host: 'private-host-key', captain: 'private-captain-key', game: 1, index: 0,
  players: new Map([['private-captain-key', {id: 'captain-id', name: 'Captain'}], ['private-player-key', {id: 'player-id', name: 'Player'}]]),
  waiting: new Map(), avatars: new Map()});
const report = {game: 1, target: 'player', playerId: 'player-id', reason: 'bullying'};

test('text baseline rejects strong family language and simple Unicode obfuscation without substring false positives', () => {
  for (const value of ['Scunthorpe', 'therapist', 'assistant', 'Dick Turpin', 'Cockburn', 'A shuffled deck', 'The ship is sinking', 'Café', 'Basketball']) {
    assert.equal(textSafetyIssue(value), undefined, value);
  }
  for (const value of ['fuck', 'SHIT!', 'fúck', 'ｆｕｃｋ', 'sh1t', 'fu\u200bck', 'Hello\u202eWorld']) {
    assert.equal(textSafetyIssue(value)?.code, 'unsafe_text', value);
  }
  assert.equal(textSafetyIssue('shit', {family: false}), undefined);
  assert.equal(textSafetyIssue('motherfucker', {family: false})?.code, 'unsafe_text');
  assert.equal(textSafetyIssue(undefined), undefined, 'field validation still owns missing values');
});

test('every custom quiz text field uses the family baseline', () => {
  const quiz = {title: 'Local places', questions: [{prompt: 'Where is Scunthorpe?', unit: 'miles', options: ['England', 'Wales', 'Scotland', 'Ireland']}]};
  assert.equal(customQuizSafetyIssue(quiz), undefined);
  for (const mutate of [q => q.title = 'shit', q => q.questions[0].prompt = 'fuck', q => q.questions[0].unit = 'cunt', q => q.questions[0].options[0] = 'bullshit']) {
    const changed = structuredClone(quiz); mutate(changed);
    assert.equal(customQuizSafetyIssue(changed)?.code, 'unsafe_text');
  }
});

test('report details stay private and never contain reporter identity, credentials or supplied raw text', () => {
  const current = room();
  assert.equal(submitContentReport(current, 'outsider', report).status, 403);
  assert.equal(contentSafetyDetails(current, 'outsider'), undefined);
  const result = submitContentReport(current, 'private-player-key', {...report, text: 'Do not retain this', reporterId: 'forged'}, 1000);
  assert.equal(result.status, 201);
  const own = publicContentSafety(current, 'private-player-key', {details: true});
  assert.equal(own.ownReports, 1);
  assert.equal(own.reports, undefined);
  assert.equal(own.openReports, undefined);
  const manager = contentSafetyDetails(current, 'private-host-key');
  assert.equal(manager.contentSafety.openReports, 1);
  assert.equal(manager.contentSafety.reports[0].id, result.reportId);
  assert.equal(manager.contentSafety.reports[0].reporterId, undefined);
  assert.doesNotMatch(JSON.stringify(manager), /private-|Do not retain this|forged/);
  assert.doesNotMatch(JSON.stringify(current.contentSafetyState), /private-|Do not retain this|forged/);
  assert.equal(current.contentSafetyState.reports[0].reporterId, 'player-id', 'public member id is retained only internally');
  assert.equal(submitContentReport(current, 'private-player-key', report, 1100).reportId, result.reportId, 'duplicate reports are idempotent');
  assert.equal(current.contentSafetyState.reports.length, 1);
});

test('targets must exist and report actions use the stored target rather than caller overrides', () => {
  const current = room();
  assert.equal(submitContentReport(current, 'private-player-key', {...report, playerId: 'missing'}).status, 400);
  assert.equal(submitContentReport(current, 'private-player-key', {game: 1, target: 'drawing', reason: 'image'}).status, 409);
  assert.equal(submitContentReport(current, 'private-player-key', {game: 1, target: 'custom-quiz', reason: 'language'}).status, 409);
  assert.equal(submitContentReport(current, 'private-player-key', {...report, game: 2}).status, 409);
  const {reportId} = submitContentReport(current, 'private-player-key', report);
  let applied;
  const action = {game: 1, reportId, action: 'remove-player', playerId: 'captain-id'};
  assert.equal(resolveContentReport(current, 'private-player-key', action, data => {applied = data; return true;}).status, 403);
  assert.equal(applied, undefined);
  assert.equal(resolveContentReport(current, 'private-captain-key', action, data => {applied = data; return true;}).status, 204);
  assert.equal(applied.playerId, 'player-id');
  assert.equal(applied.reporterId, undefined);
  assert.equal(publicContentSafety(current, 'private-host-key').openReports, 0);
  assert.equal(resolveContentReport(current, 'private-host-key', action, () => true).status, 409);
});

test('a failed removal leaves its report open and dismissing does not call a removal callback', () => {
  const current = room();
  const {reportId} = submitContentReport(current, 'private-player-key', report);
  const action = {game: 1, reportId, action: 'remove-player'};
  assert.equal(resolveContentReport(current, 'private-host-key', action, () => false).status, 409);
  assert.equal(publicContentSafety(current, 'private-host-key').openReports, 1);
  assert.equal(resolveContentReport(current, 'private-host-key', {...action, action: 'dismiss'}, () => assert.fail()).status, 204);
});

test('per-member rate limit and room queue cap bound report memory without dropping open reports', () => {
  const current = room();
  const reasons = ['language', 'image', 'bullying', 'personal-info', 'other'];
  for (const reason of reasons) assert.equal(submitContentReport(current, 'private-player-key', {...report, reason}, 1000).status, 201);
  assert.equal(submitContentReport(current, 'private-player-key', {game: 1, target: 'room', reason: 'other'}, 1001).status, 429);
  for (let index = 0; index < maxOpenReports - reasons.length; index++) {
    current.players.set('key-' + index, {id: 'id-' + index, name: 'Friend'});
    assert.equal(submitContentReport(current, 'key-' + index, {game: 1, target: 'room', reason: 'other'}, 1000).status, 201);
  }
  assert.equal(current.contentSafetyState.reports.length, maxOpenReports);
  assert.equal(submitContentReport(current, current.host, {game: 1, target: 'room', reason: 'other'}, 1001).status, 429);
});
