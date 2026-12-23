// Pinfall Party's alleys (owner, 23 December 2026: "unique designs to the bowling rink … different themes"). They are
// looks only: the choice is a setting, the server settles "Surprise me", and every screen of a match shows the same one.
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import {alleyLook, alleyLookIds} from '../public/strike-alleys.js';
import {isStrikeAlley, strikeAlleyChoices, strikeAlleyIds, strikeAlleys, surpriseAlley} from '../public/strike-options.js';
import {clearStrikeTimers, publicStrike, startStrike} from '../strike-room.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

const colour = /^#[0-9a-f]{6}$/;
const light = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).reduce((sum, part, i) => sum + part * [0.21, 0.72, 0.07][i], 0);

test('every alley on offer has a complete look and a picture for the settings page', () => {
  assert.deepEqual([...alleyLookIds].sort(), [...strikeAlleyIds].sort(), 'the names and the looks match');
  assert.ok(strikeAlleys.length >= 6);
  assert.deepEqual(strikeAlleyChoices.map(([id]) => id), [surpriseAlley, ...strikeAlleyIds]);
  for (const [id, name] of strikeAlleyChoices) {
    const picture = new URL(`../public/alleys/${id}.webp`, import.meta.url);
    assert.ok(existsSync(picture), id + ' has a picture');
    assert.ok(statSync(picture).size < 16_000, id + ' has a small one');
    assert.ok(name.length <= 15, name + ' fits its tile');
    assert.ok(isStrikeAlley(id));
  }
  for (const id of strikeAlleyIds) {
    const look = alleyLook(id);
    for (const value of [look.sky, look.cap, look.ground, look.approach, look.gutter.colour, ...look.accents, ...look.pin, ...look.burst, ...Object.values(look.flat)]) assert.match(value, colour, `${id}: ${value}`);
    assert.ok(light(look.pin[0]) - light(look.flat.pit) > 0.4, id + ': the pins stand out against the pit behind them');
    assert.ok(look.burst.length >= 4 && look.sideLanes >= 1);
  }
  assert.equal(alleyLook('nowhere'), alleyLook('starlight'));
  assert.equal(alleyLook(undefined), alleyLook('starlight'), 'a room from before the alleys gets the first one');
  assert.ok(!isStrikeAlley('__proto__') && !isStrikeAlley(undefined));
});

test('each alley has its own lane, painted wall and scenery to draw', () => {
  const scenery = readFileSync(new URL('../public/strike-scenery.js', import.meta.url), 'utf8');
  const walls = scenery.slice(scenery.indexOf('const WALLS = {'), scenery.indexOf('export function wallPicture'));
  const props = scenery.slice(scenery.indexOf('const PROPS = {'), scenery.indexOf('export function sceneryMeshes'));
  for (const id of strikeAlleyIds) for (const part of [walls, props]) assert.match(part, new RegExp(`^  ${id}\\(`, 'm'), id);
});

function room(strikeAlley) {
  const keys = ['key-a', 'key-b'];
  return {mode: 'strike', game: 1, host: 'tv', captain: keys[0], playStyle: 'individual', strikeMode: 'classic', strikeTeams: 0, strikeTarget: 3, strikeFrames: 3, strikeAlley,
    players: new Map(keys.map((key, index) => [key, {id: 'p' + index, name: 'Bowler ' + index, score: 0}])), waiting: new Map(), lastSeen: new Map(keys.map(key => [key, Date.now()])), liveConnections: new Map()};
}

test('the chosen alley is the one played; "Surprise me" is settled once for everybody and changes every match', t => {
  const picked = room('moon');
  t.after(() => clearStrikeTimers(picked));
  startStrike(picked, () => {}, {alleyRandomInt: () => assert.fail('nothing to draw')});
  for (const key of ['tv', 'key-a', 'key-b']) assert.equal(publicStrike(picked, key).alley, 'moon');

  const surprise = room(surpriseAlley);
  t.after(() => clearStrikeTimers(surprise));
  let last;
  const seen = new Set();
  for (let match = 0; match < 40; match++) {
    startStrike(surprise, () => {});
    const now = publicStrike(surprise, 'tv').alley;
    assert.ok(strikeAlleyIds.includes(now));
    assert.notEqual(now, last, 'never the same alley twice running');
    assert.equal(publicStrike(surprise, 'key-a').alley, now);
    seen.add(last = now);
  }
  assert.ok(seen.size >= 5);
  const saved = encodeRoom(surprise);
  const restored = decodeRoom(JSON.parse(JSON.stringify(saved.data)), saved.images);
  assert.equal(restored.strike.alley, last, 'the match keeps its alley when the server restarts');
});

test('an alley never changes how a ball rolls', () => {
  for (const file of ['strike-sim.js', 'strike-meters.js', 'strike-modes.js']) assert.doesNotMatch(readFileSync(new URL('../public/' + file, import.meta.url), 'utf8'), /strike-alleys\.js/);
});
