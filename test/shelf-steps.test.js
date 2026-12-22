// The box under the home shelf is one size for every game, so its three steps are short (owner, 29 November 2026).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carouselInfo, shelfSteps } from '../public/game-carousel.js';
import { homeLauncherModes } from '../public/home-launcher.js';

test('every game on the shelf has three short steps, shown in its box', () => {
  const games = homeLauncherModes();
  assert.deepEqual(Object.keys(shelfSteps).sort(), games.map(([id]) => id).sort(), 'one set of steps per game, no more');
  for (const mode of games) {
    const steps = shelfSteps[mode[0]];
    assert.equal(steps.length, 3, mode[0]);
    for (const step of steps) assert.ok(step.length >= 10 && step.length <= 50, `${mode[0]}: "${step}" is ${step.length} characters`);
    const html = carouselInfo(mode, false);
    for (const step of steps) assert.ok(html.includes(step.replace(/'/g, '&#39;')), `${mode[0]} shows "${step}"`);
  }
});

test('shelf rules describe the selectable Board Race and Rare Find formats, and the one race format', () => {
  assert.match(shelfSteps.board.join(' '), /individual pieces or teams/i);
  assert.match(shelfSteps.quizrace.join(' '), /tap the matching symbol to speed up/i);
  assert.doesNotMatch(shelfSteps.quizrace.join(' '), /question|answer|quiz/i);
  assert.match(shelfSteps.rare.join(' '), /UK panel or this room/i);
});

test('the shelf distinguishes turn-based wrestling and simultaneous bowling from Classic', async () => {
  const { launcherPreview } = await import('../public/home-launcher.js');
  const wrestling = launcherPreview('slamdeck');
  assert.match(shelfSteps.slamdeck.join(' '), /three hits.*Signature or Finisher.*No quiz questions/);
  assert.match(wrestling, /hidden attack beats their defence/);
  assert.match(wrestling, /Tag Team, Battle Royal or a Tournament/);
  const bowling = launcherPreview('strike');
  for (const {name} of (await import('../public/game-config.js')).strikeModes) {
    assert.ok(bowling.includes(name), 'preview explains ' + name);
  }
});
