/* Symbol Dash in two dimensions (owner, 23 December 2026: "turned from 3D to 2D … could massively help with the
   processing of it"). One straight lane per player, first to the flag. Everything that moves is a transform the TV can
   slide on its own, so there is no canvas and no layout work while the race runs.
   The server decides who wins; this only draws where it says everyone is. */
import { face } from './player-face.js';
import { raceStuntPose } from './race-stunts.js';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
/** Up to this many racers each have a lane for the whole race. Above it the leaders have lanes and the rest share one. */
export const LANE_LIMIT = 16;
export const LEADERS = 11;
/** The result page names this many; anyone further back reads their own place on their phone. */
export const RESULT_LIMIT = 47;

// The race car on the game's tile, seen from above and heading for the flag, in the racer's own colour (owner, 23
// December 2026). The mascot sits in the cockpit.
const kart = `<svg class="dash-kart-body" viewBox="0 0 64 34" aria-hidden="true" focusable="false">
  <g fill="#e9ecf7"><rect x="9" y="1" width="13" height="8" rx="2.5"/><rect x="9" y="25" width="13" height="8" rx="2.5"/><rect x="42" y="2" width="11" height="7" rx="2.5"/><rect x="42" y="25" width="11" height="7" rx="2.5"/></g>
  <path fill="var(--racer)" d="M1 5h6v24H1zM57 5h5v24h-5zM5 12h5l6-3h17l8 3 18 2v6l-18 2-8 3H16l-6-3H5z"/><path fill="#fff" opacity=".4" d="M1 5h6v24H1zM57 5h5v24h-5z"/></svg>`;

/** The lanes, in starting order, so a player looks for one line all race long. */
export function dashLanesMarkup(racers) {
  const grid = [...racers].sort((a, b) => a.marker - b.marker);
  const crowd = grid.length > LANE_LIMIT;
  const lanes = grid.map(racer => `<div class="dash-lane" data-dash="${safe(racer.id)}" style="--racer:${safe(racer.color)}">
      <span class="dash-place" data-dash-place></span><span class="dash-name">${safe(racer.name)}</span>
      <div class="dash-run"><i class="dash-trail"></i><div class="dash-car"><div class="dash-kart"><i class="dash-flame"></i>${face(racer)}${kart}<i class="dash-shield"></i></div></div></div></div>`).join('');
  const rest = crowd ? `<div class="dash-lane dash-rest"><span class="dash-name">Everyone else</span>
      <div class="dash-run">${grid.map(racer => `<div class="dash-car" data-dash-dot="${safe(racer.id)}" style="--racer:${safe(racer.color)}">${face(racer)}</div>`).join('')}</div></div>` : '';
  return `<div class="dash-lanes" role="img" aria-label="The race: one lane for each player, the finish on the right"${crowd ? ' data-crowd' : ''}
    style="--lanes:${crowd ? LEADERS + 1 : grid.length}">${lanes}${rest}</div>`;
}

/** Slide what is drawn towards where the server says the kart is; a big jump (a new race, a replay) is taken at once. */
export function easeTowards(shown, target, elapsed) {
  if (shown === undefined || Math.abs(target - shown) > .12 || elapsed > 1000) return target;
  return target - (target - shown) * Math.exp(-elapsed / 90);
}

export function mountDashLanes(root, now = () => performance.now()) {
  const board = root.querySelector('.dash-lanes');
  if (!board) return { update() {}, dispose() {} };
  const crowd = board.hasAttribute('data-crowd');
  const lanes = new Map(Array.from(board.querySelectorAll('[data-dash]'), lane => [lane.dataset.dash, {
    lane, place: lane.querySelector('[data-dash-place]'), trail: lane.querySelector('.dash-trail'), car: lane.querySelector('.dash-car'),
    kart: lane.querySelector('.dash-kart'), dot: board.querySelector(`[data-dash-dot="${CSS.escape(lane.dataset.dash)}"]`),
  }]));
  let last;
  const flag = (item, name, on) => { if (item.lane.hasAttribute(name) !== Boolean(on)) item.lane.toggleAttribute(name, Boolean(on)); };
  return {
    update(racers, trackLength, msAhead = 0, reduced = false, sim) {
      const at = now(), elapsed = last === undefined ? Infinity : at - last;
      last = at;
      for (const racer of racers) {
        const item = lanes.get(racer.id);
        if (!item) continue;
        const ahead = racer.finishedAt !== undefined ? 0 : racer.speed * msAhead / 1000;
        const target = Math.max(0, Math.min(1, (racer.distance + ahead) / Math.max(1, trackLength)));
        item.shown = reduced ? target : easeTowards(item.shown, target, elapsed);
        const x = (item.shown * 100).toFixed(2);
        if (x !== item.x) {
          item.x = x;
          item.car.style.transform = `translate3d(${x}%,0,0)`;
          item.trail.style.transform = `scaleX(${(item.shown || .0001).toFixed(4)})`;
          if (item.dot) item.dot.style.transform = `translate3d(${x}%,0,0)`;
        }
        const pose = raceStuntPose(racer.stunts, sim, reduced);
        const tilt = pose.hit || pose.shoving ? `translate(0,${(pose.lateral * 14).toFixed(1)}%) rotate(${(pose.spin * 180 / Math.PI).toFixed(0)}deg)` : '';
        if (tilt !== item.tilt) item.kart.style.transform = item.tilt = tilt;
        if (racer.position !== item.position) {
          item.position = racer.position;
          item.place.textContent = racer.position;
          item.lane.dataset.place = racer.position;
          if (crowd) {
            const leading = racer.position <= LEADERS;
            item.lane.style.setProperty('--slot', Math.min(racer.position, LEADERS + 1) - 1);
            item.lane.toggleAttribute('data-off', !leading);
            item.dot.toggleAttribute('data-off', leading);
          }
        }
        flag(item, 'data-boosting', racer.speed > 1.04 && racer.finishedAt === undefined);
        flag(item, 'data-slowed', racer.speed < .96 && racer.finishedAt === undefined);
        flag(item, 'data-shielded', racer.shield);
        flag(item, 'data-shoved', pose.hit || racer.power === 'rammed');
        flag(item, 'data-home', racer.finishedAt !== undefined);
      }
    },
    dispose() { lanes.clear(); },
  };
}

/** On a phone, the racers next to you (owner, 23 December 2026, in place of a locked view from your own car): the
    nearest by place with you among them, so the leader sees who is chasing and the last sees who to catch. */
export function nextToYou(racers, ownId, count = 3) {
  const order = [...racers].sort((a, b) => a.position - b.position), at = order.findIndex(racer => racer.id === ownId);
  if (at < 0) return [];
  const first = Math.max(0, Math.min(at - 1, order.length - count));
  return order.slice(first, first + count);
}
/** How much of the track the strip shows on each side of you. */
export const NEAR_WINDOW = .1;
/** Where to draw a point of the track, 0 to 100, with you in the middle; anything further off waits at the edge. */
export const nearAt = (distance, own, trackLength) => Math.max(0, Math.min(100, 50 + 50 * (distance - own) / (NEAR_WINDOW * Math.max(1, trackLength))));

const nearWho = (racer, ownId) => racer.id === ownId ? 'You' : safe(racer.name);
export function dashNearMarkup(racers, ownId, trackLength) {
  const own = racers.find(racer => racer.id === ownId);
  return `<div class="dash-near-rows" role="img" aria-label="You and the racers next to you">${nextToYou(racers, ownId).map(racer => `<div class="dash-near-row" data-near="${safe(racer.id)}"${racer.id === ownId ? ' data-own' : ''} style="--racer:${safe(racer.color)}">
      <b>${racer.position}</b><span>${nearWho(racer, ownId)}</span><div class="dash-near-run"><i class="dash-near-flag" hidden></i><div class="dash-near-car" style="transform:translate3d(${nearAt(racer.distance, own.distance, trackLength).toFixed(1)}%,0,0)"><div class="dash-near-kart"><i class="dash-flame"></i>${face(racer)}${kart}</div></div></div></div>`).join('')}</div>`;
}
/** Keep the strip live: rows change hands as places change, and the karts slide between the server's updates. */
export function updateDashNear(root, racers, ownId, trackLength, msAhead = 0, reduced = false, target) {
  const strip = root.querySelector('.dash-near-rows');
  if (!strip) return;
  const beside = nextToYou(racers, ownId), key = beside.map(racer => racer.id + racer.position).join('|');
  if (strip.dataset.key !== key) {
    if (strip.dataset.key !== undefined || beside.some((racer, index) => strip.children[index]?.dataset.near !== racer.id))
      strip.innerHTML = new DOMParser().parseFromString(dashNearMarkup(racers, ownId, trackLength), 'text/html').body.firstChild.innerHTML;
    strip.dataset.key = key;
    strip.shown = undefined;
  }
  const ahead = racer => racer.distance + (reduced || racer.finishedAt !== undefined ? 0 : racer.speed * msAhead / 1000);
  const own = racers.find(racer => racer.id === ownId);
  if (!own) return;
  const middle = ahead(own), flagAt = nearAt(trackLength, middle, trackLength);
  for (const [index, racer] of beside.entries()) {
    const row = strip.children[index], x = nearAt(Math.min(ahead(racer), trackLength), middle, trackLength).toFixed(1);
    if (row.dataset.x !== x) { row.dataset.x = x; row.querySelector('.dash-near-car').style.transform = `translate3d(${x}%,0,0)`; }
    const flag = row.querySelector('.dash-near-flag');
    if (flag.hidden !== flagAt >= 100) flag.hidden = flagAt >= 100;
    if (!flag.hidden) flag.style.transform = `translate3d(${flagAt.toFixed(1)}%,0,0)`;
    // Who a shove would hit is marked here, so the Shove button need not squeeze their name in.
    row.toggleAttribute('data-target', target !== undefined && racer.name === target);
    row.toggleAttribute('data-boosting', racer.speed > 1.04 && racer.finishedAt === undefined);
    row.toggleAttribute('data-slowed', racer.speed < .96 && racer.finishedAt === undefined);
  }
}

const finishTime = racer => racer.finishedAt === undefined ? undefined : ((racer.finishedAt - 3000) / 1000).toFixed(2) + ' s';
/** A team races on its first member home: their time, or how far the furthest had got. */
const teamFinish = (team, race) => finishTime(Number.isFinite(team.finishedAt ?? NaN) ? team : {}) ?? Math.min(99, Math.round(100 * team.distance / Math.max(1, race.length))) + '%';
/** How the next league race compares, in words. */
export const nextRace = { short: 'a quick one', medium: 'a bit longer', long: 'the longest' };

/** Once somebody is home the race soon closes: what the TV says to the others. */
export const closingCall = seconds => seconds > 0 ? `${seconds} second${seconds === 1 ? '' : 's'} to get home!` : 'Time’s up!';

/** Symbol Dash on the TV: the race, its replay, the table between league races, and the result. */
export function dashView(s, { canControl, icons, replayButtons, replaying = false }) {
  const race = s.race, league = s.league, leader = race.racers[0], over = s.phase === 'finished';
  const round = league ? `Race ${over || s.phase === 'race-standings' ? league.round : league.round + 1} of ${league.races}` : '';
  const teams = s.playStyle === 'teams' && s.raceTeams?.length ? s.raceTeams : undefined;
  const racing = (call, controls, extra = '') => `<section class="dash-show" aria-label="Symbol Dash">
      <h1 class="dash-call">${call}</h1>${round ? `<p class="dash-round">${round}</p>` : ''}
      <strong class="dash-clock" data-race-clock>0:00</strong>${extra}
      ${dashLanesMarkup(replaying ? race.racers.map(racer => ({ ...racer, distance: 0 })) : race.racers)}
      <div class="round-footer">${controls}</div></section>`;
  if (replaying && (over || s.phase === 'race-standings')) return racing('Watch it again',
    canControl ? `<button type="button" class="button outline small" data-action="replay-skip">Skip ${icons('arrow-right')}</button>` : '',
    `<p class="dash-round dash-slow" data-replay-slow hidden>Slow motion</p><i class="dash-replay" aria-hidden="true"><b data-replay-progress></b></i>`);
  if (!over && s.phase !== 'race-standings') return racing(race.closesIn !== undefined ? closingCall(Math.ceil(race.closesIn / 1000)) : race.finalSprint ? 'Final sprint!' : race.style === 'quiz' ? 'Answer on your phone!' : 'Tap the matching symbol!',
    canControl ? `<button class="button outline small" data-action="clock">${s.pausedAt ? 'Resume race' : 'Pause race'}</button>` : '',
    s.phase === 'race-countdown' ? '<div class="dash-countdown" data-race-countdown aria-live="polite">3</div>' : '');

  const champion = league?.table[0], team = teams && s.teamWinners?.length === 1 ? s.teams.find(({ id }) => id === s.teamWinners[0]) : undefined;
  const title = league ? over ? `${safe(champion?.name)} wins the league!` : `${safe(leader?.name)} wins race ${league.round}!`
    : team ? `Team ${safe(team.name)} wins the dash!` : `${safe(leader?.name)} wins the dash!`;
  const rows = league ? league.table.map(row => ({ who: race.racers.find(({ id }) => id === row.id) ?? row, place: row.position, name: row.name, result: `${row.gained && !over ? `<em>+${row.gained}</em> ` : ''}${row.points} pts` }))
    : race.racers.map(racer => ({ who: racer, place: racer.position, name: racer.name, result: finishTime(racer) ?? Math.min(99, Math.round(100 * racer.distance / Math.max(1, race.length))) + '%' }));
  const columns = rows.length > 36 ? 4 : rows.length > 24 ? 3 : rows.length > 12 ? 2 : 1;
  // On its own in the corner: the bar along the bottom already holds every way on from here.
  const again = canControl ? `<button type="button" class="button outline small dash-again" data-action="replay-again">${icons('rotate-ccw')} Watch it again</button>` : '';
  const next = canControl ? `<button class="button primary" data-action="advance">Start race ${(league?.round ?? 0) + 1} ${icons('play')}</button>` : '';
  return `<div class="game-panel results dash-results"${columns > 1 ? ` data-columns style="--columns:${columns};--deep:${Math.ceil(Math.min(rows.length, RESULT_LIMIT + 1) / columns)}"` : ''}><h1>${title}</h1>
      ${league && !over ? `<p class="dash-next">Next race: ${nextRace[league.next] ?? 'the last one'}</p>` : ''}
      ${teams ? `<ol class="team-scoreboard">${teams.map((row, index) => `<li style="--team:${safe(row.color)}"><b>#${index + 1}</b><span>Team ${safe(row.name)}</span><strong class="team-points">${teamFinish(row, race)}</strong></li>`).join('')}</ol>` : ''}
      <ol class="ranking">${rows.slice(0, RESULT_LIMIT).map(row => `<li><span>${face(row.who)}${row.place}. ${safe(row.name)}</span><strong>${row.result}</strong></li>`).join('')}${rows.length > RESULT_LIMIT ? `<li class="dash-more">and ${rows.length - RESULT_LIMIT} more. Your place is on your phone.</li>` : ''}</ol>
      <div class="actions">${over ? canControl ? replayButtons(s, icons) : '<button class="button outline" data-action="leave">Back to home</button>' : next}</div>${again}</div>`;
}
