// Home text audit (12 December 2026, docs/HOME_TEXT_AUDIT_2026-12-12.md): the words that describe each game on
// the home screen, the shelf, Full details, the lobby and the setup dialog must match the current rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categories, modes, playerRange } from '../public/game-config.js';
import { homeLauncherModes, launcherCopy } from '../public/home-launcher.js';
import { carouselInfo, shelfSteps } from '../public/game-carousel.js';
import { explainer } from '../public/learning.js';
import { narration } from '../public/narration-scripts.js';
import { gameGuides } from '../public/guide-scripts.js';
import { duoIntros, spoken } from '../public/duo-intros.js';
import { hasFilm } from '../public/game-media.js';
import { lobbyView } from '../public/game-views.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const visibleText = html => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('Marble Race player text describes the watch-only gravity race: no boosts, jumps, pedals or gates', () => {
  const marble = homeLauncherModes().find(([id]) => id === 'marble');
  const words = [
    marble[2], ...launcherCopy('marble').steps, ...shelfSteps.marble,
    visibleText(carouselInfo(marble, false)),
    visibleText(read('public/marble-preview/index.html')), visibleText(read('public/marble-preview/room.html')),
    // The written How to play guide that replaces the withdrawn film.
    read('public/marble-preview/guide.js').match(/<ol>[\s\S]*?<\/ol>/)[0],
  ].join(' ');
  assert.doesNotMatch(words, /\b(boosts?|jumps?|jumping|pedals?|gold gates?|charges?)\b/i);
  assert.match(words, /gravity/i);
  // The film still describes boosts and jumps, so it is never offered.
  assert.equal(hasFilm('marble'), false);
});

test('the home tabs show the real game and topic counts before the script runs', () => {
  const html = read('public/index.html');
  const games = Number(html.match(/data-tab="games"[^>]*>Games <span>(\d+)<\/span>/)[1]);
  const topics = Number(html.match(/data-tab="topics"[^>]*>Quiz topics <span>(\d+)<\/span>/)[1]);
  assert.equal(games, homeLauncherModes().length, 'every game tile, Marble Race included');
  // The script counts every topic except Mixed Bag.
  assert.equal(topics, categories.length - 1);
});

const numbers = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, sixteen: 16, twenty: 20, thirty: 30 };
const value = word => numbers[word.toLowerCase()] ?? Number(word);
// Recorded audio (the owner's 5 December 2026 Relic Riot re-recording) says "two to twelve players". Since 19 December
// 2026 a big group plays in crews over those twelve seats (docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md), so the room
// takes 2–30. The spoken lines stay matched to the recording until it is re-recorded; every written line must say 2–30.
const recordedSeatLines = new Map([['relicriot', '2–12']]);

test('player limits written into a game\'s descriptions match its configured range', () => {
  const range = /\b(\d+|two|three|four|five)\s*(?:–|-|to)\s*(\d+|eight|twelve|sixteen|twenty|thirty)\s+(players|racers|people)\b/gi;
  for (const [id] of modes) {
    const written = [...launcherCopy(id).steps, visibleText(explainer(id, true))].join(' ');
    const recorded = [
      narration[id] ?? '', ...(gameGuides[id] ?? []).map(line => spoken(line[1])), ...(duoIntros[id] ?? []).map(line => spoken(line[1])),
    ].join(' ');
    for (const [copy, allowed] of [[written, playerRange(id)], [recorded, recordedSeatLines.get(id) ?? playerRange(id)]]) {
      for (const [phrase, low, high] of copy.matchAll(range)) {
        assert.equal(`${value(low)}–${value(high)}`, allowed, `${id}: "${phrase}" disagrees with the configured ${allowed}`);
      }
    }
  }
  // The card tables say their limits outright: a big group plays in crews (19 December 2026).
  assert.equal(playerRange('relicriot'), '2–30');
  assert.equal(playerRange('colourcircuit'), '2–30');
  assert.equal(playerRange('bank'), '2–30');
  assert.equal(playerRange('offer'), '2–30');
});

const escape = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const lobbySummary = state => visibleText(lobbyView({
  code: '123456', game: 1, total: 1, seconds: 0, connected: 4, playerCount: 4, readyCount: 0, isCaptain: true,
  playStyle: 'individual', teamCount: 2, players: [], teamPreview: [], player: { name: 'Ada', ready: false },
  captainName: 'Ada', joinUrl: 'https://example.test/?join=123456', qr: '', ...state,
}, { host: true, page: 'more', escape, icons: () => '', modeName: id => modes.find(([key]) => key === id)[1] })
  .match(/<div class="lobby-game-copy">([\s\S]*?)<\/div><\/div>/)[1]);

test('the card tables\' lobby says what the table is, not "1 round"', () => {
  const relic = lobbySummary({ mode: 'relicriot', relicBattle: 'ffa' });
  assert.doesNotMatch(relic, /\b1 round\b/);
  assert.match(relic, /Free-for-all · 2–30 players · crews above 12 · twelve characters · private hands/);
  assert.match(lobbySummary({ mode: 'relicriot', relicBattle: 'teams' }), /Heroes v Monsters/);
  const circuit = lobbySummary({ mode: 'colourcircuit' });
  assert.doesNotMatch(circuit, /\b1 round\b/);
  assert.match(circuit, /2–30 players · crews share a hand above 8 · seven cards each/);
});

test('a Hot Potato clock that is not whole minutes reads in seconds', () => {
  assert.match(lobbySummary({ mode: 'potato', total: 1, potatoSeconds: 90 }), /One shared 90-second countdown/);
  assert.match(lobbySummary({ mode: 'potato', total: 3, potatoSeconds: 90 }), /3 potatoes · 90 seconds each/);
  assert.match(lobbySummary({ mode: 'potato', total: 1, potatoSeconds: 120 }), /One shared 2-minute countdown/);
  assert.match(lobbySummary({ mode: 'potato', total: 3, potatoSeconds: 60 }), /3 potatoes · 1 minute each/);
  assert.match(lobbySummary({ mode: 'potato', total: 1, potatoSeconds: 300 }), /One shared 5-minute countdown/);
});

test('the setup dialog gives each game its own note and never mislabels a team game as individual-only', () => {
  const app = read('public/app.js');
  // Sketch Sprint has no cards, punchlines or votes; its note and team help describe drawing and guessing.
  const sketchNote = app.match(/game === 'sketch' \? '(Choose 3, 5 or 7 rounds\. The artist[^']*)'/);
  assert.ok(sketchNote, 'Sketch Sprint has a note of its own');
  assert.doesNotMatch(sketchNote[1], /card|punchline|vote/i);
  assert.ok(app.indexOf("game === 'sketch' ? 'Choose 3, 5 or 7 rounds. The artist") < app.indexOf(": creativeRounds ? 'Choose 3, 5 or 7 rounds. Players select cards"),
    'the Sketch note comes before the shared card/punchline note');
  assert.doesNotMatch(app, /everyone’s live drawings/);
  // Catch Up has sides and Don't Look! has teams, so neither is told it "plays individually".
  assert.doesNotMatch(app, /shared vote or one-holder outcome/);
  for (const game of ['bloodmoon', 'catchup', 'shade', 'dontlook']) assert.match(app, new RegExp(`game === '${game}' \\? '[^']{40,}'`), game + ' has its own note');
  // Spotlight offers one, two or three turns each.
  assert.doesNotMatch(app, /Everyone takes one contestant turn/);
});

test('British spelling in the topic list, and Board Race rolls one die', () => {
  const descriptions = categories.map(row => row[2]).join(' ');
  assert.doesNotMatch(descriptions, /\bMovies?\b/);
  assert.doesNotMatch(descriptions, /, and\b/, 'no Oxford commas');
  const board = modes.find(([id]) => id === 'board')[2] + ' ' + launcherCopy('board').steps.join(' ');
  assert.doesNotMatch(board, /\bdice\b/i);
});
