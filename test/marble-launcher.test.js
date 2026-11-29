import test from 'node:test';
import assert from 'node:assert/strict';
import { modes } from '../public/game-config.js';
import { identities } from '../public/game-identities.js';
import { homeLauncherModes, launcherModes, launcherRoute, launcherTile, launcherPreview, launcherSetupArtwork } from '../public/home-launcher.js';
import { carouselInfo, carouselView, themeHome } from '../public/game-carousel.js';

test('the standalone playtest is discoverable on the home without becoming a room game', () => {
  const home = homeLauncherModes();
  assert.equal(home.filter(([id]) => id === 'marble').length, 1);
  assert.ok(home.slice(0, 4).some(([id]) => id === 'marble'), 'first phone page includes the playtest');
  assert.deepEqual(home.filter(([id]) => id !== 'marble'), modes, 'released games retain their order');
  assert.ok(homeLauncherModes('quiz').some(([id]) => id === 'marble'));
  assert.ok(!homeLauncherModes('party').some(([id]) => id === 'marble'));
  assert.ok(!modes.some(([id]) => id === 'marble'));
  assert.ok(!launcherModes().some(([id]) => id === 'marble'));
  assert.ok(!Object.hasOwn(identities, 'marble'));
  assert.equal(launcherPreview('marble'), '', 'no ordinary room setup for the separate route');
  assert.equal(launcherSetupArtwork('marble'), '');
});

test('Marble home actions navigate to the real playtest instead of requesting a quiz or narrator', () => {
  const entry = homeLauncherModes().find(([id]) => id === 'marble');
  const tile = launcherTile(entry);
  assert.match(tile, /<a class="game-tile"[^>]+href="\/marble-preview\/"/);
  assert.match(tile, /aria-label="Marble Race playtest/);
  assert.match(tile, /--id-cover:url\('\/covers\/marble.webp'\)/);
  assert.match(tile, /--id-display:'Marble Display'/);
  assert.doesNotMatch(tile, /data-action="(?:party|preview-mode)"|\/covers\/classic|tile-strap/);
  assert.equal(launcherRoute('marble'), '/marble-preview/');
  assert.equal(launcherRoute('classic'), undefined);
  const info = carouselInfo(entry, true);
  assert.match(info, /data-launcher-route href="\/marble-preview\/"/);
  assert.match(info, /href="\/marble-preview\/room.html"/);
  assert.doesNotMatch(info, /data-action="(?:party|preview-mode|carousel-voice)"|Read aloud|Recorded announcer/);
});

test('the Marble shelf applies its own presentation identity with one current card', () => {
  const list = homeLauncherModes();
  const html = carouselView(list, list.findIndex(([id]) => id === 'marble'), false);
  assert.equal(html.match(/class="carousel-card"/g).length, modes.length + 1);
  assert.equal(html.match(/aria-current="true"/g).length, 1);
  assert.match(html, /data-mode="marble"[^>]+aria-current="true"/);
  const attributes = {};
  const shell = {dataset:{}, setAttribute:(name, value) => { attributes[name] = value; }};
  // The Marble card itself carries Marble's identity...
  assert.match(html, /data-mode="marble"[^>]+style="[^"]*--id-bg2:#082f35/);
  assert.match(html, /data-mode="marble"[^>]+style="[^"]*--id-display:'Marble Display'/);
  // ...while the home screen behind the shelf keeps the Jambaloop look for every game (owner, 29 November 2026).
  themeHome(shell, 'marble');
  assert.equal(shell.dataset.carouselScheme, 'dark');
  const marbleLook = attributes.style;
  assert.doesNotMatch(marbleLook, /Marble Display|082f35|Show Classic|covers\//);
  themeHome(shell, 'cards');
  assert.equal(shell.dataset.carouselScheme, 'dark', 'a paper show no longer switches the home backdrop');
  assert.equal(attributes.style, marbleLook, 'the same home look for every game');
});
