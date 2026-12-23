import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {releasedGameIds} from '../released-games.js';
import {afterHoursModes, bankJokerCounts, bankTargets, defaultBankJokerCount, defaultBankTarget, maximumPlayers, minimumPlayers, modes, partyModes, questionCounts, supportsScoreCheckpoints} from '../public/game-config.js';
import {capacityLabel, partySettings, queuedGameIssue, queuedSettings} from '../public/game-night.js';
import {validPlayStyle} from '../public/team-play.js';
import {asksFacts} from '../public/content-date.js';
import {homeLauncherModes, launcherCopy, launcherPreview, launcherTile} from '../public/home-launcher.js';
import {carouselInfo, shelfSteps} from '../public/game-carousel.js';
import {explainer, practicePlan, roomAnswerTypes} from '../public/learning.js';
import {filmPlayer, openFilmGuide} from '../public/game-film.js';
import {hasFilm} from '../public/film-list.js';
import {previewVoice} from '../public/voice-controls.js';
import {musicFor, recordedShowIds, titleStingFor} from '../public/game-media.js';
import {gameGuides} from '../public/guide-scripts.js';
import {guideScenes} from '../public/guide-show.js';
import {duoIntros, spoken} from '../public/duo-scripts.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {narration, narratorAsset} from '../public/narration-scripts.js';
import {identityOf} from '../public/game-identities.js';
import {showIdentity} from '../public/show-identity.js';

const root = new URL('../', import.meta.url);
const file = path => readFileSync(new URL(path, root));
const game = modes.find(([id]) => id === 'bank');

test('Bank remains registered alongside the original private-hand card tables and standalone Marble', () => {
  // Pinfall Party, The Night Broker, Tumble Tray and Turnbuckle Tussle (13 December 2026) are the newest tiles, after the card tables.
  assert.deepEqual([...releasedGameIds], [...recordedShowIds, 'bank', 'relicriot', 'colourcircuit', 'strike', 'offer', 'edge', 'slamdeck']);
  assert.deepEqual(modes.map(([id]) => id), [...releasedGameIds]);
  assert.equal(modes.length, releasedGameIds.length);
  const home = homeLauncherModes();
  assert.equal(home.length, releasedGameIds.length + 1);
  assert.equal(home.filter(([id]) => id === 'marble').length, 1);
  assert.equal(home.filter(([id]) => id === 'bank').length, 1);
  assert.deepEqual(home.filter(([id]) => id !== 'marble'), modes);
  assert.ok(homeLauncherModes('party').some(([id]) => id === 'bank'));
  assert.ok(!homeLauncherModes('quiz').some(([id]) => id === 'bank'));
  assert.equal(launcherCopy('bank').kind, 'CARD GAME');
  assert.equal(shelfSteps.bank.length, 3);
  for (const html of [launcherTile(game), launcherPreview('bank'), carouselInfo(game, false)]) {
    assert.match(html, /2–30/);
    assert.doesNotMatch(html, /\/covers\/classic|Show Classic|Recorded announcer/);
  }
  // Max and Poppy's Bank introduction is recorded, so its Listen panel would credit the voice. The voices are off, so no panel shows.
  assert.match(previewVoice('bank', 'Bank'), /Recorded: Max and Poppy[\s\S]*Voice generated with ElevenLabs/);
  assert.doesNotMatch(launcherPreview('bank'), /Recorded|ElevenLabs|narrator/);
});

test('Bank starts one untimed individual card game with explicit target and Joker settings', () => {
  assert.deepEqual(bankTargets, [20, 30, 40]);
  assert.deepEqual(bankJokerCounts, [1, 2]);
  assert.equal(defaultBankTarget, 20);
  assert.equal(defaultBankJokerCount, 2);
  for (const build of [queuedSettings, partySettings]) {
    const settings = build('bank', 'club');
    assert.deepEqual([settings.bankTarget, settings.bankJokerCount, settings.count, settings.seconds, settings.autoReveal, settings.playStyle], [20, 2, 1, 0, false, 'individual']);
    assert.deepEqual(roomAnswerTypes(settings), []);
    assert.equal(practicePlan(settings), undefined, 'Bank never offers quiz-answer practice');
  }
  assert.deepEqual(questionCounts('bank', 'choice', 'mixed'), [1]);
  // Big groups (19 December 2026): up to 12 have a seat each; 13–30 play in crews.
  assert.deepEqual([minimumPlayers('bank'), maximumPlayers('bank')], [2, 30]);
  assert.equal(validPlayStyle('bank', 'teams'), false);
  assert.equal(validPlayStyle('bank', 'individual'), true);
  assert.equal(capacityLabel('bank'), '2–30 players');
  assert.match(queuedGameIssue('bank', 1), /Needs 2/);
  for (const count of [2, 12, 13, 30]) assert.equal(queuedGameIssue('bank', count), '');
  assert.match(queuedGameIssue('bank', 31), /Up to 30/);
  assert.equal(supportsScoreCheckpoints('bank'), false);
  assert.equal(afterHoursModes.includes('bank'), false);
  assert.equal(partyModes.includes('bank'), true);
  assert.equal(asksFacts('bank'), false);
});

test('Bank teaches its exact card rules and keeps its captioned film on disk', () => {
  const html = explainer('bank', true);
  assert.match(html, /card game with no questions/);
  assert.match(html, /Starter and replacement earn zero/);
  assert.match(html, /equal pair.*run.*saved bank stays/);
  assert.match(html, /Joker wipes both/);
  assert.match(html, /15, 25 or 35.*20, 30 or 40/);
  assert.match(html, /wins immediately/);
  assert.doesNotMatch(html, /\/videos\/|<video/, 'How to play is the written rules alone');
  assert.equal(hasFilm('bank'), true);
  assert.match(filmPlayer('bank', 'Bank'), /bank\.vtt/);
  const fallback = {close() {}};
  let calls = 0;
  assert.equal(openFilmGuide(null, 'missing-game', 'Unknown', {onFallback() {calls++; return fallback;}}), fallback);
  assert.equal(calls, 1, 'unpublished media goes directly to the illustrated guide without touching the DOM');
  assert.equal(narratorAsset('bank'), null);
  // Recorded on 1 December 2026: one caption timing per scripted line.
  assert.equal(duoRecordings.bank?.length, duoIntros.bank.length);
  assert.equal(duoRecordings['guide-bank']?.length, gameGuides.bank.length);
  assert.ok(existsSync(new URL('public/audio/duo/bank.mp3', root)) && existsSync(new URL('public/audio/duo/guide-bank.mp3', root)));
  assert.equal(narration.bank, duoIntros.bank.map(([, text]) => spoken(text)).join(' '), 'readable intro matches device speech exactly');
  for (const [, , scene] of gameGuides.bank) assert.ok(guideScenes.includes(scene), scene);
  // Bank's own late-night theme and title sting (ElevenLabs Music and Sound Effects, 1 December 2026).
  assert.equal(musicFor('bank'), 'game-bank');
  assert.ok(existsSync(new URL('public/audio/music/game-bank.mp3', root)));
  assert.equal(titleStingFor('bank'), 'sting-bank');
  assert.ok(existsSync(new URL('public/audio/sfx/sting-bank.mp3', root)));
  assert.equal(hasFilm('__proto__'), false);
  assert.equal(musicFor('__proto__'), 'lobby');
  assert.equal(titleStingFor('__proto__'), null);
});

test('Bank promotes the prepared original artwork and all 55 exact cards without altering ranks or suits', () => {
  const copies = [
    ['art/cover.webp', 'public/covers/bank.webp'],
    ['art/cover-small.webp', 'public/covers/bank-small.webp'],
    ['art/stage.webp', 'public/live-art/bank-set.webp'],
    ['art/phone.webp', 'public/live-art/phone/bank.webp'],
  ];
  for (const [prepared, published] of copies) assert.deepEqual(file('prototypes/bank/' + prepared), file(published), published);
  assert.ok(file('public/live-art/phone/bank.webp').length <= 40 * 1024);
  const manifest = JSON.parse(file('public/bank/card-manifest.json'));
  assert.equal(manifest.cards.length, 55);
  for (const card of manifest.cards) {
    assert.equal(card.file, 'cards/' + card.id + '.svg');
    assert.equal(createHash('sha256').update(file('public/bank/' + card.file)).digest('hex'), card.sha256, card.id);
  }
  assert.equal(identityOf('bank').display, 'Show Bank');
  assert.equal(showIdentity('bank').studio, 'THE MIDNIGHT CARD ROOM');
  assert.equal(showIdentity('bank').finale, 'THE WINNING HAND');
});
