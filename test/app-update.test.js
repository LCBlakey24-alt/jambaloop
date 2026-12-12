// An installed or long-open Jambaloop must never mix old game files with a new server, must never serve
// a room, its private state or its live stream from a cache, and must say plainly when it is offline.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { buildWatcher, connectionMessage, noteBuild } from '../public/app-build.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function memoryStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), values };
}

test('a new server build reloads the page once to fetch matching game files', () => {
  const storage = memoryStorage();
  let reloads = 0;
  const seen = buildWatcher({ storage, reload: () => reloads++ });
  assert.equal(seen(''), false, 'a response without a build is ignored');
  assert.equal(seen('build-a'), false, 'the first build is the one this page loaded with');
  assert.equal(seen('build-a'), false);
  assert.equal(seen('build-b'), true, 'a redeployed server reloads the page');
  assert.equal(reloads, 1);
  // After the reload this page is new; a fresh watcher meets build-b first and does nothing.
  const afterReload = buildWatcher({ storage, reload: () => reloads++ });
  assert.equal(afterReload('build-b'), false);
  assert.equal(afterReload('build-b'), false);
  assert.equal(reloads, 1);
});

test('two servers answering in turn during a deploy cannot keep a phone reloading', () => {
  const storage = memoryStorage();
  let reloads = 0;
  // Each reload starts a new page with a new watcher; it first meets whichever server answered.
  let builds = ['old', 'new', 'old', 'new', 'old', 'new', 'other', 'old', 'new', 'third', 'fourth'];
  let page = buildWatcher({ storage, reload: () => reloads++, limit: 3 });
  for (const build of builds) {
    if (page(build)) page = buildWatcher({ storage, reload: () => reloads++, limit: 3 });
  }
  assert.ok(reloads <= 3, `at most three reloads in a tab's session (${reloads})`);
  // A build this tab already reloaded for never reloads it again.
  builds = JSON.parse(storage.getItem('jambaloop-build-reloads'));
  assert.equal(new Set(builds).size, builds.length);
});

test('without session storage nothing reloads, because the limit could not be kept', () => {
  let reloads = 0;
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const seen = buildWatcher({ storage: broken, reload: () => reloads++ });
  seen('one');
  assert.equal(seen('two'), false);
  const full = { getItem: () => null, setItem() { throw new Error('quota'); } };
  const other = buildWatcher({ storage: full, reload: () => reloads++ });
  other('one');
  assert.equal(other('two'), false);
  assert.equal(reloads, 0);
});

test('the build is read from the room API response header', () => {
  const builds = [];
  noteBuild(build => builds.push(build), { headers: new Headers({ 'X-Jambaloop-Build': 'abc123' }) });
  noteBuild(build => builds.push(build), { headers: new Headers() });
  noteBuild(build => builds.push(build), undefined);
  assert.deepEqual(builds, ['abc123', '', '']);
  const app = read('public/app.js');
  assert.match(app, /fetch\('\/api\/rooms' \+ path,[^\n]*\n\s+noteBuild\(watchBuild, response\);/, 'every room API call notes the build');
  assert.match(app, /fetch\('\/api\/rooms\/' \+ current\.code \+ '\/live',[\s\S]{0,120}?\}\);\n\s+noteBuild\(watchBuild, response\);/, 'the live stream notes it too');
});

test('the room strip says plainly when the phone is offline, without suggesting games work offline', () => {
  assert.match(connectionMessage(false), /No connection\. Games are live/);
  assert.equal(connectionMessage(true), 'Reconnecting to this room…');
  assert.equal(connectionMessage(undefined), 'Reconnecting to this room…');
  const offline = read('public/offline.html');
  assert.match(offline, /Games are played live, so nothing works offline/);
  assert.match(offline, /the game server may be restarting/);
  // The quiet retry reloads only once the server has answered.
  assert.match(offline, /if \(response\.ok\) return location\.reload\(\);/);
  assert.match(offline, /wait = Math\.min\(wait \* 1\.5, 30000\)/, 'it backs off instead of hammering the server');
});

/** Run public/sw.js against stand-ins for the service worker globals. */
function serviceWorker({ network }) {
  const listeners = {};
  const stores = new Map([['jambaloop-offline-v2', new Map()], ['someone-elses-cache', new Map()]]);
  const caches = {
    open: async name => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return { addAll: async urls => urls.forEach(url => store.set(url, 'stored ' + url)) };
    },
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    match: async url => [...stores.values()].find(store => store.has(url))?.get(url),
  };
  const self = {
    addEventListener: (type, listener) => { listeners[type] = listener; },
    skipWaiting: async () => {}, clients: { claim: async () => {} },
  };
  vm.runInNewContext(read('public/sw.js'), { self, caches, fetch: network, Response: { error: () => 'network error' } });
  const run = async (type, event = {}) => {
    let waited, responded;
    listeners[type]({ ...event, waitUntil: promise => { waited = promise; }, respondWith: promise => { responded = promise; } });
    await waited;
    return responded && await responded;
  };
  return { run, stores };
}

test('the service worker stores only the offline page and never answers for the room API, live updates or game files', async () => {
  const fetched = [];
  let online = true;
  const sw = serviceWorker({ network: async request => {
    fetched.push(request.url);
    if (!online) throw new TypeError('offline');
    return 'network ' + request.url;
  } });
  await sw.run('install');
  await sw.run('activate');
  assert.deepEqual([...sw.stores.keys()].sort(), ['jambaloop-offline-v3', 'someone-elses-cache'], 'an old Jambaloop cache is removed; others are left alone');
  assert.deepEqual([...sw.stores.get('jambaloop-offline-v3').keys()].sort(), ['/branding/jambaloop-logo-white.webp', '/offline.html']);
  // The room API (with its private per-player state), the live stream, POSTs and game files are not touched.
  for (const request of [
    { url: '/api/rooms/123456', mode: 'cors', method: 'GET' },
    { url: '/api/rooms/123456/live', mode: 'cors', method: 'GET' },
    { url: '/api/rooms/123456/answer', mode: 'cors', method: 'POST' },
    { url: '/app.js', mode: 'cors', method: 'GET' },
    { url: '/style.css', mode: 'no-cors', method: 'GET' },
  ]) assert.equal(await sw.run('fetch', { request }), undefined, `${request.url} goes straight to the network`);
  assert.deepEqual(fetched, [], 'the worker made no request of its own');
  // A page load always comes from the network first; only a failed load shows the offline page.
  const page = { url: '/?join=123456', mode: 'navigate', method: 'GET' };
  assert.equal(await sw.run('fetch', { request: page }), 'network /?join=123456');
  online = false;
  assert.equal(await sw.run('fetch', { request: page }), 'stored /offline.html');
});

test('the server never lets a room response be cached and tells every phone which build answered', async () => {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', RENDER_GIT_COMMIT: '0123456789abcdef0123' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    const [line] = await once(child.stdout, 'data');
    const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
    const made = await fetch(origin + '/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'classic', category: 'mixed', count: 5, seconds: 20 }) });
    assert.equal(made.status, 201);
    assert.equal(made.headers.get('cache-control'), 'no-store');
    assert.equal(made.headers.get('x-jambaloop-build'), '0123456789ab', 'the deployed commit names the build');
    const { code, host } = await made.json();
    const room = await fetch(origin + '/api/rooms/' + code, { headers: { 'x-game-key': host } });
    assert.equal(room.headers.get('cache-control'), 'no-store', 'private room state is never cached');
    const missing = await fetch(origin + '/api/rooms/999999');
    assert.equal(missing.headers.get('cache-control'), 'no-store');
    // Game files are revalidated on every load, so an update is picked up the next time the page opens.
    for (const path of ['/app.js', '/app-build.js', '/index.html', '/']) {
      const response = await fetch(origin + path);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('cache-control') ?? '', /max-age=0|no-cache|no-store/, `${path} is revalidated`);
      assert.ok(response.headers.get('etag') || response.headers.get('last-modified'), `${path} can be revalidated cheaply`);
      await response.arrayBuffer();
    }
    for (const path of ['/sw.js', '/manifest.webmanifest']) assert.equal((await fetch(origin + path)).headers.get('cache-control'), 'no-cache', path);
  } finally { child.kill(); }
});
