// Faster loading, 6 December 2026 (docs/FASTER_LOADING_2026-12-06.md): versioned static files with a year's
// cache life, one joined stylesheet, an import map, and display faces loaded only for the games on show.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import express from 'express';
import {createStaticAssets, IMMUTABLE, joinableCss, moduleImports, PAGE, REVALIDATE, STYLES_PATH} from '../static-assets.js';
import {assetUrl, resetAssetUrls} from '../public/asset-url.js';
import {carouselView, CAROUSEL_REACH} from '../public/game-carousel.js';
import {modes} from '../public/game-config.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

// A small site: a page with two stylesheets and two module scripts, a font, pictures and a sound.
function site(t, {sheets = {'/a.css': 'body{font-family:F}\n@font-face{font-family:F;src:url(/fonts/f.woff2)}', '/b.css': '.x{background:url("pics/p.webp")}'}} = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'jambaloop-assets-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const write = (file, body) => { mkdirSync(path.dirname(path.join(root, file)), {recursive: true}); writeFileSync(path.join(root, file), body); };
  write('index.html', `<!doctype html><html><head>
<link rel="icon" href="/icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" as="image" href="/pics/p.webp">
<link rel="modulepreload" href="/early.js">
<script type="module" src="/main.js"></script>
${Object.keys(sheets).map(sheet => `<link rel="stylesheet" href="${sheet}">`).join('\n')}
</head><body><img src="/pics/p.webp" alt=""></body></html>`);
  for (const [sheet, body] of Object.entries(sheets)) write(sheet.slice(1), body);
  write('main.js', "import {early} from './early.js';\nimport './lib/deep.js';\nexport const later = () => import('./later.js');\n");
  write('early.js', 'export const early = 1;\n');
  write('lib/deep.js', "import '../early.js';\n");
  write('later.js', 'export default 2;\n');
  write('sw.js', '// worker\n');
  write('manifest.webmanifest', '{}');
  write('icon.png', 'png');
  write('fonts/f.woff2', 'font-bytes');
  write('pics/p.webp', 'picture-bytes');
  write('audio/duo/line.mp3', 'take-one');
  const assets = createStaticAssets({mounts: [{prefix: '/', dir: root}], fontPreloads: ['/fonts/f.woff2'], recheckMs: 0, background: false});
  const app = express();
  app.use(assets.middleware);
  app.use(['/sw.js', '/manifest.webmanifest'], (_req, res, next) => { res.set('Cache-Control', 'no-cache'); next(); });
  app.use(express.static(root));
  const server = app.listen(0);
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = async () => (await fetch(origin + '/')).text();
  const importMap = async () => JSON.parse((await page()).match(/<script type="importmap">(.*?)<\/script>/)[1]).imports;
  const table = async () => JSON.parse((await page()).match(/<script type="application\/json" id="asset-versions">(.*?)<\/script>/)[1]);
  // Writes keep the same size in some checks, so the time is moved on to make the change visible to stat.
  const change = (file, body) => { write(file, body); const later = new Date(Date.now() + 5000); utimesSync(path.join(root, file), later, later); };
  return {root, assets, origin, page, importMap, table, write, change};
}

const cacheOf = async (origin, address) => (await fetch(origin + address)).headers.get('cache-control');

test('the page is never cached; a file named with its current version is cached for a year; plain and stale addresses are revalidated', async t => {
  const {origin, importMap} = site(t);
  const response = await fetch(origin + '/');
  assert.equal(response.headers.get('cache-control'), PAGE);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal((await fetch(origin + '/index.html')).headers.get('cache-control'), PAGE, 'the page at its own address too');
  const main = (await importMap())['/main.js'];
  assert.match(main, /^\/main\.js\?v=[\w-]{12}$/);
  assert.equal(await cacheOf(origin, main), IMMUTABLE);
  assert.equal(await cacheOf(origin, '/main.js'), REVALIDATE, 'a plain address is checked every time, as before');
  assert.equal(await cacheOf(origin, '/main.js?v=old'), REVALIDATE, 'an old page asking for an old version never caches today\'s file under it');
  assert.equal(await cacheOf(origin, '/sw.js?v=x'), 'no-cache', 'the service worker is always checked for updates');
  // A conditional request for the page gets a 304 when nothing changed. (fetch adds 'Cache-Control: no-cache' to a
  // conditional request unless told otherwise, which would rightly force a full reply; a browser revalidates with max-age=0.)
  const etag = response.headers.get('etag');
  assert.ok(etag);
  assert.equal((await fetch(origin + '/', {headers: {'if-none-match': etag, 'cache-control': 'max-age=0'}})).status, 304);
});

test('a file\'s address changes when its bytes change: scripts, stylesheets, the fonts they name, and sounds', async t => {
  const {origin, importMap, page, table, change, assets} = site(t);
  const before = await importMap();
  change('early.js', 'export const early = 22;\n');
  const after = await importMap();
  assert.notEqual(after['/early.js'], before['/early.js']);
  assert.equal(after['/main.js'], before['/main.js'], 'only the changed file gets a new address');
  assert.equal(await cacheOf(origin, before['/early.js']), REVALIDATE, 'the old address is no longer cached for a year');
  assert.equal(await cacheOf(origin, after['/early.js']), IMMUTABLE);

  const styles = async () => (await page()).match(/href="(\/index-styles\.css\?v=[^"]+)"/)[1];
  const fontIn = async () => (await (await fetch(origin + await styles())).text()).match(/url\('(\/fonts\/f\.woff2\?v=[^']+)'\)/)[1];
  const stylesBefore = await styles(), fontBefore = await fontIn();
  change('fonts/f.woff2', 'font-bytes-2');
  assert.notEqual(await fontIn(), fontBefore, 'a changed font gets a new address');
  assert.notEqual(await styles(), stylesBefore, 'and so does the stylesheet that names it');
  assert.equal(await cacheOf(origin, await fontIn()), IMMUTABLE);

  // Audio: the folder version is in the page's table; a new recording changes it (and so the address).
  await assets.hashAllFolders();
  const take = (await table())['/audio/duo/'];
  assert.ok(take, 'the sound folder has a version once hashed');
  assert.equal(await cacheOf(origin, `/audio/duo/line.mp3?v=${take}`), IMMUTABLE);
  change('audio/duo/line.mp3', 'take-two');
  await assets.hashAllFolders();
  const retake = (await table())['/audio/duo/'];
  assert.notEqual(retake, take, 'a new recording gets a new address, so it stays in step with its captions');
  assert.equal(await cacheOf(origin, `/audio/duo/line.mp3?v=${take}`), REVALIDATE);
  assert.equal(await cacheOf(origin, `/audio/duo/line.mp3?v=${retake}`), IMMUTABLE);
});

test('large folders are not versioned until they are hashed, and plain addresses still work', async t => {
  const {origin, table} = site(t);
  assert.equal((await table())['/audio/duo/'], undefined, 'no version before the background hashing');
  assert.equal(await cacheOf(origin, '/audio/duo/line.mp3?v=anything'), REVALIDATE);
  assert.equal((await fetch(origin + '/audio/duo/line.mp3')).status, 200);
});

test('the page\'s stylesheets become one, in order, with every url() absolute and versioned', async t => {
  const {origin, page} = site(t);
  const html = await page();
  assert.equal([...html.matchAll(/rel="stylesheet"/g)].length, 1, 'one stylesheet');
  const address = html.match(/href="(\/index-styles\.css\?v=[^"]+)"/)[1];
  const response = await fetch(origin + address);
  assert.equal(response.headers.get('cache-control'), IMMUTABLE);
  assert.match(response.headers.get('content-type'), /text\/css/);
  const css = await response.text();
  assert.ok(css.indexOf('/* /a.css */') < css.indexOf('/* /b.css */'), 'the cascade order is kept');
  assert.match(css, /url\('\/fonts\/f\.woff2\?v=[\w-]{12}'\)/);
  assert.match(css, /url\('\/pics\/p\.webp\?v=[\w-]{12}'\)/, 'a relative address is made absolute before joining');
  assert.equal(await cacheOf(origin, STYLES_PATH), REVALIDATE, 'the joined stylesheet without a version is revalidated');
  // Each stylesheet on its own is still served (and versioned inside).
  assert.match(await (await fetch(origin + '/b.css')).text(), /url\('\/pics\/p\.webp\?v=/);
});

test('a stylesheet that cannot be joined safely keeps every stylesheet separate (and versioned)', async t => {
  const {page} = site(t, {sheets: {'/a.css': '@import url(/b.css);', '/b.css': '.x{color:red}'}});
  const html = await page();
  assert.equal(html.includes(STYLES_PATH), false);
  assert.match(html, /<link rel="stylesheet" href="\/a\.css\?v=[\w-]{12}">/);
  assert.match(html, /<link rel="stylesheet" href="\/b\.css\?v=[\w-]{12}">/);
  assert.equal(joinableCss('.a{color:red}'), true);
  assert.equal(joinableCss('.a{color:red'), false, 'an unclosed block would swallow the next file');
  assert.equal(joinableCss('.a{content:"}"}'), true, 'a brace in a string is not a block');
  assert.equal(joinableCss('/* open comment'), false);
  assert.equal(joinableCss('@charset "utf-8"; a{}'), false);
});

test('the import map names every module the page can load; modulepreload names the ones it loads at once', async t => {
  const {page, importMap} = site(t);
  const map = await importMap();
  assert.deepEqual(Object.keys(map).sort(), ['/early.js', '/later.js', '/lib/deep.js', '/main.js']);
  const html = await page();
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('rel="modulepreload"'), 'the import map comes before any module');
  assert.match(html, /<link rel="modulepreload" href="\/lib\/deep\.js\?v=/, 'the static graph is announced');
  assert.equal(html.includes('rel="modulepreload" href="/later.js'), false, 'a dynamic import still waits until it is needed');
  assert.match(html, /<script type="module" src="\/main\.js\?v=[\w-]{12}">/);
  assert.match(html, /<link rel="modulepreload" href="\/early\.js\?v=[\w-]{12}">/);
  assert.deepEqual(moduleImports("import a from './a.js';\nexport {b} from \"/b.js\";\nconst c = import('./c.js');"), {fixed: ['./a.js', '/b.js'], loaded: ['./c.js']});
});

test('the manifest and service worker keep fixed addresses; icons, pictures and fonts in the page are versioned', async t => {
  const {page} = site(t);
  const html = await page();
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  assert.match(html, /<link rel="icon" href="\/icon\.png\?v=[\w-]{12}">/, 'the browser tab icon is not asked for again on every visit');
  assert.match(html, /<img src="\/pics\/p\.webp\?v=[\w-]{12}"/);
  assert.match(html, /<link rel="preload" as="image" href="\/pics\/p\.webp\?v=[\w-]{12}">/);
  assert.match(html, /<link rel="preload" as="font" type="font\/woff2" crossorigin href="\/fonts\/f\.woff2\?v=[\w-]{12}">/);
});

test('a script builds the same versioned address as the page, from the page\'s table', () => {
  resetAssetUrls({'/audio/duo/': 'abc123', '/hero.webp': 'h1'});
  try {
    assert.equal(assetUrl('/audio/duo/guide-wheel.mp3'), '/audio/duo/guide-wheel.mp3?v=abc123');
    assert.equal(assetUrl('/hero.webp'), '/hero.webp?v=h1', 'top-level pictures are listed one by one');
    assert.equal(assetUrl('/audio/sfx/x.mp3'), '/audio/sfx/x.mp3', 'a folder without a version keeps the plain address');
    assert.equal(assetUrl('/audio/duo/x.mp3?t=1'), '/audio/duo/x.mp3?t=1', 'an address with a query is left alone');
    assert.equal(assetUrl(null), null);
  } finally {
    resetAssetUrls(undefined);
  }
  // In Node (no page), every address is plain: the recordings' own tests see the files' real paths.
  assert.equal(assetUrl('/audio/duo/guide-wheel.mp3'), '/audio/duo/guide-wheel.mp3');
  resetAssetUrls(undefined);
});

test('every script that plays a recording or film asks for its versioned address', () => {
  for (const [file, pattern] of [
    ['public/narrator.js', /new Audio\(assetUrl\(duoTake\(mode\)\)\)/],
    ['public/narrator.js', /new Audio\(assetUrl\(part\.url\)\)/],
    ['public/narrator.js', /audio\.src = assetUrl\(asset\)/],
    ['public/sfx.js', /fetch\(assetUrl\(`\/audio\/sfx\//],
    ['public/sfx.js', /new Audio\(assetUrl\(`\/audio\/music\//],
    ['public/game-film.js', /<source src="\$\{assetUrl\(`\/videos\/\$\{mode\}\.mp4`\)\}"/],
    ['public/game-film.js', /<track kind="captions" src="\$\{assetUrl\(`\/videos\/\$\{mode\}\.vtt`\)\}"/],
  ]) assert.match(read(file), pattern, file);
});

test('the TV home loads display faces only for the shelf cards in reach', () => {
  const css = read('public/game-identities.css');
  assert.match(css, /html body \.carousel-card\[aria-hidden="true"\] \.tile-art\[data-show\] \.tile-wordmark \{ font-family:var\(--head\),sans-serif !important; \}/);
  // The house face is what the rule falls back to, and every display face swaps in when it arrives.
  for (const face of read('public/fonts.css').match(/@font-face[^}]+/g)) assert.match(face, /font-display: ?swap/);
  // Only the cards within reach of the centre are shown (and so take their faces).
  const list = modes.map(([id, name]) => [id, name]);
  const html = carouselView(list, 0, false);
  const cards = [...html.matchAll(/<button type="button" class="carousel-card"[^>]*>/g)].map(match => match[0]);
  assert.equal(cards.length, list.length);
  const shown = cards.filter(card => !card.includes('aria-hidden="true"'));
  assert.equal(shown.length, CAROUSEL_REACH * 2 + 1, 'the centre card and three on each side');
  // Those faded beyond reach are fully transparent, so their house-face wordmark is never seen.
  assert.match(read('public/game-carousel.css'), /opacity:calc\(1 - var\(--distance\) \* \.3\)/);
});

async function start(t) {
  const server = spawn(process.execPath, ['server.js'], {env: {...process.env, PORT: '0', PUBLIC_URL: '', TRUST_PROXY: ''}, stdio: ['ignore', 'pipe', 'inherit']});
  t.after(() => server.kill());
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  return origin;
}

test('the real site: one stylesheet, versioned scripts and fonts cached for a year, the page and plain files revalidated', async t => {
  const origin = await start(t);
  const home = await fetch(origin + '/');
  assert.equal(home.headers.get('cache-control'), 'no-cache');
  const html = await home.text();
  assert.equal([...html.matchAll(/rel="stylesheet"/g)].length, 1);
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/, 'the installed app keeps its manifest address');
  const imports = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports;
  for (const module of ['/app.js', '/opening-entry.js', '/device.js', '/app-build.js', '/race-3d.js', '/vendor/three.module.js', '/vendor/three.core.js', '/three-addons/GLTFLoader.js']) {
    assert.match(imports[module] ?? '', /\?v=[\w-]{12}$/, module + ' is in the import map');
  }
  assert.match(html, /<script type="module" src="\/app\.js\?v=/);
  // The opening no longer holds back the first paint (13 December 2026): the inline launch splash paints first,
  // and the opening still runs before the app, so it can hold the splash until the app is ready.
  assert.match(html, /<script type="module" src="\/opening-entry\.js\?v=[^"]+"><\/script>[\s\S]*<script type="module" src="\/app\.js\?v=/);
  assert.doesNotMatch(html, /blocking="render"/);
  assert.equal((await fetch(origin + imports['/app.js'])).headers.get('cache-control'), IMMUTABLE);
  assert.equal((await fetch(origin + imports['/vendor/three.module.js'])).headers.get('cache-control'), IMMUTABLE, 'three.js from its own folder too');
  assert.equal((await fetch(origin + '/app.js')).headers.get('cache-control'), REVALIDATE);
  const sheet = html.match(/href="(\/index-styles\.css\?v=[^"]+)"/)[1];
  const css = await (await fetch(origin + sheet)).text();
  const fonts = [...css.matchAll(/url\('(\/fonts\/[a-z0-9-]+\.woff2\?v=[^']+)'\)/g)].map(match => match[1]);
  assert.ok(fonts.length >= 30, 'every face is named with its version');
  assert.equal((await fetch(origin + fonts[0])).headers.get('cache-control'), IMMUTABLE);
  // Every stylesheet the page names on disk is in the joined one, in the same order.
  const sheets = [...read('public/index.html').matchAll(/<link rel="stylesheet" href="(\/[^"]+)">/g)].map(match => match[1]);
  const order = sheets.map(name => css.indexOf(`/* ${name} */`));
  assert.ok(order.every(position => position >= 0), 'every stylesheet is joined');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'in the page\'s order');
});

test('each shipping stylesheet closes its own blocks before the next game begins', () => {
  // Report the offending sheet directly. An open landscape rule in Main Event
  // used to disable bundling for the entire catalogue, including the homepage.
  const sheets = [...read('public/index.html').matchAll(/<link rel="stylesheet" href="(\/[^"]+\.css)">/g)];
  assert.ok(sheets.length);
  for (const [, sheet] of sheets) assert.ok(joinableCss(read('public' + sheet)), sheet + ' cannot join the page bundle');
});
