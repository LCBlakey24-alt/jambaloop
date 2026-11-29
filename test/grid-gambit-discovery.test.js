import assert from 'node:assert/strict';
import {test} from 'node:test';
import {modes, minimumPlayers, maximumPlayers, questionCounts, afterHoursModes, supportsScoreCheckpoints} from '../public/game-config.js';
import {homeLauncherModes, launcherPreview, launcherTile} from '../public/home-launcher.js';
import {carouselInfo} from '../public/game-carousel.js';
import {partySettings, queuedGameIssue, capacityLabel} from '../public/game-night.js';
import {validPlayStyle} from '../public/team-play.js';
import {explainer, hasDemo, demoView} from '../public/learning.js';
import {showIdentity} from '../public/show-identity.js';

const id='gridgambit';
const game=modes.find(([mode])=>mode===id);

test('the trivia catalogue, shelf and details give Grid Gambit the same rules and limits',()=>{
  assert.ok(homeLauncherModes('quiz').some(([mode])=>mode===id));
  assert.ok(!homeLauncherModes('party').some(([mode])=>mode===id));
  for(const html of [launcherTile(game),launcherPreview(id),carouselInfo(game,false)]) assert.match(html,/2–12/);
  assert.match(explainer(id,true),/all 36 squares/i);
  assert.match(explainer(id,true),/tied leaders share/i);
  assert.equal(showIdentity(id).finale,'THE FINAL TALLY');
  assert.ok(hasDemo(id));
  assert.match(demoView({mode:id,step:1},'',String),/How many corners does a square have/);
});

test('custom setup and games-night switching use the fixed individual board',()=>{
  assert.deepEqual(questionCounts(id,'choice','mixed'),[36]);
  const setup=partySettings(id,'club');
  assert.deepEqual([setup.category,setup.format,setup.count,setup.playStyle,setup.seconds,setup.autoReveal,setup.phoneView],['mixed','choice',36,'individual',0,false,'full']);
  assert.deepEqual([minimumPlayers(id),maximumPlayers(id)],[2,12]);
  assert.equal(validPlayStyle(id,'teams'),false);
  assert.equal(supportsScoreCheckpoints(id),false);
  assert.equal(afterHoursModes.includes(id),false);
  assert.equal(capacityLabel(id),'2–12 players');
  assert.match(queuedGameIssue(id,1),/Needs 2/);
  assert.equal(queuedGameIssue(id,2),'');
  assert.equal(queuedGameIssue(id,12),'');
  assert.match(queuedGameIssue(id,13),/Up to 12/);
});
