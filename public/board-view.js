// Board Race on the TV: one of four painted boards (board-maps.js), with each piece hopping along it space by space.
// Owner, 24 December 2026: "we can make a much more intricate board… different boards for different lengths of games".
import { assetUrl } from './asset-url.js';
import { boardCornerPower, boardFork, boardIsCorner, boardPath, boardPowers, boardRequiresChoice, boardStopsAtFork } from './board-route.js';
import { SHEET, boardMap, boardPlace, boardPlaces } from './board-maps.js';
import { categories, categoryName } from './game-config.js';
import { dieBadge, pawnMarks, tinyPower } from './game-views.js';
import { prefersReducedMotion } from './motion.js';
import { avatarOf, face } from './player-face.js';
import { playRulerTick } from './sound-cues.js';
import { playSfx } from './sfx.js';

const topicOf = id => categories.find(([key]) => key === id);
const across = value => (value / SHEET.width * 100).toFixed(2) + '%';
const down = value => (value / SHEET.height * 100).toFixed(2) + '%';
const icon = name => `<img src="${assetUrl(`/icons/${name}.svg`)}" alt="">`;

// ---------------------------------------------------------------------------------------- where the pieces stand ----
/** How far piece `index` of `count` stands from the middle of a shared space, in spaces, and how large it is drawn. */
export function standing(index, count) {
  if (count <= 1) return { x: 0, y: 0, size: .9 };
  if (count <= 4) return { x: index % 2 ? .3 : -.3, y: count === 2 ? 0 : index >= 2 ? .3 : -.3, size: .68 };
  const angle = index / count * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(angle) * .52, y: Math.sin(angle) * .52, size: count > 6 ? .48 : .54 };
}
/** A piece's layer is the size of the whole board, so moving it by a share of itself moves it that share of the board. */
const moved = (x, y) => `translate(${(x / SHEET.width * 100).toFixed(3)}%, ${(y / SHEET.height * 100).toFixed(3)}%)`;

function pieces(state) {
  const { space } = boardMap(state.boardLength), spot = team => boardPlace(state.boardLength, team.position, team.pathChoice);
  // Whoever's turn it is comes last, so their piece is on top.
  return [...state.teams].sort((a, b) => (a.id === state.activeTeam) - (b.id === state.activeTeam)).map(team => {
    const [x, y] = spot(team), sharing = state.teams.filter(other => { const at = spot(other); return at[0] === x && at[1] === y; });
    const place = standing(sharing.indexOf(team), sharing.length);
    const person = state.playStyle === 'individual' ? team.members?.[0] : undefined;
    return `<div class="board-piece" data-piece="${team.id}"${team.id === state.activeTeam ? ' data-turn' : ''} style="transform:${moved(x + place.x * space, y + place.y * space)}">
      <i style="--pawn:${team.color};--size:${place.size}">${person && avatarOf(person) ? face(person) : pawnMarks[team.id]}</i></div>`;
  }).join('');
}

// ------------------------------------------------------------------------------------------------ the board's sign ----
/** What each number on the die would land on for whoever's turn it is; numbers that end on the same space share a line. */
export function nextSpaces(state) {
  const team = state.teams[state.activeTeam];
  if (!team || boardRequiresChoice(state.boardLength, team.position, team.pathChoice)) return [];
  const path = boardPath(state.boardLength, state.includeChristmas, team.pathChoice || 'power'), lines = [];
  for (let die = 1; die <= 6; die++) {
    const fork = boardStopsAtFork(state.boardLength, team.position, die, team.pathChoice);
    const to = fork ? boardFork(state.boardLength).start : Math.min(path.length - 1, team.position + die);
    if (lines.at(-1)?.to === to) { lines.at(-1).last = die; continue; }
    lines.push({ first: die, last: die, to, finish: path[to].finish, category: path[to].category });
  }
  return lines;
}
function sign(state) {
  const map = boardMap(state.boardLength), lines = nextSpaces(state);
  if (!lines.length) return `<div class="board-sign" data-name><b>${map.name}</b><span>Which way?</span></div>`;
  return `<div class="board-sign"><b>Where will it land?</b><ol>${lines.map(({ first, last, finish, category }) =>
    `<li><i>${first === last ? first : first + '–' + last}</i>${finish ? 'Finish!' : topicOf(category)?.[5] ?? categoryName(category)}</li>`).join('')}</ol></div>`;
}
/** The roll, in the same place: the die, the topic it landed on and what it is worth. Whose turn it is, and any
 * power-up in play, stand beside the board. */
function rolled(state) {
  const { motion } = state, team = state.teams[state.activeTeam];
  const worth = motion.reward ? '+ ' + boardPowers.find(power => power.id === motion.reward).name
    : motion.junction ? 'Pick a lane next' : motion.pathMultiplier === 2 ? '×2 Power Lane!'
    : `Level ${motion.difficulty} · ${motion.points} ${motion.points === 1 ? 'point' : 'points'}`;
  return `<div class="stage-score board-roll" style="--roll-accent:${team.color}"><div class="roll-faces">${dieBadge(motion.die)}</div>
    <div class="board-landing"><strong>Rolled ${motion.die}</strong><b>${topicOf(motion.category)?.[5] ?? categoryName(motion.category)}</b><small>${worth}</small></div></div>`;
}

export function boardView(state) {
  const { boardLength: spaces, motion } = state, map = boardMap(spaces), { main, questions } = boardPlaces(spaces);
  const { start, rejoin, extra } = boardFork(spaces), team = state.teams[state.activeTeam];
  const landing = motion && boardPlace(spaces, motion.to, motion.pathChoice);
  const space = ([x, y], tile) => {
    const entry = topicOf(tile.category), corner = tile.lane !== 'questions' && boardIsCorner(spaces, tile.index) ? boardCornerPower(spaces, tile.index) : undefined;
    const kind = tile.finish ? 'finish' : tile.index === 0 ? 'start' : undefined;
    return `<div class="board-space"${kind ? ` data-kind="${kind}"` : ''}${landing && landing[0] === x && landing[1] === y ? ' data-landing="true"' : ''} style="left:${across(x)};top:${down(y)};--tile:${entry?.[4] ?? '#fff0d4'}" title="${tile.label}">${icon(kind === 'finish' ? 'crown' : kind === 'start' ? 'flag' : entry?.[3] ?? 'star')}${corner ? `<em>${tinyPower[corner]}</em>` : ''}</div>`;
  };
  const shared = boardPath(spaces, state.includeChristmas, 'power'), trail = boardPath(spaces, state.includeChristmas, 'questions').slice(start + 1, rejoin + extra);
  const post = (lane, words) => `<span class="board-post" data-lane="${lane}" style="left:${across(map.signs[lane][0])};top:${down(map.signs[lane][1])}">${words}</span>`;
  const label = motion ? `Race board, ${map.name}, rolled ${motion.die}, landing on space ${motion.to}` : `Race board, ${map.name}, ${spaces} spaces`;
  const [left, top, width, height] = map.sign;
  return `<div class="board-stage race-stage" id="board-stage" role="img" aria-label="${label}">
    <div class="board-map" data-board="${map.id}" style="--space:${map.space};--sign-x:${left};--sign-y:${top};--sign-w:${width};--sign-h:${height}" aria-hidden="true">
      <img class="board-art" src="${assetUrl(`/boards/${map.id}.svg`)}" alt="" decoding="sync">
      ${shared.map((tile, index) => space(main[index], tile)).join('')}${trail.map((tile, index) => space(questions[index + 1], tile)).join('')}
      ${post('power', 'Power ×2')}${post('questions', 'Trail +' + extra)}
      ${pieces(state)}
      ${motion ? rolled(state) : team ? sign(state) : ''}
    </div></div>`;
}

// ------------------------------------------------------------------------------------------------------- the ride ----
const rollShows = 1500; // the die has stopped
const longestStep = 430, longestRide = 2600; // so that even a six is home well before the question opens
/** When each hop of a roll starts and the last one lands, in milliseconds after the roll. */
export function rideTimes(from, to) {
  const hops = Math.max(0, to - from), step = Math.min(longestStep, longestRide / Math.max(1, hops));
  return { hops, step, starts: rollShows, lands: rollShows + hops * step };
}

let ride; // the roll on screen: {key, stage, motions, timers}
function endRide() {
  ride?.timers.forEach(clearTimeout);
  ride?.motions.forEach(motion => motion.cancel());
  ride = undefined;
}
/** After each render: a roll's piece hops from where it stood. `audio` returns the TV's sound, only while Sound is on. */
export function driveBoard(root, s, { now = Date.now, audio = () => undefined } = {}) {
  const stage = s?.mode === 'board' && s.phase === 'rolling' && s.motion ? root.querySelector('#board-stage') : undefined;
  if (!stage) return endRide();
  const key = `${s.code}/${s.game}/${s.index}`;
  if (ride?.key === key && ride.stage === stage) return;
  endRide();
  const { motion } = s, times = rideTimes(motion.from, motion.to), piece = stage.querySelector('[data-turn]');
  const gone = (motion.duration ?? 0) - ((motion.ends ?? now()) - now());
  ride = { key, stage, motions: [], timers: [] };
  if (prefersReducedMotion() || !piece?.animate || gone >= times.lands) { delete stage.dataset.ride; return; }
  const later = (at, act) => { if (at >= gone) ride.timers.push(setTimeout(act, at - gone)); };
  stage.dataset.ride = gone < times.starts ? 'roll' : 'move';
  later(times.starts, () => { stage.dataset.ride = 'move'; });
  later(times.lands, () => {
    stage.dataset.ride = 'land';
    const sound = audio();
    if (sound) playSfx(sound, motion.reward ? 'reveal' : 'card-place-2', { volume: motion.reward ? .5 : .7 });
  });
  const places = Array.from({ length: times.hops + 1 }, (_, hop) => boardPlace(s.boardLength, motion.from + hop, motion.pathChoice));
  const end = piece.style.transform, begin = moved(...places[0]);
  const run = (node, frames) => { const motion = node.animate(frames, { duration: times.lands, fill: 'backwards' }); motion.currentTime = Math.max(0, gone); ride.motions.push(motion); };
  const at = time => time / times.lands;
  run(piece, [{ transform: begin, offset: 0 }, ...places.map((place, hop) => ({ transform: hop === times.hops ? end : moved(...place), offset: at(times.starts + hop * times.step), easing: 'ease-in-out' }))]);
  run(piece.firstElementChild, [{ translate: '0 0', offset: 0 }, { translate: '0 0', offset: at(times.starts) }, ...Array.from({ length: times.hops }, (_, hop) => [
    { translate: '0 -62%', offset: at(times.starts + (hop + .5) * times.step), easing: 'ease-in' }, { translate: '0 0', offset: at(times.starts + (hop + 1) * times.step), easing: 'ease-out' }]).flat()]);
  for (let hop = 1; hop < times.hops; hop++) later(times.starts + hop * times.step, () => playRulerTick(audio()));
}
