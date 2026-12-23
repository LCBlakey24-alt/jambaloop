import test from 'node:test';
import assert from 'node:assert/strict';
import { modes, marbleRaceCapacity } from '../public/game-config.js';
import { marbles } from '../public/marble-preview/layout.js';
import { identities } from '../public/game-identities.js';
import { homeLauncherModes, launcherModes, launcherRoute, launcherTile, launcherPreview, launcherSetupArtwork } from '../public/home-launcher.js';
import { carouselInfo, carouselView, themeHome } from '../public/game-carousel.js';
import { pickerPhone, pickerTv } from '../public/lobby-picker.js';

test('Marble is discoverable on the home without pretending to be an ordinary scored room mode', () => {
  const home = homeLauncherModes();
  assert.equal(home.filter(([id]) => id === 'marble').length, 1);
  assert.ok(home.slice(0, 4).some(([id]) => id === 'marble'), 'first phone page includes Marble');
  assert.deepEqual(home.filter(([id]) => id !== 'marble'), modes, 'released games retain their order');
  assert.ok(homeLauncherModes('quiz').some(([id]) => id === 'marble'));
  assert.ok(!homeLauncherModes('party').some(([id]) => id === 'marble'));
  assert.ok(!modes.some(([id]) => id === 'marble'));
  assert.ok(!launcherModes().some(([id]) => id === 'marble'));
  assert.ok(!Object.hasOwn(identities, 'marble'));
  assert.equal(launcherPreview('marble'), '', 'no ordinary room setup for the separate route');
  assert.equal(launcherSetupArtwork('marble'), '');
});

test('Marble home actions put hosting first and keep solo practice secondary', () => {
  const entry = homeLauncherModes().find(([id]) => id === 'marble');
  const tile = launcherTile(entry);
  assert.match(tile, /<a class="game-tile"[^>]+href="\/marble-preview\/room.html"/);
  assert.match(tile, /aria-label="Marble Race\. Host a game/);
  assert.doesNotMatch(tile, /playtest|trial/i);
  assert.match(tile, /--id-cover:url\('\/covers\/marble\.svg'\)/);
  assert.match(tile, /--id-display:'Marble Display'/);
  assert.doesNotMatch(tile, /data-action="(?:party|preview-mode)"|\/covers\/classic|tile-strap/);
  assert.equal(launcherRoute('marble'), '/marble-preview/room.html');
  assert.equal(launcherRoute('classic'), undefined);
  const info = carouselInfo(entry, true);
  assert.match(info, /data-launcher-route href="\/marble-preview\/room.html\?host=1">Host game/);
  assert.match(info, /data-launcher-practice href="\/marble-preview\/">Solo practice/);
  assert.doesNotMatch(info, /playtest|trial/i);
  assert.doesNotMatch(info, /data-action="(?:party|preview-mode|carousel-voice)"|Read aloud|Recorded announcer/);
});

test('the shared picker includes Marble and offers its race setup to the captain or TV', () => {
  const state = {picker:{mode:'marble'}, code:'123456', playerCount:2, players:[], captainName:'Maya'};
  for (const view of [pickerTv, pickerPhone]) {
    const chosen = view(state, {escape:String, canDrive:true});
    assert.match(chosen, /data-mode="marble"[^>]*aria-current="true"/);
    assert.match(chosen, /2–24 racers · TV \+ phones/);
    assert.match(chosen, /data-action="picker-play"/);
    assert.match(chosen, /data-action="picker-settings">Race setup/);
    assert.doesNotMatch(chosen, /playtest|trial|Unavailable in this version/i);
    const watching = view(state, {escape:String, canDrive:false});
    assert.doesNotMatch(watching, /data-action="picker-play"|data-action="picker-settings"/);
    const full = view({...state, playerCount:25}, {escape:String, canDrive:true});
    assert.match(full, /24 racing spots · other players watch/);
    assert.doesNotMatch(full, /data-action="picker-play" disabled/);
  }
  // On the wall it stands between Board Race and Dice Rally, for the TV and the captain alike.
  for (const view of [pickerTv, pickerPhone]) {
    const tiles = [...view(state, {escape:String, canDrive:true}).matchAll(/data-action="picker-tile" data-mode="(\w+)"/g)].map(([, id]) => id);
    assert.deepEqual(tiles.slice(tiles.indexOf('marble') - 1, tiles.indexOf('marble') + 2), ['board', 'marble', 'dice']);
  }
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

test('the capacity advertised by the launcher has exactly one design per seat', () => {
  assert.equal(marbleRaceCapacity, marbles.length);
});
