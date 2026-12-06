// Lazy game views, 6 December 2026 (docs/LAZY_GAME_VIEWS_2026-12-06.md): each game's own view code is fetched only
// when that game is on screen, so the home screen and lobby load far fewer scripts.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import express from 'express';
import {fileURLToPath} from 'node:url';
import {createStaticAssets, moduleImports} from '../static-assets.js';
import {createViewLoader, gameViews, holdingView, modeViews, viewExports, viewImporters} from '../public/view-loader.js';
import {modes} from '../public/game-config.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));

/** A stand-in importer that resolves or rejects when the test says so, counting its calls. */
function deferredImporter() {
  const calls = [];
  const importer = () => new Promise((resolve, reject) => calls.push({resolve, reject}));
  return {importer, calls};
}

test('state for a mode whose view is not loaded starts its import once and asks for a holding frame', async () => {
  const bank = deferredImporter();
  const loader = createViewLoader({'bank-view': bank.importer}, {bank: ['bank-view']});
  assert.equal(loader.need('bank'), false, 'not drawable yet');
  assert.equal(bank.calls.length, 1, 'the import started');
  assert.equal(loader.need('bank'), false);
  loader.prefetch('bank');
  assert.equal(bank.calls.length, 1, 'repeated room updates and a prefetch do not start a second import');
  assert.equal(loader.status('bank'), 'loading');
  assert.equal(loader.need('classic'), true, 'a mode with no lazy view draws at once');
  assert.equal(loader.need('lobby-only-mode'), true);
});

test('when the module arrives the screen is told, and the next draw uses it', async () => {
  const bank = deferredImporter();
  const loader = createViewLoader({'bank-view': bank.importer}, {bank: ['bank-view']});
  const events = [];
  // What app.js does: draw the latest state again in place of the holding frame.
  let drawn = loader.need('bank') ? 'game' : 'holding';
  loader.onChange(event => { events.push(event); drawn = loader.need('bank') ? 'game' : 'holding'; });
  assert.equal(drawn, 'holding');
  const module = {bankView: () => '<section class="bank-stage"></section>'};
  bank.calls[0].resolve(module);
  await tick();
  assert.deepEqual(events, [{key: 'bank-view', ok: true}]);
  assert.equal(drawn, 'game', 're-rendered after load');
  assert.equal(loader.module('bank-view'), module);
  assert.equal(loader.status('bank'), 'ready');
});

test('a mode with two modules is drawn only once both are here', async () => {
  const view = deferredImporter(), track = deferredImporter();
  const loader = createViewLoader({'quiz-race-view': view.importer, 'quiz-race-track': track.importer}, {quizrace: ['quiz-race-view', 'quiz-race-track']});
  assert.equal(loader.need('quizrace'), false);
  view.calls[0].resolve({});
  await tick();
  assert.equal(loader.need('quizrace'), false, 'still waiting for the track');
  track.calls[0].resolve({});
  await tick();
  assert.equal(loader.need('quizrace'), true);
});

test('a failed import shows a retry message, is not retried in a loop, and Try again imports afresh', async () => {
  const bank = deferredImporter();
  const retries = [];
  const loader = createViewLoader({'bank-view': bank.importer}, {bank: ['bank-view']}, {
    retryImport: (key, attempt) => { retries.push([key, attempt]); return bank.importer(); },
  });
  const events = [];
  loader.onChange(event => events.push(event.ok));
  loader.prefetch('bank');
  bank.calls[0].reject(new TypeError('Failed to fetch dynamically imported module'));
  await tick();
  assert.deepEqual(events, [false], 'the screen is told, so it can replace a blank frame with the message');
  assert.equal(loader.status('bank'), 'failed');
  assert.deepEqual(loader.failedModes(), ['bank']);
  assert.equal(loader.need('bank'), false);
  assert.equal(bank.calls.length, 1, 'drawing again does not hammer a dead connection');
  const retry = loader.retry('bank');
  assert.equal(loader.status('bank'), 'loading');
  assert.deepEqual(retries, [['bank-view', 1]]);
  bank.calls[1].reject(new TypeError('still offline'));
  await assert.rejects(retry);
  assert.equal(loader.status('bank'), 'failed');
  const again = loader.retry('bank');
  assert.deepEqual(retries, [['bank-view', 1], ['bank-view', 2]], 'each retry counts its attempt');
  bank.calls[2].resolve({bankView: () => ''});
  await again;
  assert.equal(loader.need('bank'), true);
  assert.deepEqual(loader.failedModes(), []);
  assert.deepEqual(events, [false, false, true]);
});

test('a module that does not match the page (a newer file after a deploy) counts as failed, not loaded', async () => {
  const loader = createViewLoader({'bank-view': async () => ({bankView() {}})}, {bank: ['bank-view']}, {exportsFor: {'bank-view': ['bankView', 'animateBankChange']}});
  await assert.rejects(loader.retry('bank'), /does not match this page \(no animateBankChange\)/);
  assert.equal(loader.status('bank'), 'failed');
  assert.equal(loader.module('bank-view'), undefined);
});

test('a prefetch that fails never throws or leaves an unhandled rejection', async t => {
  const unhandled = [];
  const listener = reason => unhandled.push(reason);
  process.on('unhandledRejection', listener);
  t.after(() => process.off('unhandledRejection', listener));
  const loader = createViewLoader({'bank-view': () => Promise.reject(new Error('offline'))}, {bank: ['bank-view']});
  loader.prefetch('bank');
  assert.equal(loader.need('bank'), false);
  await tick(); await tick();
  assert.deepEqual(unhandled, []);
  assert.equal(loader.status('bank'), 'failed');
});

test('the holding frame names only the game; the failed frame offers Try again and Reload', () => {
  const loading = holdingView({name: 'Bank'});
  assert.match(loading, /role="status"/);
  assert.match(loading, /data-view-holding="loading"/);
  assert.match(loading, /<h1>Bank<\/h1>/);
  assert.doesNotMatch(loading, /data-action=/, 'nothing to press while it loads');
  const failed = holdingView({name: 'Bank', failed: true});
  assert.match(failed, /role="alert"/);
  assert.match(failed, /data-action="view-retry"/);
  assert.match(failed, /data-action="view-reload"/);
  assert.match(holdingView({name: '<b>'}), /&#60;b&#62;/, 'the name is escaped');
});

test('partyView draws a neutral frame until the game view arrives, then the game', async () => {
  // Runs before anything in this file loads the real views.
  const {partyView} = await import('../public/party-views.js');
  const state = {mode: 'bluff', phase: 'party-write', index: 0, total: 3, playStyle: 'individual', teams: [], players: [],
    party: {prompt: 'SECRET PROMPT', truth: 'SECRET TRUTH', wrote: false}};
  const options = {host: false, canControl: false, escape: String, icons: () => '', reply: ''};
  const html = partyView(state, options);
  assert.match(html, /data-view-holding="loading"/);
  assert.match(html, /Spot the Bluff/);
  assert.doesNotMatch(html, /SECRET/, 'no prompt, answer or player text while it loads');
  assert.equal(gameViews.status('bluff'), 'loading', 'drawing the state started the import');
  await gameViews.retry('bluff');
  const drawn = partyView(state, options);
  assert.doesNotMatch(drawn, /data-view-holding/);
  assert.match(drawn, /SECRET PROMPT/);
});

test('every lazy module exists, every listed mode is a real game, and each module has the exports the screen calls', async () => {
  const ids = new Set(modes.map(([id]) => id));
  for (const [mode, keys] of Object.entries(modeViews)) {
    assert.ok(ids.has(mode), mode + ' is a real mode');
    for (const key of keys) assert.ok(viewImporters[key], mode + ' names a known module: ' + key);
  }
  const source = read('public/view-loader.js');
  for (const key of Object.keys(viewImporters)) {
    assert.ok(existsSync(new URL(`../public/${key}.js`, import.meta.url)), key + '.js exists');
    assert.ok(source.includes(`'${key}': () => import('./${key}.js')`), key + ' is imported at a written-out address (the import map is built from it)');
  }
  // Each name the screen and the party dispatcher call through the loader is exported by its module.
  const calls = [...read('public/app.js').matchAll(/viewCall\('([\w-]+)', '(\w+)'\)|gameViews\.module\('([\w-]+)'\)\?\.(\w+)/g),
    ...read('public/party-views.js').matchAll(/lazy\('([\w-]+)', '(\w+)'\)/g)];
  assert.ok(calls.length >= 25);
  await gameViews.loadAll();
  for (const match of calls) {
    const key = match[1] ?? match[3], name = match[2] ?? match[4];
    assert.equal(typeof gameViews.module(key)?.[name], 'function', `${key}.js exports ${name}`);
    assert.ok(viewExports[key]?.includes(name), `${key}: ${name} is checked when the module arrives`);
  }
  assert.deepEqual(Object.keys(viewExports).sort(), Object.keys(viewImporters).sort());
});

test('the home screen and lobby do not load any game view; the import map still versions them', async t => {
  const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
  // The static graph from the entry script, as the browser follows it.
  const eager = new Set();
  const queue = ['app.js'];
  while (queue.length) {
    const file = queue.shift();
    if (eager.has(file)) continue;
    eager.add(file);
    for (const reference of moduleImports(readFileSync(publicDir + file, 'utf8')).fixed) {
      if (reference.startsWith('./')) queue.push(new URL(reference, 'file:///' + file).pathname.slice(1));
    }
  }
  for (const key of Object.keys(viewImporters)) assert.equal(eager.has(key + '.js'), false, key + '.js is not loaded with the home screen');
  // Their own private helpers stay out too.
  for (const helper of ['relic-riot-view.js', 'card-table-moments.js', 'bloodmoon-challenge-view.js', 'shade-grid.js', 'fork-cards.js', 'race-course.js', 'race-symbols.js'])
    assert.equal(eager.has(helper), false, helper + ' is not loaded with the home screen');
  assert.ok(eager.size <= 100, `the home screen loads ${eager.size} modules`);

  const assets = createStaticAssets({mounts: [{prefix: '/', dir: publicDir}], background: false, recheckMs: 0});
  const app = express();
  app.use(assets.middleware);
  const server = app.listen(0);
  t.after(() => server.close());
  const html = await (await fetch(`http://127.0.0.1:${server.address().port}/`)).text();
  const imports = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports;
  const preloaded = new Set([...html.matchAll(/<link rel="modulepreload" href="(\/[^"?]+)/g)].map(match => match[1]));
  for (const key of [...Object.keys(viewImporters), 'relic-riot-view', 'race-course']) {
    assert.match(imports[`/${key}.js`] ?? '', /\?v=[\w-]{12}$/, key + ' resolves to its versioned, year-cached address');
    assert.equal(preloaded.has(`/${key}.js`), false, key + ' is not preloaded');
  }
  assert.ok(preloaded.has('/view-loader.js') && preloaded.has('/party-views.js'));
});

test('the screen waits for a game view before drawing, prefetches the picked game and offers a retry', () => {
  const app = read('public/app.js');
  assert.match(app, /if \(viewMode && !gameViews\.need\(viewMode\)\) return renderHolding\(s\);/);
  assert.match(app, /gameViews\.onChange\(\(\) => \{ if \(holdingShown && session && state\) render\(state\); \}\);/);
  assert.match(app, /if \(s\.phase === 'lobby' && !s\.picker\) gameViews\.prefetch\(s\.mode\);/);
  assert.match(app, /if \(action === 'view-retry'\) return retryGameView\(\);/);
  assert.match(app, /addEventListener\('online', \(\) => \{ if \(holdingShown && state && gameViews\.status\(state\.mode\) === 'failed'\) retryGameView\(\); \}\);/);
  // The holding frame carries nothing from the room's state but the game's name.
  const holding = app.slice(app.indexOf('function renderHolding'), app.indexOf('// A game\'s view code has arrived'));
  assert.doesNotMatch(holding, /s\.(party|bank|cardTable|race|question|player|players|roster)\b/);
});
