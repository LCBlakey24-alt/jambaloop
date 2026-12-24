import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { potatoCircleView, ringSize, seatPositions } from '../public/potato-stage.js';

const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const avatar = seat => `<span class="player-avatar">${escape(seat.name[0])}</span>`;

test('seats ring the TV clockwise from the top and never overlap', () => {
  for (const count of [2, 6, 12, 20]) {
    const seats = seatPositions(count);
    assert.equal(seats.length, count);
    assert.ok(Math.abs(seats[0].x - 50) < 1e-9 && seats[0].y < 15, 'first seat at the top');
    for (const seat of seats) assert.ok(seat.x >= 5 && seat.x <= 95 && seat.y >= 9 && seat.y <= 91);
    // Neighbouring seat centres stay apart on a 16:9 ring.
    for (let i = 0; i < count; i++) {
      const a = seats[i], b = seats[(i + 1) % count];
      assert.ok(Math.hypot((a.x - b.x) * 16 / 9, a.y - b.y) > 12, `${count} seats spaced`);
    }
  }
});

// A 1280 × 720 TV gives the ring about 1190 × 575 pixels; one cqh is a hundredth of its height.
const ring = { width: 1190, height: 575 };
const place = value => value.startsWith('calc')
  ? [...value.matchAll(/([+-]?)\s*([\d.]+)(%|cqh)/g)].map(([, sign, amount, unit]) => ({ amount: Number(amount) * (sign === '-' ? -1 : 1), unit }))
  : [{ amount: parseFloat(value), unit: '%' }];
const pixels = (value, axis) => place(value).reduce((sum, { amount, unit }) => sum + amount / 100 * (unit === '%' ? ring[axis] : ring.height), 0);
const spotIn = (seats, holder) => {
  const html = potatoCircleView({ seats, holder: seats[holder], passes: 0 }, escape, avatar);
  const middles = [...html.matchAll(/class="potato-seat[^"]*" style="--x:([\d.]+%);--y:([\d.]+%)"/g)]
    .map(([, x, y]) => ({ x: pixels(x, 'width'), y: pixels(y, 'height') }));
  const [, small, x, y] = html.match(/class="hot-potato"( data-small)?[^>]*style="--x:([^;]+);--y:([^"]+)"/);
  return { middles, small: Boolean(small), x: pixels(x, 'width'), y: pixels(y, 'height') };
};

test('the potato never lands on its holder, their name or the clock', () => {
  for (let count = 2; count <= 20; count++) {
    const seats = Array.from({ length: count }, (_, i) => ({ id: 'p' + i, name: 'Player ' + i }));
    for (let holder = 0; holder < count; holder++) {
      const { middles, small, x, y } = spotIn(seats, holder);
      const at = middles[holder], where = `holder ${holder} of ${count}`;
      assert.equal(small, count > 10, 'a full circle has a smaller potato');
      // Half the drawn potato, and half the holder's face (a tenth larger than the others).
      const half = (small ? .17 : .24) * ring.height / 2 * .88, tall = half * .48;
      const face = { large: .19, medium: .13, small: .09 }[ringSize(count)] * ring.height / 2 * 1.1;
      const beside = Math.abs(x - at.x) >= half + face * .8;
      const below = Math.abs(y - at.y) >= tall + face + 24;
      assert.ok(beside || below, `${where}: clear of the face and the name under it`);
      // The clock and the holder's name stand in the middle of the ring.
      assert.ok(Math.abs(x - ring.width / 2) - half > 100 || y + tall < ring.height * .345 || y - tall > ring.height * .66, `${where}: clear of the clock`);
      assert.ok(x - half > 0 && x + half < ring.width && y - tall > 0 && y + tall < ring.height, `${where}: on the screen`);
    }
  }
});

test('the name at the foot of the circle stays above the stage floor', () => {
  for (const count of [2, 4, 6, 8, 10, 12, 14, 20]) {
    const { middles } = spotIn(Array.from({ length: count }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), 0);
    const foot = Math.max(...middles.map(seat => seat.y));
    const face = { large: .19, medium: .13, small: .09 }[ringSize(count)] * ring.height;
    // A seat is its face, a small gap and the name; the holder's is a tenth larger.
    assert.ok(foot + (face + 30) / 2 * 1.1 <= ring.height, `${count} players: the lowest name fits`);
  }
});

test('the circle seats everyone, marks the holder and shows no question', () => {
  const seats = [{ id: 'a', name: 'Ada' }, { id: 'b', name: '<Bo>', connected: false }, { id: 'c', name: 'Cy' }];
  const html = potatoCircleView({ holder: seats[2], seats, passes: 1, question: { prompt: 'SECRET' } }, escape, avatar);
  assert.equal(html.match(/class="potato-seat[ "]/g).length, 3);
  assert.match(html, /potato-seat is-holder[^>]*>[\s\S]*?Cy/);
  assert.match(html, /is-away/);
  assert.match(html, /data-potato-holder="c"/);
  assert.match(html, /&#60;Bo&#62;/, 'names are escaped');
  assert.doesNotMatch(html, /SECRET/, 'only the holder\'s phone sees the question');
  assert.match(html, /1 successful pass</);
});

test('crowded kitchens keep every place and only request the current holder’s portrait', () => {
  for (const count of [20, 21, 30, 300]) {
    const seats = Array.from({length:count}, (_, i) => ({id:String(i), name:`Cook ${i}`}));
    let portraits = 0;
    const view = potatoCircleView({holder:seats.at(-1), seats, passes:6}, escape, seat => {
      portraits++;
      return avatar(seat);
    });
    assert.equal(portraits, count > 20 ? 1 : count);
    assert.equal(view.match(/class="potato-seat[ "]/g).length, count);
    assert.match(view, new RegExp(`Cook ${count - 1} has the potato`));
    if (count > 20) assert.match(view, new RegExp(`6 successful passes · ${count} players`));
  }
});

test('the server sends stable seats; the jump and tick respect reduced motion and opt-in sound', () => {
  const party = readFileSync(new URL('../party-games.js', import.meta.url), 'utf8');
  assert.match(party, /seats: \[\.\.\.players\.entries\(\)\]\.map/);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /animatePotato\(host\?app:null, s\.code\+'\/'\+s\.game, matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)/);
  assert.match(app, /if \(session\?\.host && soundEnabled && !state\.pausedAt && remaining > 0\)/);
  const css = readFileSync(new URL('../public/potato-stage.css', import.meta.url), 'utf8');
  const motion = css.slice(css.indexOf('prefers-reduced-motion:no-preference'));
  assert.match(motion, /potato-beat/);
  assert.doesNotMatch(css.slice(0, css.indexOf('prefers-reduced-motion:no-preference')), /animation:/);
});
