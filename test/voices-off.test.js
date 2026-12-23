// Owner, 23 December 2026: "I also want to remove voice overs and explanation videos." One switch, in voices.js, turns
// every voice off. The recordings, scripts and player stay on disk; while it is off nothing speaks, is fetched or is offered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createVoices, voicesOn } from '../public/voices.js';
import * as voices from '../public/voices.js';
import * as narrator from '../public/narrator.js';
import { modes } from '../public/game-config.js';
import { launcherPreview } from '../public/home-launcher.js';
import { carouselInfo } from '../public/game-carousel.js';
import { explainer } from '../public/learning.js';
import { siteGuideView } from '../public/site-guide.js';
import { lobbyView } from '../public/game-views.js';
import { gatherPhone, gatherTv, pickerPhone, pickerTv } from '../public/lobby-picker.js';
import { featureModules } from '../public/view-loader.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const scripts = readdirSync(new URL('../public/', import.meta.url)).filter(name => name.endsWith('.js'));
const code = name => read('public/' + name).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('the voices are off, and every way of asking for one is quiet', async () => {
  assert.equal(voicesOn, false);
  assert.equal(await voices.voicesReady, false);
  const asked = [voices.playScript('react-first-1', [['max', 'Hello.']]), voices.readAloud('A question?'), voices.toggleNarration('classic', 4),
    voices.stopNarration(), voices.stopGameCommentary(), voices.stopReading(), voices.endOutlivedNarration({}), voices.narrationPlaying(), voices.presenterVoice()];
  assert.ok(asked.every(answer => answer === undefined));
  assert.equal(voices.canReadAloud(), false);
  assert.equal(voices.hasRecordedIntro('classic', 4), false, 'so no lobby introduction starts');
  assert.deepEqual([voices.carouselVoiceButton(true), voices.carouselVoiceNote('classic'), voices.previewVoice('classic', 'Classic Quiz')], ['', '', '']);
});

test('off never fetches the player; on hands every call to it, and a failed fetch stays quiet', async () => {
  const load = () => assert.fail('nothing about a voice may be fetched while it is off');
  await createVoices(false, { narrator: load, controls: load }).ready;
  const calls = [], stand = new Proxy({}, { get: (_, name) => name === 'then' ? undefined : (...args) => { calls.push([name, ...args]); return name; } });
  const on = createVoices(true, { narrator: async () => stand, controls: async () => stand });
  assert.equal(on.playScript('early'), undefined, 'a moment before the player arrives is simply quiet');
  assert.equal(await on.ready, true);
  const { ready, ...every } = on;
  for (const [name, ask] of Object.entries(every)) {
    calls.length = 0;
    ask('one', 'two');
    assert.deepEqual(calls, name === 'canReadAloud' ? [[name]] : [[name, 'one', 'two']], name);
  }
  const lost = createVoices(true, { narrator: async () => { throw new Error('offline'); }, controls: async () => stand });
  assert.equal(await lost.ready, false);
  assert.equal(lost.playScript('late'), undefined);
  // The stand-ins and the real player have the same names, so switching over cannot miss one.
  for (const name of Object.keys(every)) if (!/^(carousel|preview)/.test(name)) assert.equal(typeof narrator[name], 'function', name);
});

test('voices.js is the only door to the player, to the device voice and to the recordings', () => {
  const player = ['narrator.js', 'voice-controls.js'];
  // Kept with the recordings, and loaded by nothing the game opens (checked below).
  const archive = ['welcome-show.js', 'guide-show.js', 'game-film.js', 'film-list.js', 'film-picture.js', 'film-picture-manifest.js'];
  // The lists of what was recorded: addresses only, read by the player and the question reader.
  const lists = ['duo-recordings.js', 'debate-recordings.js', 'prompt-recordings.js'];
  for (const name of scripts) {
    if (player.includes(name) || archive.includes(name) || name === 'voices.js') continue;
    const text = code(name);
    assert.doesNotMatch(text, /(from|import\()\s*'\.\/(narrator|voice-controls)\.js'/, name + ' goes through voices.js');
    for (const file of archive) assert.ok(!text.includes(`'./${file}'`), `${name} loads ${file}`);
    if (!lists.includes(name)) assert.doesNotMatch(text, /['"`]\/(audio\/(duo|narrator|prompts|debate)\/|videos\/)[^'"`]*\$\{/, name + ' builds no address of a voice or a film');
  }
  // Turnbuckle Tussle's announcer used the device voice directly. Every use of it now asks the switch first.
  for (const name of scripts.filter(name => !player.includes(name) && !archive.includes(name) && /speechSynthesis\.|new SpeechSynthesisUtterance/.test(code(name)))) {
    assert.ok(['main-event-show.js', 'main-event-view.js'].includes(name), name + ' uses the device voice');
  }
  const ring = code('main-event-show.js');
  assert.match(ring, /if \(!voicesOn \|\| !\('speechSynthesis' in window\)\) return;/);
  assert.match(code('main-event-view.js'), /const announcer = voicesOn && view\?\.announcer;/);
});

test('the TV plans no commentary, moment call, spoken question or introduction', () => {
  const app = code('app.js');
  for (const call of ['raceCommentary(before, after)', 'bloodmoonCommentary(state, next)', 'showCommentary(state, next)']) assert.equal(app.split(call).length, 2, call);
  assert.match(app, /if \(voicesOn\) \{\s+raceCommentary\(before, after\);\s+bloodmoonCommentary\(state, next\);\s+showCommentary\(state, next\);\s+\}/);
  assert.match(app, /function sayReaction\([^\n]+\n\s+if \(!voicesOn \|\|/);
  assert.match(app, /function hostReaction\([^\n]+\n\s+if \(!voicesOn\) return;/);
  assert.match(app, /function prefetchVoice\(\) \{\s+if \(!voicesOn \|\|/, 'the scripts of the calls and the question reader are not fetched');
  assert.match(app, /const enabled = voicesOn && /, 'a saved "read questions" choice reads nothing');
  assert.match(app, /if \(introduce && hasRecordedIntro\(/, 'a game picked from the shelf is not introduced');
  for (const feature of ['host-calls', 'read-aloud']) {
    assert.ok(featureModules[feature], feature);
    for (const at of app.matchAll(new RegExp(`onDemand\\.(prefetch|retry|need)\\('${feature}'\\)`, 'g')))
      assert.ok(app.lastIndexOf('function prefetchVoice()', at.index) > app.lastIndexOf('\nfunction ', at.index - 200) - 1 && at.index - app.lastIndexOf('function prefetchVoice()', at.index) < 300, feature + ' is only fetched there');
  }
});

test('no screen offers a voice, a presenter, subtitles, a guide or a film', () => {
  const offered = /subtitles|voice guide|read aloud|read-aloud|listen to|narrator|presenter|watch the (guide|film)|<video|\/videos\/|data-action="(guide-|welcome-|party-skip|carousel-voice|read-aloud|subtitles|preview-film)/i;
  const helpers = { host: true, escape: String, icons: () => '', modeName: id => modes.find(([key]) => key === id)?.[1] ?? id };
  const base = { code: '123456', game: 1, total: 5, seconds: 30, connected: 3, playerCount: 3, readyCount: 0, isCaptain: true, captainName: 'Ada', players: [], teamPreview: [],
    player: { name: 'Ada', ready: false }, playStyle: 'individual', teamCount: 2, phoneView: 'answers', scoring: { base: 100 }, joinUrl: 'https://example.test/?join=123456', qr: '',
    // What an older room could still carry.
    briefing: 'playing', welcome: 'asking', guides: true };
  assert.doesNotMatch(siteGuideView(), offered);
  assert.doesNotMatch(read('public/index.html'), /subtitles|voice guide|read aloud|<video|\/videos\/|\/audio\//i);
  for (const mode of modes) {
    const [id] = mode;
    for (const [where, html] of Object.entries({ preview: launcherPreview(id), shelf: carouselInfo(mode, true), setup: explainer(id, true),
      tv: lobbyView({ ...base, mode: id }, helpers), phone: lobbyView({ ...base, mode: id }, { ...helpers, host: false }),
      how: lobbyView({ ...base, mode: id }, { ...helpers, host: false, page: 'how' }) })) assert.doesNotMatch(html, offered, `${id} ${where}`);
  }
  const lobby = { ...base, mode: 'classic', picker: { mode: 'classic', version: 0 }, night: { queue: [] } };
  for (const view of [gatherTv, gatherPhone, pickerTv, pickerPhone]) assert.doesNotMatch(view(lobby, helpers), offered, view.name);
  // Each button that did offer one is drawn only while the voices are on.
  const app = code('app.js');
  for (const button of ['data-action="read-aloud"', 'subtitlesButton(']) {
    for (let at = app.indexOf(button); at >= 0; at = app.indexOf(button, at + 1)) {
      const line = app.slice(app.lastIndexOf('\n', at) + 1, app.indexOf('\n', at));
      assert.match(line, /voicesOn( &&|\s*\?)/, button);
    }
  }
  assert.match(app, /voicesOn \? box\('meAnnouncer'/);
  // Nothing is in the page's or the service worker's downloads either.
  assert.doesNotMatch(read('public/sw.js'), /\/audio\/|\/videos\//);
});

test('the recordings, films, scripts and lists are all still on disk', () => {
  for (const folder of ['audio/duo', 'audio/narrator', 'audio/prompts', 'audio/debate']) {
    assert.ok(readdirSync(new URL(`../public/${folder}/`, import.meta.url)).some(name => name.endsWith('.mp3')), folder);
  }
  for (const name of ['narrator.js', 'duo-scripts.js', 'duo-intros.js', 'duo-recordings.js', 'guide-scripts.js', 'guide-show.js', 'welcome-show.js', 'game-film.js', 'film-list.js',
    'film-picture-manifest.js', 'narration-scripts.js', 'prompt-recordings.js', 'debate-recordings.js', 'outdated-recordings.js', 'showdown-calls.js'])
    assert.ok(existsSync(new URL('../public/' + name, import.meta.url)), name);
  assert.ok(existsSync(new URL('../public/videos/game-night-trailer.mp4', import.meta.url)) && existsSync(new URL('../public/videos/welcome.mp4', import.meta.url)));
});
