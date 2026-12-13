// Privacy, terms and credits pages for the Amazon Appstore submission (docs/appstore/SUBMISSION_PACK_2026-12-13.md).
// The pages must be reachable at clean addresses, linked from Help and the TV's How to play guide, honest about
// what the game does, and the credits page must name every package the server actually installs.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const pages = ['privacy', 'terms', 'licences'];

async function start(t) {
  const server = spawn(process.execPath, ['server.js'], {
    env: {...process.env, PORT: '0', PUBLIC_URL: '', TRUST_PROXY: '', SUPPORT_EMAIL: '', PRIVACY_CONTACT_EMAIL: ''},
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  return origin;
}

test('privacy, terms and licences are served at clean addresses', async t => {
  const origin = await start(t);
  for (const [path, file] of [['/privacy', 'privacy'], ['/terms', 'terms'], ['/licences', 'licences'], ['/licenses', 'licences'], ['/credits', 'licences'], ['/terms.html', 'terms'], ['/licences.html', 'licences']]) {
    const response = await fetch(origin + path);
    const body = await response.text();
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /text\/html/, path);
    assert.equal(body, read(`public/${file}.html`), path + ' serves the page file');
  }
});

test('Help, the home footer, room safety and the TV How to play guide link to the legal pages', () => {
  const support = read('public/support.html');
  for (const page of pages) assert.ok(support.includes(`href="/${page}"`), `support links to /${page}`);
  const guide = read('public/site-guide.js');
  for (const page of ['support', ...pages]) assert.ok(guide.includes(`href="/${page}"`), `How to play links to /${page}`);
  const home = read('public/index.html');
  for (const page of pages) assert.ok(home.includes(`href="/${page}"`), `home footer links to /${page}`);
  assert.ok(read('public/room-safety.js').includes('href="/terms"'), 'room safety links to the terms');
  // Every legal page reaches the other two, Help and the games, so a remote user is never stuck on one.
  for (const page of pages) {
    const html = read(`public/${page}.html`);
    for (const other of ['/', '/support', ...pages.filter(name => name !== page).map(name => '/' + name)]) {
      assert.ok(html.includes(`href="${other}"`), `${page} links to ${other}`);
    }
    assert.ok(html.includes('<script type="module" src="/service-pages.js">'), `${page} uses the TV reading and remote support`);
    assert.match(html, /<html lang="en-GB">/);
  }
});

test('the licences page names every runtime package and every shipped typeface', () => {
  const html = read('public/licences.html');
  const {dependencies} = JSON.parse(read('package.json'));
  for (const name of Object.keys(dependencies)) {
    assert.ok(html.includes(`data-dependency="${name}"`), `${name} from package.json is credited`);
  }
  const lock = JSON.parse(read('package-lock.json'));
  const installed = Object.entries(lock.packages).filter(([path, info]) => path && !info.dev)
    .map(([path]) => path.replace(/^.*node_modules\//, ''));
  assert.ok(installed.length > Object.keys(dependencies).length);
  for (const name of installed) {
    assert.ok(html.includes(`data-dependency="${name}"`) || html.includes(`data-package="${name}"`),
      `${name} from package-lock.json is credited (regenerate the list on the licences page)`);
  }
  for (const file of readdirSync(new URL('../public/fonts/', import.meta.url)).filter(name => name.endsWith('-OFL.txt'))) {
    assert.ok(html.includes(`data-font-licence="${file}"`), `${file} is credited`);
  }
  for (const pack of ['Marble Kit', 'Car Kit', 'Racing Kit', 'Graveyard Kit', 'Train Kit', 'Board Game Icons', 'UI Pack', 'Boardgame Pack', 'jsQR', 'ElevenLabs']) {
    assert.ok(html.includes(pack), `${pack} is credited`);
  }
});

test('every page-local link on the legal pages points at a real file or route', () => {
  const routes = new Set(['/', '/support', '/privacy', '/terms', '/licences']);
  for (const page of [...pages, 'support']) {
    const html = read(`public/${page}.html`);
    for (const [, href] of html.matchAll(/href="(\/[^"#]*)(?:#[^"]*)?"/g)) {
      if (routes.has(href)) continue;
      assert.ok(existsSync(new URL('../public' + href, import.meta.url)), `${page}: ${href} exists`);
    }
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `${page}: #${id} exists`);
  }
});

test('the legal pages state the real data handling and never invent a contact address', () => {
  const privacy = read('public/privacy.html');
  for (const fact of ['Effective 13 December 2026', 'no accounts', 'nickname', 'AES-256-GCM', '20 minutes', 'Render', 'IP address', '[removed]', '18 and over', 'self-declaration', 'local and session storage', 'ico.org.uk']) {
    assert.ok(privacy.toLowerCase().includes(fact.toLowerCase()), `privacy mentions ${fact}`);
  }
  const terms = read('public/terms.html');
  for (const fact of ['Effective 13 December 2026', 'After Hours', '18 or over', 'as it is', 'licences page']) assert.ok(terms.includes(fact), `terms mention ${fact}`);
  // Contact addresses come only from SUPPORT_EMAIL / PRIVACY_CONTACT_EMAIL through /api/public-info.
  for (const page of pages) {
    const html = read(`public/${page}.html`);
    assert.doesNotMatch(html.replace(/<!--[\s\S]*?-->/g, ''), /[\w.+-]+@[\w-]+\.[\w.]+/, `${page} has no hard-coded email address`);
  }
  // Each owner placeholder left on a public page is listed in the submission pack's owner checklist.
  const pack = read('docs/appstore/SUBMISSION_PACK_2026-12-13.md');
  for (const page of [...pages, 'support']) {
    for (const [, name] of read(`public/${page}.html`).matchAll(/data-owner-placeholder="([^"]+)"/g)) {
      assert.ok(pack.includes(`data-owner-placeholder="${name}"`), `${name} is in the owner checklist`);
    }
  }
});
