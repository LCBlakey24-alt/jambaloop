// What the results say when players are level, only watched, or are too many to name one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {edgeView} from '../public/over-the-edge-view.js';
import {offerView} from '../public/offer-view.js';

const escape = text => String(text).replace(/[&<>"]/g, mark => `&#${mark.charCodeAt(0)};`);
const icons = new Proxy({}, {get:() => ''});
const seen = {escape, icons, canControl:false};
const row = (id, points, extra = {}) => ({id, name:id, points, drops:0, colour:'#4bb3a7', connected:true, ...extra});
const edge = (scores, extra = {}, player) => ({mode:'edge', phase:'finished', game:1, settings:{}, players:scores, ...(player ? {player:{id:player}} : {}),
  party:{type:'edge', style:'classic', scores, teams:[], watching:[], rounds:[], round:5, you:scores.find(score => score.id === player), ...extra}});
const ranks = html => [...html.matchAll(/class="edge-rank">([^<]*)</g)].map(match => match[1]);

test('Tumble Tray players on equal points share a place, on the TV and their own phone', () => {
  const scores = [row('Ada', 9), row('Ben', 6), row('Cy', 6), row('Dot', 2)];
  assert.deepEqual(ranks(edgeView(edge(scores), {...seen, host:true})), ['1', '2', '2', '4']);
  for (const [who, place] of [['Ada', '1st'], ['Ben', '2nd'], ['Cy', '2nd'], ['Dot', '4th']])
    assert.match(edgeView(edge(scores, {}, who), {...seen, host:false}), new RegExp(`You finished ${place} with`), who);
});

test('Tumble Tray lists someone who only watched last, without a place, and never above a player', () => {
  const scores = [row('Ada', 4), row('Watcher', 0), row('Zed', 0)];
  const html = edgeView(edge(scores, {watching:['Watcher']}), {...seen, host:true});
  assert.deepEqual(ranks(html), ['1', '2', '–']);
  assert.ok(html.indexOf('>Zed') < html.indexOf('>Watcher'));
});

const standing = (index, rank, extra = {}) => ({id:`p${index}`, name:`Name ${index}`, rank, result:100, spotBonus:0, earned:10, total:110, ...extra});
const offer = (standings, extra = {}) => ({phase:'finished', game:1, settings:{}, players:[], offer:{phase:'finished', gameId:'g', size:'full', ranking:'total',
  players:[], standings, sharpest:[], didNotPlay:[], availableActions:[], queue:[], played:[], ...extra}});

test('The Night Broker counts a crowd at the top instead of naming everybody', () => {
  const tied = count => offerView(offer(Array.from({length:count}, (_, index) => standing(index, 1))), {...seen, host:true}).match(/<h1>(.*?)<\/h1>/)[1];
  assert.equal(tied(2), 'Name 0 and Name 1 share first');
  assert.equal(tied(10), '10 players share first');
  const html = offerView(offer([standing(0, 1)], {sharpest:Array.from({length:9}, (_, index) => standing(index, 1))}), {...seen, host:true});
  assert.match(html, /Sharpest tipster: <b>Name 0, Name 1, Name 2 and 6 more<\/b>/);
});

test('The Night Broker puts thirty results in three tables and lists every player once', () => {
  const html = offerView(offer(Array.from({length:30}, (_, index) => standing(index, index + 1))), {...seen, host:true});
  assert.equal(html.match(/<table/g).length, 3);
  for (let index = 0; index < 30; index++) assert.equal(html.split(`Name ${index}<`).length, 2, `Name ${index}`);
});
