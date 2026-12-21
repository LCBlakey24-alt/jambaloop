// Shade on the TV and on phones. The TV carries the whole colour board with
// every guess as it lands. Guessers explore a magnified patch. Only the
// clue-giver sees the target before the reveal.
import { avatarView } from './party-views.js';
import { replayButtons } from './game-night.js';
import { SHADE_COLUMNS, SHADE_ROWS, rowLetters, shadeColour, shadeName } from './shade-grid.js';

const range = count => Array.from({ length: count }, (_, n) => n);
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

// What this phone is looking at. Kept here so a room update does not lose it.
const lens = { step: undefined, centre: undefined, picked: undefined };
export function shadeLens(step, change, game = lens.game) {
  if (lens.step !== step || lens.game !== game) Object.assign(lens, { game, step, clue: undefined, centre: undefined, picked: undefined });
  if (change) Object.assign(lens, change);
  return lens;
}

/** The full board. `pins` maps "c,r" to the players who guessed there. */
function board(party, { escape, target, frame, mine = [] }) {
  const pins = new Map();
  for (const guess of party.guesses ?? []) for (const square of guess.squares) {
    const key = square.join(',');
    pins.set(key, [...(pins.get(key) ?? []), guess]);
  }
  const near = (c, r) => frame && target ? Math.max(Math.abs(c - target[0]), Math.abs(r - target[1])) : 9;
  return `<div class="shade-board" style="--cols:${SHADE_COLUMNS};--rows:${SHADE_ROWS}" role="img" aria-label="The colour board">
    <span class="shade-corner"></span>${range(SHADE_COLUMNS).map(c => `<span class="shade-col">${c + 1}</span>`).join('')}
    ${range(SHADE_ROWS).map(r => `<span class="shade-row">${rowLetters[r]}</span>${range(SHADE_COLUMNS).map(c => {
      const here = pins.get(`${c},${r}`);
      const distance = near(c, r);
      const cls = [same(target, [c, r]) ? 'is-target' : '', distance <= 2 ? `is-ring-${distance}` : '', mine.some(square => same(square, [c, r])) ? 'is-mine' : ''].filter(Boolean).join(' ');
      return `<i class="${cls}" style="background:${shadeColour(c, r)}">${here ? `<span class="shade-pin" data-count="${here.length}">${avatarView(here[0], escape)}${here.length > 1 ? `<b>${here.length}</b>` : ''}</span>` : ''}</i>`;
    }).join('')}`).join('')}</div>`;
}

// The overview is a jump surface, never a set of tiny submit targets.
// Cache the 16 rows once. No room state or target colour is involved.
let spectrum;
const clamp = (n, max) => Math.max(0, Math.min(n, max));
const coord = node => [Number(node.dataset.c), Number(node.dataset.r)];
function overview() {
  return spectrum ??= range(SHADE_ROWS).map(r =>
    `<i style="background:linear-gradient(to right,${range(SHADE_COLUMNS).map(c => shadeColour(c, r)).join(',')})"></i>`).join('');
}

function magnifier(party, game) {
  const view = shadeLens(party.step, undefined, game);
  if (view.clue && view.clue !== party.clue) view.picked = undefined;
  view.clue = party.clue;
  view.centre ??= party.mine?.at(-1) ?? [Math.floor(SHADE_COLUMNS / 2), Math.floor(SHADE_ROWS / 2)];
  const { picked, wide } = view;
  const { cells, marker } = patch(view, party.mine ?? []);
  return `<div class="shade-picker${wide ? ' is-wide' : ''}">
    <div class="shade-mini" aria-hidden="true">${overview()}<b style="${marker}"></b></div>
    <div class="shade-zoom" role="group" aria-label="Colour squares. Drag to pan or use the arrow keys. Select a square, then confirm.">${cells}</div>
    <div class="shade-actions">
      <button type="button" class="button outline shade-size" aria-label="Show seven squares across" aria-pressed="${!!wide}">${wide ? 'Zoom in' : 'Zoom out'}</button>
      <button type="button" class="button primary" data-action="shade-place" ${picked ? '' : 'disabled'}>${placeLabel(picked)}</button>
    </div></div>`;
}

function placeLabel(picked) {
  return picked ? `<i style="background:${shadeColour(...picked)}"></i>Place guess on ${shadeName(...picked)}` : 'Tap a square';
}

/** Both the 5×5 and 7×7 windows include the chosen cell, even at the four edges. */
function patch({centre, picked}, mine) {
  const start = (axis, total, size) => {
    const first = clamp(centre[axis] - Math.floor(size / 2), total - size);
    return picked ? Math.min(picked[axis], Math.max(first, picked[axis] - size + 1)) : first;
  };
  const x = start(0, SHADE_COLUMNS, 7), y = start(1, SHADE_ROWS, 7);
  const u = start(0, SHADE_COLUMNS, 5), v = start(1, SHADE_ROWS, 5);
  const marker = `--x:${x};--y:${y};--u:${u};--v:${v}`;
  const cursor = picked ?? centre;
  const cells = range(49).map(i => {
    const c = x + i % 7, r = y + Math.floor(i / 7);
    const outer = c < u || c >= u + 5 || r < v || r >= v + 5;
    const taken = mine.some(square => same(square, [c, r]));
    const selected = !!same(picked, [c, r]);
    const cls = [selected && 'is-picked', taken && 'is-mine', outer && 'is-outer'].filter(Boolean).join(' ');
    return `<button type="button" data-action="shade-select" data-c="${c}" data-r="${r}" class="${cls}" aria-pressed="${selected}"
      tabindex="${same(cursor, [c,r]) ? 0 : -1}" aria-disabled="${taken}" style="background:${shadeColour(c, r)}"><span>${shadeName(c, r)}</span></button>`;
  }).join('');
  return {cells, marker};
}

// Listeners belong to this instance of the phone view. A room update replaces
// the nodes but keeps the lens, and moving the lens never sends a guess.
export function bindShade(root, party) {
  const picker = root.querySelector('.shade-picker');
  if (!picker) return;
  const grid = picker.querySelector('.shade-zoom'), map = picker.querySelector('.shade-mini');
  const size = picker.querySelector('.shade-size'), place = picker.querySelector('[data-action="shade-place"]');
  const view = shadeLens(party.step);
  const refresh = () => {
    const {cells, marker} = patch(view, party.mine ?? []);
    grid.innerHTML = cells;
    map.querySelector('b').style.cssText = marker;
    place.disabled = !view.picked;
    place.innerHTML = placeLabel(view.picked);
  };
  function move(c, r, focus = false) {
    const to = [clamp(c, SHADE_COLUMNS - 1), clamp(r, SHADE_ROWS - 1)];
    if (!same(to, view.centre) || view.picked) {
      Object.assign(view, { centre: to, picked: undefined });
      refresh();
    }
    if (focus) grid.querySelector('[tabindex="0"]').focus({preventScroll:true});
  }
  size.onclick = () => {
    view.wide = !view.wide;
    picker.classList.toggle('is-wide', view.wide);
    size.setAttribute('aria-pressed', String(view.wide));
    size.textContent = view.wide ? 'Zoom in' : 'Zoom out';
    if (view.picked) view.centre = view.picked;
    refresh();
  };
  grid.onkeydown = e => {
    const delta = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowDown:[0,1], ArrowUp:[0,-1]}[e.key];
    if (!delta || !e.target.matches('button')) return;
    e.preventDefault();
    const [c, r] = coord(e.target);
    move(c + delta[0], r + delta[1], true);
  };
  grid.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    e.stopPropagation();
    if (button.getAttribute('aria-disabled') === 'true') return;
    view.picked = coord(button);
    refresh();
    if (!e.detail) grid.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  };
  const jump = e => {
    const box = map.getBoundingClientRect();
    move(Math.floor((e.clientX - box.left) * SHADE_COLUMNS / box.width),
      Math.floor((e.clientY - box.top) * SHADE_ROWS / box.height));
  };
  map.onpointerdown = e => {
    if (e.isPrimary && e.button === 0) { map.setPointerCapture(e.pointerId); jump(e); }
  };
  map.onpointermove = e => { if (map.hasPointerCapture(e.pointerId)) jump(e); };

  // Capture on the grid only once a tap has become a drag. The resulting
  // click lands on the grid itself, never the square under the lifted thumb.
  let drag;
  grid.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    const rect = grid.querySelector('button:not(.is-outer)').getBoundingClientRect();
    const wide = grid.querySelector('.is-outer').offsetWidth > 0;
    const middle = [...grid.children].filter(b => b.offsetWidth > 0)[wide ? 24 : 12];
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:coord(middle), pitch:rect.width + parseFloat(getComputedStyle(grid).columnGap), wide};
  };
  grid.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (!drag.moved && Math.hypot(dx,dy) < 8) return;
    if (!drag.moved) { grid.setPointerCapture(e.pointerId); drag.moved = true; }
    const radius = drag.wide ? 3 : 2;
    const offset = (i, distance, max) => radius + clamp(drag.start[i] - radius + Math.round(distance / drag.pitch), max - 2 * radius - 1);
    move(offset(0, dx, SHADE_COLUMNS), offset(1, dy, SHADE_ROWS));
  };
  grid.onpointercancel = grid.onlostpointercapture = grid.onpointerup = e => {
    if (drag?.id === e.pointerId && (e.type !== 'lostpointercapture' || e.target === grid)) drag = undefined;
  };
}

export function shadeView(state, { host, canControl, escape, icons }) {
  const party = state.party;
  if (!party) return '';
  const phase = state.phase;
  const giver = party.giver?.name ? escape(party.giver.name) : 'The clue-giver';
  const kicker = `SHADE · ROUND ${state.index + 1} OF ${state.total}`;
  const guessing = ['shade-clue', 'shade-clue2', 'shade-clue3'].includes(phase);
  const ordinal = ['First', 'Second', 'Third'][party.clue - 1] ?? 'Third';
  const clueWords = `${ordinal.toUpperCase()} WORD · ${party.clue} OF 3`;
  const onward = phase === 'shade-clue3' ? 'Reveal the square' : phase === 'shade-clue2' ? 'Third word' : 'Second word';
  const next = label => canControl ? `<button type="button" class="button primary" data-action="advance">${label}</button>` : '';
  // The hold before the next round (5 December 2026): the next clue-giver's phone, or a second guesser, is away.
  const wait = party.waitingFor;
  const holdNote = wait ? `<p class="short-handed-note" role="status"><strong>${wait.connected < 2 ? `Only ${wait.connected === 1 ? '1 player is' : wait.connected + ' players are'} connected.` : `Waiting for ${escape(wait.giver ?? 'the next clue-giver')}’s phone.`}</strong> The next round needs a clue-giver and a guesser. Waiting for phones to reconnect${canControl ? '; press again to end the match instead' : ''}.</p>` : '';
  let body = '';

  if (phase === 'finished') {
    // The host receives the full table. Phones receive the top ten and their own
    // placing. Use the server's shared places, including ties for first.
    const players = state.players ?? [];
    const columns = Math.max(1, Math.ceil(players.length / 10));
    const rows = Math.max(1, Math.ceil(players.length / columns));
    const headline = players[1]?.rank === 1 ? 'A tie for first place!' :
      players[0] ? `${escape(players[0].name)} has the best eye!` : 'Game over';
    const rank = state.rank ? `Rank ${state.rank} of ${state.playerCount} · ` : '';
    const label = players.length < state.playerCount ? `Top ${players.length}` : 'Final scores';
    body = `<header class="shade-head"><span class="shade-kicker">SHADE · ${label.toUpperCase()}</span><h1>${headline}</h1></header>
      ${!host && party.earned !== undefined ? `<p class="shade-note" role="status">${rank}${party.earned} ${party.earned === 1 ? 'point' : 'points'}</p>` : ''}
      <ol class="shade-final" aria-label="${label}" style="--cols:${columns};--rows:${rows}"${host ? '' : ' tabindex="0"'}>
        ${players.map((player,index) => `<li value="${player.rank ?? index + 1}">
          <span class="shade-place">${player.rank ?? index + 1}</span>${avatarView(player,escape)}<span>${escape(player.name)}</span><b>${player.score}</b></li>`).join('')}
      </ol>
      <div class="actions">${canControl ? replayButtons(state, icons) : '<p>Stay here if the captain starts another game.</p>'}</div>`;
  } else if (host) {
    const result = party.result;
    const side = phase === 'shade-reveal' && result
      ? `<aside class="shade-side"><h2>${shadeName(...result.target)}</h2><span class="shade-swatch" style="background:${shadeColour(...result.target)}"></span>
          <ol class="shade-scores">${result.rows.slice(0, 8).map(row => `<li>${avatarView(row, escape)}<span>${escape(row.name)}</span><b>+${row.points}</b></li>`).join('')}</ol>
          <p class="shade-giver">${giver} earns <b>+${result.giverPoints}</b> for the clues</p>${holdNote}${next(state.index + 1 < state.total ? 'Next clue-giver' : 'Final scores')}</aside>`
      : `<aside class="shade-side"><span class="shade-badge">${clueWords}</span><h2>${giver}</h2><p>is describing a secret square, one word at a time.</p>
          <p class="shade-progress" role="status"><b>${party.submissions ?? 0}</b> / ${party.responseTarget ?? 0} have guessed</p>
          <p class="shade-rule">Exact square <b>3</b> · one away <b>2</b> · two away <b>1</b></p>${next(onward)}</aside>`;
    body = `<header class="shade-head"><span class="shade-kicker">${kicker}</span></header>
      <div class="shade-stage">${board(party, { escape, target: party.target, frame: phase === 'shade-reveal' })}${side}</div>`;
  } else if (party.giving && guessing) {
    body = `<header class="shade-head"><span class="shade-kicker">${kicker} · ${ordinal} word</span><h1>Your secret colour</h1>
        <p>Say <strong>one${party.clue > 1 ? ' new' : ''} word</strong> aloud. Don’t point or say the letter or number.</p></header>
      <div class="shade-secret shade-giving">
        <span class="shade-swatch is-big" style="background:${shadeColour(...party.target)}"></span>
        <div class="shade-context" style="--cols:5" aria-hidden="true">${range(5).map(dr => range(5).map(dc => { const c = party.target[0] - 2 + dc; const r = party.target[1] - 2 + dr;
          return `<i class="${dc === 2 && dr === 2 ? 'is-target' : ''}" style="background:${c >= 0 && c < SHADE_COLUMNS && r >= 0 && r < SHADE_ROWS ? shadeColour(c, r) : 'transparent'}"></i>`; }).join('')).join('')}</div>
        <strong>Square ${shadeName(...party.target)}</strong>
        <p class="shade-note" role="status">${party.submissions ?? 0} of ${party.responseTarget ?? 0} guessed</p>
      </div>
      ${canControl ? `<div class="actions">${next(onward)}</div>` : ''}`;
  } else if (guessing && party.left > 0) {
    body = `<header class="shade-head"><span class="shade-kicker">ROUND ${state.index+1}/${state.total} · ${ordinal.toUpperCase()} WORD</span><h1>Find <bdi>${giver}</bdi>’s colour</h1>
        <p>Drag to explore or tap the strip.</p></header>${magnifier(party, state.game)}`;
  } else if (guessing) {
    body = `<header class="shade-head"><span class="shade-kicker">${kicker}</span><h1>${party.mine ? 'Guess placed' : 'Watch the TV'}</h1>
        <p>${party.mine ? (phase === 'shade-clue3' ? 'All three guesses are in. Watch the TV for the reveal.' : 'Wait for the next word. One more guess after each.') : 'You joined after this game began. You can play the next one.'}</p></header>
      ${party.mine?.length ? `<p class="shade-note shade-own-guesses" role="status">Your guesses: ${party.mine.map(square => `<span class="shade-own-guess"><i style="background:${shadeColour(...square)}" aria-hidden="true"></i>${shadeName(...square)}</span>`).join('<span class="shade-own-comma">, </span>')}</p>` : ''}
      ${canControl ? `<div class="actions">${next(onward)}</div>` : ''}`;
  } else if (phase === 'shade-reveal') {
    const row = party.result?.rows.find(entry => entry.id === state.player?.id);
    body = `<header class="shade-head"><span class="shade-kicker">${kicker}</span><h1>It was ${shadeName(...party.result.target)}</h1></header>
      <div class="shade-secret"><span class="shade-swatch is-big" style="background:${shadeColour(...party.result.target)}"></span></div>
      <p class="shade-note" role="status">${party.giving ? `Your clues earned you ${party.result.giverPoints} points.` : row ? `You scored ${row.points} points this round.` : 'No guesses from you this round.'}</p>${holdNote}
      ${canControl ? `<div class="actions">${next(state.index + 1 < state.total ? 'Next clue-giver' : 'Final scores')}</div>` : ''}`;
  }
  return `<section class="game-panel shade-game" data-shade="${phase.replace('shade-', '')}">${body}</section>`;
}
