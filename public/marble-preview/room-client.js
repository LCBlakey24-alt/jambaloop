import { marbleRaceCapacity, marbles, minimumMarblePicks } from './layout.js';
import { mountFlatCourse } from './flat-course.js';
import { courseLabel, courseShort, mountCoursePicker } from './course-picker.js';
import { clearRoomSession, forgetPlayer, joinAttemptId, parseRoomCode, rememberedPlayer, rememberPlayer, restoreRoomSession, saveRoomSession } from '../room-session.js';
import { prepareMarbleScreen } from './screen.js';
import { rememberSound, soundWanted, wakeSound } from '../device.js';
import { createRoomKeeper, readRoomStream } from '../room-keeper.js';
import {clearRoomRecoveryNotice, showRoomRecoveryNotice} from '../room-recovery-notice.js';
import { buildWatcher, noteBuild } from '../app-build.js';
import {closeRoomSafety, confirmAdultAccess, openRoomSafety} from '../room-safety.js';

const $ = id => document.getElementById(id);
const ordinal = place => place + (place % 100 >= 11 && place % 100 <= 13 ? 'th' : ['th','st','nd','rd'][place % 10] ?? 'th');
const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
const catalog = new Map(marbles.map(marble => [marble.id, marble]));
const entryParams = new URLSearchParams(location.search);
const invited = parseRoomCode(entryParams.get('room') ?? '');
const hostRequested = !invited && entryParams.get('host') === '1';
const saved = restoreRoomSession();
let session = invited && saved?.code !== invited ? rememberedPlayer(invited) : saved;
prepareMarbleScreen({roomCode:invited, isHost:() => Boolean(session?.host)});
let current;
let marbleAudioContext;
let soundOptIn = false;
let soundConnected = false;
// The sound module is fetched on the TV's first Sound press, so phones and a silent TV never load it.
let marbleAudio;
const soundButton = $('marble-sound');
const soundAvailable = () => Boolean(session?.host && (window.AudioContext || window.webkitAudioContext));
function updateMarbleSound(before, next) {
  soundButton.hidden = !soundAvailable();
  soundButton.setAttribute('aria-pressed', String(soundOptIn));
  text(soundButton, soundOptIn ? 'Sound on' : 'Sound off');
  marbleAudio?.update(soundAvailable() && soundOptIn && soundConnected && !document.hidden ? marbleAudioContext : null, before, next);
}
async function loadMarbleSound(resumed) {
  try {
    marbleAudio ??= (await import('./room-audio.js')).createMarbleSound();
    await resumed;
  } catch { soundOptIn = false; }
  updateMarbleSound(null, current);
}
const marbleContext = () => marbleAudioContext ??= new (window.AudioContext || window.webkitAudioContext)();
soundButton.addEventListener('click', async () => {
  if (!soundAvailable()) return;
  soundOptIn = !soundOptIn;
  rememberSound(soundOptIn);
  updateMarbleSound(null, current); // The button answers at once; the sound follows when it has loaded.
  if (!soundOptIn) return;
  let resumed;
  try { resumed = marbleContext().resume(); } // Asked for inside the press, before the module is fetched.
  catch { soundOptIn = false; return updateMarbleSound(null, current); }
  await loadMarbleSound(resumed);
});
// Sound switched on in the lobby carries over to this page.
if (soundAvailable() && soundWanted()) wakeSound(marbleContext(), () => {
  if (soundOptIn || !soundAvailable() || !soundWanted()) return;
  soundOptIn = true;
  loadMarbleSound();
});
let ordinary;
let pickPage = 0;
let rankPage = 0;
let pollTimer;
let epoch = 0;
let pending = new Set();
let goHome = false;
// The words of the last refused tap ("This pick is no longer available."), while they are still on screen.
let refused = '';
// End a heat mid-race: the first tap arms the button for this heat, the second ends it (no pop-up, no paging).
let endArmed;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let scene;
let sceneKey = '';
let sceneVersion = 0;
let frame;
let positions = [];
let previous = new Map();
let sampledAt = 0;
let blendTime = 200;
const flat = mountFlatCourse($('flat-course'));
// Quality pass (16 December 2026): while the 3D broadcast follows the leading
// group, a small plan of the whole course in the corner shows every marble.
const miniMap = mountFlatCourse($('mini-map'), undefined, {markerScale:2.6});
let caption = {heat:null};
// Several courses (7 December 2026): the TV host or captain chooses in the
// lobby; the server keeps the choice and draws Random when the gun goes.
const coursePicker = mountCoursePicker($('course-choice'), choice => {
  if (current?.phase === 'lobby' && current.canControl && choice !== current.courseChoice) action('course', {course:choice});
});
// Fill the grid (17 December 2026; separable): the lobby switch beside the course. House marbles are named as
// such everywhere ("House · Lagoon"; the TV plate reads "House"), and a player's place is counted among players.
$('fill-grid').addEventListener('click', () => {
  if (current?.phase === 'lobby' && current.canControl) action('fill', {fill:!(current.fill !== false)});
});
const houseLabel = row => 'House · ' + row.name;
const labelFor = (row, owners) => owners.get(row.id) ?? (row.house ? houseLabel(row) : row.name);
const players = racers => racers.filter(row => !row.house);
// With one human the house marbles are their opponents, not merely extra traffic.
const solo = racers => racers.some(row => row.house) && players(racers).length === 1;
const rankedField = racers => solo(racers) ? racers : players(racers);
const playerPlace = (row, racers) => row.house && !solo(racers) ? null : placeOf(row, rankedField(racers));
const rankRows = new Map();
const imageFields = ['progress','lateral','lateralMeters','stationMeters','height','roll','spin'];
let joinedHere = false;
const watchBuild = buildWatcher();
const keeper = createRoomKeeper(() => session, response => noteBuild(watchBuild, response), confirmAdultAccess);
let keepStream;
let nextKeepStream = 0;

async function followHandover(currentSession) {
  if (!currentSession.host || keepStream || Date.now() < nextKeepStream) return;
  const controller = new AbortController();
  keepStream = controller;
  try {
    const response = await fetch('/api/rooms/' + currentSession.code + '/live', {
      headers:{'x-game-key':currentSession.key}, signal:controller.signal,
    });
    if (!response.ok || !response.body) return;
    await readRoomStream(response, () => session === currentSession && !goHome, frame => {
      if (frame.$keep) keeper.hold(currentSession.code, frame.$keep);
    });
  } catch { /* Polling and periodic copies continue until the stream reconnects. */ }
  finally {
    controller.abort();
    if (keepStream === controller) keepStream = undefined;
    nextKeepStream = Date.now() + 1500;
  }
}

$('room-safety').addEventListener('click', () => {
  const currentSession = session;
  if (!currentSession) return;
  openRoomSafety({api:(path, body) => {
    if (session !== currentSession) return Promise.reject(new Error('This room is no longer open on this device.'));
    return request('/' + currentSession.code + path, body, currentSession.key);
  },onChange:sync});
});

function normalLobby() {
  marbleAudio?.stop();
  if (goHome) return;
  goHome = true;
  closeRoomSafety();
  keepStream?.abort();
  location.replace('/');
}

async function request(path, body, key = session?.key, adultRetry = false) {
  const requestSession = session;
  const headers = {};
  if (key) headers['x-game-key'] = key;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch('/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST', headers, body: JSON.stringify(body),
      cache: 'no-store', signal: controller.signal,
    });
    if (response.ok) noteBuild(watchBuild, response);
    if (response.status === 204) return;
    const value = await response.json();
    if (!response.ok && !adultRetry && body && session === requestSession && ['group','player'].includes(value.adultConfirmationRequired)) {
      clearTimeout(timeout);
      if (await confirmAdultAccess(value.adultConfirmationRequired) && session === requestSession)
        return request(path, {...body,adultConfirmed:true}, key, true);
    }
    if (!response.ok) throw Object.assign(new Error(value.error || 'The room could not complete that action.'), {
      status: response.status, inactive: value.active === false, restoring:value.restoring === true,
    });
    return value;
  } finally {
    clearTimeout(timeout);
  }
}

function remember(next) {
  session = next;
  saveRoomSession(next);
  rememberPlayer(next);
  history.replaceState(null, '', '?room=' + next.code);
}

function clearScene() {
  sceneVersion++;
  sceneKey = '';
  cancelAnimationFrame(frame);
  scene?.dispose();
  scene = undefined;
  $('flat-course').hidden = false;
  $('mini-map').hidden = true;
}

async function selectScene(show, viewpoint) {
  if (!show) {
    if (sceneKey) clearScene();
    return;
  }
  const key = [viewpoint.view, viewpoint.marbleId, viewpoint.course, reduced.matches].join('-');
  if (sceneKey === key) return;
  clearScene();
  sceneKey = key;
  if (reduced.matches) { paint(); return; }
  const version = sceneVersion;
  try {
    const {mountCourse} = await import('./course.js');
    if (version !== sceneVersion) return;
    const ready = await mountCourse($('world'), viewpoint.view === 'tv' ? {...viewpoint, reserve:.22} : viewpoint);
    if (version !== sceneVersion) { ready.dispose(); return; }
    scene = ready;
    $('flat-course').hidden = true;
    $('mini-map').hidden = viewpoint.view !== 'tv';
    paint();
  } catch {
    if (version === sceneVersion) $('flat-course').hidden = false;
  }
}

function visualRows(now) {
  const fraction = Math.min(1, Math.max(0, (now - sampledAt) / blendTime));
  if (reduced.matches || fraction === 1) return positions;
  return positions.map(row => {
    const before = previous.get(row.id);
    if (!before) return row;
    const snapshot = {...row};
    for (const prop of imageFields) {
      if (Number.isFinite(before[prop]) && Number.isFinite(row[prop])) {
        snapshot[prop] = before[prop] + (row[prop] - before[prop]) * fraction;
      }
    }
    return snapshot;
  });
}

function paint() {
  cancelAnimationFrame(frame);
  if (document.hidden || $('circuit').hidden) return;
  const now = performance.now();
  const rows = visualRows(now);
  if (scene) {
    try { scene.draw(rows); }
    catch { const failed = sceneKey; clearScene(); sceneKey = failed; }
  }
  if (!scene) flat.draw(rows, current?.own ?? null, current?.elapsed ?? 0);
  else if (!$('mini-map').hidden) miniMap.draw(rows, current?.own ?? null, current?.elapsed ?? 0);
  if (current?.phase === 'racing' && !reduced.matches && now - sampledAt < blendTime) frame = requestAnimationFrame(paint);
}

function sample(rows, reset) {
  const now = performance.now();
  previous = new Map((reset ? [] : visualRows(now)).map(row => [row.id, row]));
  blendTime = Math.max(90, Math.min(360, now - sampledAt));
  sampledAt = now;
  positions = rows;
  paint();
}

const pickPageSize = 4;

// Small phones have room for the picker or the standings, not both. Keep an
// away pick reachable by the captain without adding controls to ordinary hands.
const manageAway = document.createElement('button');
manageAway.type = 'button';
manageAway.id = 'manage-away';
manageAway.hidden = true;
manageAway.setAttribute('aria-controls', 'table');
$('pick-pages').append(manageAway);
let showingAway = false;
manageAway.onclick = () => {
  showingAway = !showingAway;
  rankPage = 0;
  render(current);
};

function showPicks(state) {
  const owned = new Map(state.picks.map(p => [p.id, p.player]));
  const pages = Math.ceil(marbles.length / pickPageSize);
  $('pick-pages').hidden = pages <= 1;
  $('previous-picks').disabled = pickPage === 0;
  $('next-picks').disabled = pickPage === pages - 1;
  text($('pick-page'), (pickPage + 1) + ' / ' + pages);
  for (const button of $('picks').children) {
    const id = Number(button.dataset.pick);
    const occupant = owned.get(id);
    button.hidden = Math.floor(marbles.findIndex(m => m.id === id) / pickPageSize) !== pickPage;
    button.disabled = (id !== state.own && (occupant !== undefined || state.own !== null || state.picks.length >= (state.capacity ?? marbleRaceCapacity))) || pending.has('pick');
    button.setAttribute('aria-pressed', String(state.own === id));
    text(button.querySelector('small'), id === state.own ? 'Yours' : occupant ?? 'Available');
  }
}

// Abandoned picks (12 December 2026): on the starting grid a pick whose phone is away says so, and the TV host
// or captain gets a Free button on that row. Rows are kept and updated in place, so nothing replays; if the
// button that had focus goes with its row, focus moves to Start (or the heading) rather than being lost.
function freeButton(item) {
  let button = item.querySelector('.free-pick');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'free-pick quiet';
    button.textContent = 'Free';
    button.addEventListener('click', () => action('release', {id:Number(item.dataset.marbleId)}));
    item.append(button);
  }
  return button;
}

function rankings(rows, owners, phase, away = new Set(), canFree = false) {
  const list = $('rankings');
  const hadFocus = list.contains(document.activeElement) ? document.activeElement : null;
  const size = session.host ? 6 : showingAway ? 3 : 4;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  rankPage = Math.min(rankPage, pages - 1);
  const offset = rankPage * size;
  const page = rows.slice(offset, offset + size);
  $('ranking-pages').hidden = pages === 1;
  $('rank-prev').disabled = !rankPage;
  $('rank-next').disabled = rankPage === pages - 1;
  text($('rank-page'), (offset + 1) + '–' + (offset + page.length) + ' of ' + rows.length);
  for (const [id, node] of rankRows) if (!page.some(row => row.id === id)) { node.remove(); rankRows.delete(id); }
  $('no-picks').hidden = rows.length > 0;
  page.forEach((row, index) => {
    const marble = catalog.get(row.id);
    let item = rankRows.get(row.id);
    if (!item) {
      item = document.createElement('li');
      item.dataset.marbleId = row.id;
      item.innerHTML = '<span></span><i class="ball" aria-hidden="true"></i><b></b><small></small>';
      item.style.setProperty('--paint', marble.color);
      item.children[1].textContent = marble.mark;
      rankRows.set(row.id, item);
    }
    if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);
    // With house marbles in the heat, players are numbered among the players and house rows carry no number.
    const withHouse = rows.some(other => other.house);
    const rank = withHouse ? playerPlace(row, rows) : row.finished ? rows.filter(other => other.finished && other.finish < row.finish).length + 1 : offset + index + 1;
    item.classList.toggle('heat-winner', Boolean(rank === 1 && (row.finished || withHouse && phase === 'finished')));
    item.classList.toggle('house', Boolean(row.house));
    text(item.children[0], phase === 'lobby' ? '' : rank === null ? '–' : String(rank));
    text(item.children[2], row.house ? houseLabel(row) : owners.get(row.id) ?? marble.name);
    const isAway = phase === 'lobby' && away.has(row.id);
    const out = phase === 'finished' && !row.finished;
    const result = phase === 'lobby' ? isAway ? 'Away' : marble.name : row.finished ? (row.finish / 1000).toFixed(2) + ' s' : (out ? 'DNF · ' : '') + percent(row) + '%';
    text(item.children[3], result);
    if (out) item.children[3].setAttribute('aria-label', 'Did not finish, ' + percent(row) + '% of the course');
    else item.children[3].removeAttribute('aria-label');
    item.classList.toggle('dnf', out);
    item.classList.toggle('away', isAway);
    const releasable = isAway && canFree;
    item.classList.toggle('releasable', releasable);
    if (releasable || item.querySelector('.free-pick')) {
      const button = freeButton(item);
      button.hidden = !releasable;
      button.disabled = pending.has('release');
      button.setAttribute('aria-label', 'Free ' + (owners.get(row.id) ?? marble.name) + '’s marble');
    }
  });
  if (hadFocus && (!hadFocus.isConnected || hadFocus.hidden)) {
    const target = showingAway ? manageAway : !$('start').hidden && !$('start').disabled ? $('start') : $('phase-heading');
    target.focus({preventScroll:true});
  }
}

// How far a marble that has not finished had got, as a whole percentage. Never 100 for a marble short of the line.
const percent = row => Math.min(99, Math.floor(row.progress * 100));

// Seconds left before the heat's cut-off (17 December 2026), counted on the heat's own race clock, so every
// screen shows the same number. Null before the winner is in and once the heat is over.
function secondsLeft(next) {
  if (next.phase !== 'racing' || !Number.isFinite(next.endsAt)) return null;
  return Math.max(0, Math.ceil((next.endsAt - next.elapsed) / 1000));
}

// Captions on the race picture (quality pass, 16 December 2026): the start,
// lead changes (at most one every 2.5 s), the winner and how many are still
// rolling. They come from the same snapshot every screen gets, so every TV
// says the same thing; they are also the cues for any future commentary.
function raceCaption(next, owners) {
  if (next.phase === 'lobby') { caption = {heat:null}; return ''; }
  if (caption.heat !== next.heat) caption = {heat:next.heat, leader:null, text:'', until:0, changedAt:-Infinity};
  const t = next.elapsed, leader = next.racers[0];
  const name = row => labelFor(row, owners);
  if (!leader || next.phase === 'finished') return '';
  const done = next.racers.filter(row => row.finished);
  if (done.length) {
    const first = done.filter(row => row.finish === leader.finish);
    if (t - leader.finish < 3000) return leader.house ? 'House marble ' + leader.name + ' crossed first' : first.length > 1 ? 'Dead heat!' : name(leader) + ' wins!';
    // The heat ends a set time after the winner: count down to it on the heat's clock.
    const left = secondsLeft(next);
    if (left !== null) return 'Race ends in ' + left;
    const rolling = next.racers.length - done.length;
    return rolling === 1 ? 'One still rolling' : rolling + ' still rolling';
  }
  if (t < 2500) return 'And they’re off!';
  if (caption.leader !== null && leader.id !== caption.leader && t - caption.changedAt >= 2500) {
    caption.text = name(leader) + ' takes the lead';
    caption.until = t + 2500;
    caption.changedAt = t;
  }
  caption.leader = leader.id;
  return t < caption.until ? caption.text : '';
}

// The TV's podium over the finished race: second, first and third, each with
// their marble and time. Ties share a place, as in the finish order. A marble
// that did not finish appears only when fewer than three crossed the line, with
// how far it got instead of a time.
const placeOf = (row, racers) => row.finished ? 1 + racers.filter(other => other.finished && other.finish < row.finish).length : 1 + racers.indexOf(row);
function podium(all, owners) {
  const list = $('podium');
  const racers = rankedField(all);
  const placed = racers.slice(0, 3);
  list.hidden = !placed.length;
  const key = placed.map(row => row.id + ':' + (row.finished ? row.finish : 'dnf' + percent(row)) + ':' + labelFor(row, owners)).join('|');
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...placed.map(row => {
    const item = document.createElement('li');
    const marble = catalog.get(row.id);
    const rank = placeOf(row, racers);
    item.dataset.place = String(rank);
    item.classList.toggle('dnf', !row.finished);
    item.style.setProperty('--paint', marble?.color ?? row.color);
    item.innerHTML = '<i class="ball"></i><b></b><small></small><span></span>';
    item.children[0].textContent = marble?.mark ?? '';
    item.children[1].textContent = labelFor(row, owners);
    item.children[2].textContent = row.finished ? (row.finish / 1000).toFixed(2) + ' s' : 'Did not finish · ' + percent(row) + '%';
    item.children[3].textContent = String(rank);
    return item;
  }));
}

function render(next) {
  $('room-safety').hidden = !session;
  const reset = !current || current.heat !== next.heat || current.phase !== next.phase || current.clockVersion !== next.clockVersion;
  const previousElapsed = current?.elapsed;
  const hadDrivingFocus = $('phone-lane').contains(document.activeElement);
  // A full room hides the picker. When a slot opens, lead a spectator
  // straight to it, even if the only free marble is on the sixth page.
  const newlyEligible = next.canPick && !current?.canPick;
  if ((!current || current.heat !== next.heat || newlyEligible) && next.phase === 'lobby') {
    const occupied = new Set(next.picks.map(pick => pick.id));
    const index = marbles.findIndex(marble => next.own == null ? !occupied.has(marble.id) : marble.id === next.own);
    pickPage = Math.max(0, Math.floor(index / pickPageSize));
  }
  if (reset) rankPage = 0;
  // A refused tap belongs to the screen it happened on: it must not stay over the race or the next grid.
  if (current && refused && (current.heat !== next.heat || current.phase !== next.phase)) {
    if ($('notice').textContent === refused) text($('notice'), '');
    refused = '';
  }
  // A phone that comes back to find its marble freed is told once, and can pick again.
  const freedWhileAway = !session.host && current && current.heat === next.heat && current.phase === 'lobby' && next.phase === 'lobby'
    && current.own !== null && next.own === null;
  updateMarbleSound(soundConnected === 'restored' ? null : current, next);
  if (soundConnected === 'restored') soundConnected = true;
  current = next;
  if (freedWhileAway) { refused = 'Your marble was freed while your phone was away. Pick again to race.'; text($('notice'), refused); }
  const lobby = next.phase === 'lobby';
  const racing = next.phase === 'racing';
  const finished = next.phase === 'finished';
  const host = session.host;
  const own = catalog.get(next.own);
  const owns = new Map(next.picks.map(pick => [pick.id, pick.player]));
  const away = lobby ? next.picks.filter(pick => pick.away) : [];
  const canManage = lobby && !host && next.canControl && !next.spectating && away.length > 0;
  if (showingAway && (!canManage || reset)) { showingAway = false; rankPage = 0; }
  manageAway.hidden = !canManage;
  manageAway.setAttribute('aria-expanded', String(showingAway));
  text(manageAway, showingAway ? 'Back to marbles' : 'Away · ' + away.length);
  document.querySelector('main').toggleAttribute('data-manage-away', showingAway);
  const rows = lobby ? (showingAway ? away : next.picks) : next.racers;
  const driver = next.racers.find(row => row.id === next.own);
  const leader = next.racers[0];
  $('entry').hidden = true; $('room').hidden = false; $('practice').hidden = true;
  document.querySelector('main').dataset.role = host ? 'tv' : 'phone';
  document.querySelector('main').dataset.phase = next.phase;
  document.querySelector('main').dataset.spectating = String(next.spectating || Boolean(driver?.finished));
  const choice = next.courseChoice ?? 'random', raced = next.course ?? choice;
  text($('phase-label'), lobby ? 'Marble Race · ' + courseShort(choice) : courseShort(raced) + (finished ? ' · Finish' : ' · Live'));
  $('course-panel').hidden = !lobby || !next.canControl || (!host && next.spectating) || showingAway;
  document.querySelector('main').dataset.courseControl = String(!$('course-panel').hidden);
  if (lobby && next.canControl) coursePicker.set(choice, pending.has('course'));
  const fill = next.fill !== false;
  $('fill-grid').setAttribute('aria-pressed', String(fill));
  $('fill-grid').disabled = pending.has('fill');
  text($('fill-state'), fill ? 'On' : 'Off');
  flat.setMarkerScale(host ? 1.5 : 1);
  if (next.course) { flat.setCourse(next.course); miniMap.setCourse(next.course); $('circuit').dataset.course = next.course; }
  // The headline is the best-placed player (playerWinners); a house marble that crossed first is named honestly.
  const best = (next.playerWinners ?? []).map(id => next.racers.find(row => row.id === id)).filter(Boolean);
  const soloRace = solo(next.racers);
  const winners = next.racers.some(r => r.house) && !soloRace ? best : next.racers.filter(r => r.finished && r.finish === leader?.finish);
  const winnerTitle = winners.length > 1 ? 'Dead heat!' : winners.length ? labelFor(winners[0], owns) + ' wins!' : '';
  const houseFirst = !soloRace && leader?.house && leader.finished ? 'House marble ' + leader.name + ' crossed first. ' : '';
  const driving = racing && !host && driver && !driver.finished;
  document.querySelector('main').dataset.winner = String(Boolean(winnerTitle) && !driving);
  const raceTitle = driving ? own.name : winnerTitle || (host ? 'Downhill race' : 'Race in progress');
  text($('phase-heading'), lobby ? 'Starting grid' : raceTitle);
  text($('code'), next.code);
  $('join-panel').hidden = !(host && lobby);
  if (host && lobby) {
    text($('display-join-code'), next.code);
    $('invite').hidden = !next.joinUrl;
    if (next.joinUrl) {
      const url = new URL(next.joinUrl);
      $('invite').href = url.href;
      text($('invite'), url.host);
    }
    $('qr').hidden = !next.qr;
    if (next.qr && $('qr').getAttribute('src') !== next.qr) $('qr').src = next.qr;
  }
  $('pick-panel').hidden = host || !lobby || next.spectating;
  if (!host && lobby) showPicks(next);
  const showCircuit = racing || (finished && host);
  $('circuit').hidden = !showCircuit;
  $('phone-lane').hidden = host || !racing || !driver || driver.finished;
  if (driver && !host && racing) {
    const rank = next.racers.findIndex(r => r.id === driver.id) + 1;
    text($('own-name'), 'Race position'); text($('place'), '#' + rank + ' of ' + rows.length);
    $('own-progress').style.width = Math.min(100, driver.progress * 100) + '%';
    $('own-progress').style.setProperty('--paint', own.color);
    // Gravity edition (6 December 2026): the phone only watches. It shows
    // the place, the progress line and what the marble is about to meet.
    const ahead = driver.nextHazard;
    const tip = driver.finished ? 'Across the line' : driver.recovering ? 'Back on the track in a moment' :
      ahead && ahead.etaMs <= 4000 ? ahead.name + ' ahead' : driver.sector.name;
    text($('hazard'), tip);
  }
  if (!lobby) {
    const watch = host || !driver ? leader : driver;
    text($('section-title'), watch?.sector?.name ?? 'Finish');
    const seconds = Math.floor(next.elapsed / 1000);
    text($('clock'), Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'));
  }
  text($('rank-heading'), showingAway ? 'Away players' : lobby ? 'Marbles on the grid' : finished ? 'Finish order' : 'Race order');
  rankings(rows, owns, next.phase, new Set(away.map(pick => pick.id)), lobby && next.canControl);
  const watchingWhole = host || !driver || driver.finished;
  text($('race-caption'), watchingWhole ? raceCaption(next, owns) : '');
  podium(finished && host ? next.racers : [], owns);
  let finishStatus;
  if (finished) {
    const crossed = next.racers.filter(row => row.finished).length;
    if (driver) {
      // With house marbles in the heat a player's place is counted among the players only.
      const field = rankedField(next.racers), among = field.length < rows.length;
      const place = placeOf(driver, field), of = among ? field.length + ' players' : String(rows.length);
      finishStatus = (driver.finished ? 'You finished ' + place + ' of ' + of + ' · ' + (driver.finish / 1000).toFixed(2) + ' s.'
        : 'Did not finish · ' + ordinal(place) + (among ? ' of ' + of : '') + ', ' + percent(driver) + '% of the course.');
    } else {
      finishStatus = houseFirst ? houseFirst + winnerTitle : crossed === rows.length ? 'All ' + rows.length + ' racers have finished.' : crossed + ' of ' + rows.length + ' racers crossed the line before the end.';
    }
  }
  const awayNote = away.length === 1 ? ' ' + away[0].player + '’s phone is away.' : away.length ? ' ' + away.length + ' phones are away.' : '';
  const ready = next.picks.length >= minimumMarblePicks(fill);
  const gridHelp = next.picks.length === 0 ? ' Pick a marble to start.' : !ready ? ' One more player must pick, or turn on Fill the grid.' :
    fill && next.picks.length === 1 ? ' Ready to race against five house marbles.' :
    fill && next.picks.length < 4 ? ' House marbles make it six.' : '';
  const status = lobby ? host ? next.picks.length + ' of ' + next.capacity + ' marbles ready · ' + courseLabel(choice) + '.' + gridHelp + awayNote :
    own ? 'You’re on the grid with ' + own.name + '.' + (next.canControl ? gridHelp : ' The TV host or captain starts the race.') : next.picks.length >= (next.capacity ?? marbleRaceCapacity) ? 'The grid is full. You can watch this heat.' : 'Choose a marble to join the grid.' :
    finished ? finishStatus : secondsLeft(next) !== null && !(driver?.finished && !host) ? (houseFirst || 'The winner is in. ') + 'Race ends in ' + secondsLeft(next) + '.' : driver && !host ?
    (driver.finished ? 'You finished. Watch the rest of the field.' : 'No buttons: gravity, bumps and the other marbles decide it.') :
    next.spectating ? 'Watching this heat. You can pick a marble for the next race.' : 'First across the finish line wins.';
  text($('status'), showingAway ? 'Free an away player’s marble so someone else can pick it.' : status);
  $('start').hidden = !next.canControl || !lobby;
  $('start').disabled = !ready || pending.has('start');
  $('rematch').disabled = pending.has('rematch');
  $('exit').disabled = pending.has('exit');
  $('rematch').hidden = !next.canControl || !finished;
  if (endArmed !== undefined && (endArmed !== next.heat || !racing)) endArmed = undefined;
  $('exit').hidden = !next.canControl || racing && !next.canEndEarly;
  text($('exit'), racing ? endArmed === next.heat ? 'Tap again to end the race' : 'End race early' : 'Back to games night');
  // Two polls (or an action and its follow-up poll) can carry the same physics
  // sample. Keep the phone controls live without restarting the GPU interpolation.
  const newFrame = reset || next.elapsed !== previousElapsed || next.racers.some((row, index) => {
    const before = positions[index];
    return !before || row.id !== before.id || labelFor(row, owns) !== before.name;
  });
  if ((racing || finished) && newFrame) {
    const labelled = next.racers.map(row => ({...row, name: labelFor(row, owns)}));
    sample(labelled, reset);
  }
  // A phone rides with its own marble; once it finishes (or a spectator
  // watches) it gets the whole-course view with its marble picked out.
  const course = next.course ?? undefined;
  selectScene(showCircuit, !host && driver && !driver.finished ? {view:'pov', marbleId:own.id, course} :
    !host && own ? {view:'tv', marbleId:own.id, course} : {view:'tv', course});
  if (reset || (hadDrivingFocus && !driving)) {
    const target = finished && next.canControl ? $('rematch') : $('phase-heading');
    target.focus({preventScroll:true});
  }
}

function endSession() {
  marbleAudio?.stop();
  soundOptIn = soundConnected = false;
  closeRoomSafety();
  $('room-safety').hidden = true;
  keepStream?.abort();
  clearRoomSession();
  clearNotice();
  if (!session.host) forgetPlayer(session.code);
  session = undefined; current = undefined; ordinary = undefined; clearScene();
  $('room').hidden = true; $('entry').hidden = false; $('practice').hidden = false;
  $('host-room').disabled = false;
  text($('host-room'), 'Host game');
  text($('notice'), 'This room session has ended. Join again or host a race.');
}

async function sync() {
  if (!session || goHome || document.hidden) return;
  clearTimeout(pollTimer);
  const version = ++epoch;
  const updateSession = session;
  try {
    const data = await request('/' + session.code + '/marble');
    if (version !== epoch || session !== updateSession) return;
    ordinary = undefined;
    if (current?.phase === 'racing' && current.heat === data.heat && current.clockVersion === data.clockVersion && data.phase === 'racing' && data.elapsed < current.elapsed) return;
    if (!soundConnected) soundConnected = 'restored';
    render(data);
    if (updateSession.host) {
      keeper.ask().then(available => {
        if (available && session === updateSession && !goHome) followHandover(updateSession);
      });
    }
    if ($('notice').dataset.connection === 'lost') clearNotice();
  } catch (error) {
    if (version !== epoch || session !== updateSession) return;
    soundConnected = false;
    marbleAudio?.stop();
    if ((error.status === 404 || error.restoring) && keeper.restore(updateSession, result => {
      if (result === 'confirmation-required') {
        showRoomRecoveryNotice(document.querySelector('main'), {
          onRetry:() => { if (session === updateSession && keeper.retryConfirmation(updateSession)) sync(); },
          onHome:() => { if (session === updateSession) { endSession(); normalLobby(); } },
        });
      } else if (result === 'restored') { clearRoomRecoveryNotice(); sync(); }
      else if (result === 'expired') endSession();
    })) {
      $('notice').dataset.connection = 'lost';
      text($('notice'), 'Reconnecting to the race…');
      return;
    }
    if (error.inactive) {
      if (current || joinedHere || (invited && !updateSession.host)) return normalLobby();
      try { ordinary = await request('/' + session.code); }
      catch { $('notice').dataset.connection = 'lost'; text($('notice'), 'Reconnecting to the room…'); return; }
      if (version !== epoch) return;
      const eligible = ['lobby','finished'].includes(ordinary.phase) && (session.host || ordinary.isCaptain);
      $('host-room').disabled = !eligible;
      text($('host-room'), 'Host game in room ' + session.code);
      text($('host-info'), eligible ? 'Your group keeps its room code and phones.' : 'The host or captain can open the race between games.');
    } else if (error.status === 403 || error.status === 404) {
      endSession();
    } else {
      $('notice').dataset.connection = 'lost';
      text($('notice'), 'Reconnecting to the race…');
    }
  } finally {
    if (version === epoch && session && !goHome && !document.hidden) {
      // A player who opened this entry page before the captain chose Marble
      // still follows the same room when its starting grid opens.
      pollTimer = setTimeout(sync, ordinary ? 1500 : current?.phase === 'racing' && $('notice').dataset.connection !== 'lost' ? 160 : 750);
    }
  }
}

function clearNotice() { clearRoomRecoveryNotice(); delete $('notice').dataset.connection; text($('notice'), ''); refused = ''; }

async function perform(control, operation) {
  if (pending.has(control)) return;
  pending.add(control); clearNotice();
  if (control === 'pick' && current) showPicks(current);
  else if ($(control)) $(control).disabled = true;
  try { await operation(); }
  catch (error) { refused = error.message || 'Please try again.'; text($('notice'), refused); }
  finally {
    pending.delete(control);
    if (session && !goHome) await sync();
    if (!current && $(control)) $(control).disabled = control === 'host-room' && ordinary &&
      (!['lobby','finished'].includes(ordinary.phase) || !session?.host && !ordinary.isCaptain);
  }
}

function action(type, extra = {}) {
  if (!current || !session) return;
  return perform(type, async () => {
    const updated = await request('/' + session.code + '/marble/' + type, {heat:current.heat, ...extra});
    if (type === 'exit') return normalLobby();
    if (updated?.heat && (!current || updated.heat > current.heat ||
        (updated.heat === current.heat && updated.elapsed >= current.elapsed))) render(updated);
  });
}

for (const marble of marbles) {
  const button = document.createElement('button');
  button.type = 'button'; button.dataset.pick = marble.id;
  button.innerHTML = '<i aria-hidden="true"></i><span><b></b><small></small></span>';
  button.style.setProperty('--paint', marble.color);
  button.querySelector('i').textContent = marble.mark; button.querySelector('b').textContent = marble.name;
  button.addEventListener('click', () => { if (current?.own !== marble.id) action('pick', {id: marble.id}); });
  $('picks').append(button);
}
function bindPager(back, forward, change) {
  for (const [id, alternate, step] of [[back, forward, -1], [forward, back, 1]]) {
    $(id).onclick = () => {
      const usedFocus = document.activeElement === $(id);
      change(step);
      if (usedFocus && $(id).disabled && !$(alternate).disabled) {
        $(alternate).focus({preventScroll:true});
      }
    };
  }
}
bindPager('rank-prev', 'rank-next', step => { rankPage += step; render(current); });
bindPager('previous-picks', 'next-picks', step => { pickPage += step; showPicks(current); });
for (const name of ['start','rematch']) $(name).onclick = () => action(name);
$('exit').onclick = () => {
  if (current?.phase === 'racing' && endArmed !== current.heat) { endArmed = current.heat; render(current); return; }
  endArmed = undefined;
  if (current?.phase === 'racing') return perform('exit', async () => {
    await request('/' + session.code + '/end-game', {game:ordinary?.game ?? current.game, confirm:true});
    return normalLobby();
  });
  action('exit');
};
$('host-room').onclick = () => perform('host-room', async () => {
  if (ordinary && session) {
    await request('/' + session.code + '/marble/enter', {game:ordinary.game, lobbyVersion:ordinary.lobbyVersion});
    ordinary = undefined;
  } else {
    if (session) throw new Error('Wait for your current room to reconnect before hosting.');
    const created = await request('', {mode:'classic', category:'mixed', count:5, seconds:20, marblePreview:true}, null);
    remember({code:created.code, key:created.host, host:true});
  }
});
$('join-form').onsubmit = event => {
  event.preventDefault();
  const code = parseRoomCode($('join-code').value);
  const name = $('join-name').value.trim();
  if (!code || !name) return;
  perform('join-room', async () => {
    const joined = await request('/' + code + '/join', {name, attempt:joinAttemptId(code, name)}, null);
    joinedHere = true;
    remember({code, key:joined.key, host:false, name});
    ordinary = undefined;
  });
};
$('world').addEventListener('marble-context-lost', () => {
  const key = sceneKey;
  clearScene(); sceneKey = key;
  paint();
});
reduced.addEventListener('change', () => { if (current) render(current); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { soundConnected = false; marbleAudio?.stop(); clearTimeout(pollTimer); cancelAnimationFrame(frame); }
  else { sync(); paint(); }
});
window.addEventListener('online', sync);
window.addEventListener('pagehide', () => { soundConnected = false; marbleAudio?.stop(); ++epoch; keepStream?.abort(); clearTimeout(pollTimer); clearScene(); });
window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
text($('host-info'), 'Race with 1–' + marbleRaceCapacity + ' players. House marbles can fill a small grid.');
if (invited) {
  $('join-code').value = invited;
  $('host-area').hidden = !session;
}
if (session) $('host-room').disabled = true;
async function openEntry() {
  if (session) await sync();
  // This intent comes from the explicit Host game link on the home shelf.
  // Invitations never create rooms, and an existing game is never abandoned.
  if (hostRequested && !current && !$('host-room').disabled) $('host-room').click();
}
openEntry();
