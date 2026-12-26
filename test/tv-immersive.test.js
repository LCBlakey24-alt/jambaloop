import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('public/tv-immersive.css');
const app = read('public/app.js');
const html = read('public/index.html');

test('only the TV becomes immersive, and only once play starts', () => {
  assert.match(app, /const immersive = host && !\['lobby', 'waiting'\]\.includes\(s\.phase\);/);
  assert.match(app, /\$\{immersive \? 'immersive' : ''\}/);
  const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sheets.slice(-10), ['/tv-immersive.css', '/answer-colours.css', '/show-moments.css', '/tv-screen.css', '/settings-page.css', '/phone-simple.css', '/one-screen.css', '/ready-tv.css', '/tv-browse.css', '/tv-home.css']);
});

test('immersive mode hides chrome and scoreboards but keeps controls reachable', () => {
  assert.match(css, /\.immersive > \.game-top \{[^}]*opacity:0; pointer-events:none;/);
  assert.match(css, /body\.tv-chrome-visible\.playing \.immersive > \.game-top,\s*body\.playing \.immersive > \.game-top:focus-within/);
  assert.match(css, /\.immersive > :is\(\.stage-presence,\.live-lineup\) \{ display:none !important; \}/);
  assert.match(css, /\.immersive \.tv-round-hud \.tv-leaders \{ display:none !important; \}/);
  assert.match(css, /\.immersive \.tv-round \{ grid-template-columns:minmax\(0,1fr\)/);
  // Reconnection news is never hidden.
  assert.match(css, /\.immersive > \.connection-strip:not\(\[hidden\]\)/);
});

test('TV text is larger and more widely spaced', () => {
  const question = css.match(/\.immersive \.question-panel h2 \{([^}]+)\}/)[1];
  assert.match(question, /font-size:clamp\(32px,6\.4dvh,86px\)/);
  assert.match(question, /letter-spacing:\.018em/);
  const answer = css.match(/\.immersive \.question-panel \.answer \{([^}]+)\}/)[1];
  assert.match(answer, /letter-spacing:\.025em/);
});

test('the entrances on the TV are flat and opt-out', () => {
  // Every entrance keyframe is used only inside a no-preference block.
  const motion = css.slice(css.indexOf('(prefers-reduced-motion:no-preference)'), css.indexOf('@keyframes flat-rise'));
  for (const name of ['flat-rise', 'flat-pop', 'tv-headline-rise']) assert.ok(motion.includes('animation:' + name));
  assert.doesNotMatch(css, /perspective|rotateX|rotateY|translateZ/);
});

// Marble Race's own 3D scene went on 24 December 2026: it is drawn flat (public/marble-preview/road-view.js).
test('Pinfall Party is the only screen that loads a 3D library', () => {
  const uses = (folder, inside = '') => readdirSync(new URL('../public/' + folder, import.meta.url), { withFileTypes: true }).flatMap(entry => {
    const name = inside + entry.name;
    if (entry.isDirectory()) return ['three-addons', 'vendor'].includes(entry.name) ? [] : uses(folder + entry.name + '/', name + '/');
    return entry.name.endsWith('.js') && /vendor\/three|three-addons|getContext\(['"]webgl/.test(read('public/' + folder + entry.name)) ? [name] : [];
  });
  assert.deepEqual(uses('').filter(name => !/^(strike-|bowl-)/.test(name)), []);
  for (const gone of ['race-3d.js', 'race-driver.js', 'race-world.js', 'quiz-race-track.js', 'board.js', 'main-event-ring.js', 'relic-fight-arena3d.js', 'over-the-edge/tray-3d.js', 'models/cars', 'models/racing',
    'marble-preview/course.js', 'marble-preview/camera-fit.js', 'marble-preview/assets'])
    assert.equal(existsSync(new URL('../public/' + gone, import.meta.url)), false, gone);
  assert.doesNotMatch(html + app, /data-views|dataset\.views|flat-views/, 'no switch between two kinds of view is left');
});
