// The Night Broker's authenticated room adapter. Locker values, tips, leans and the Broker's seed stay in room.offer on
// the server; publicOffer is the only client projection. Nothing here is logged.
import {randomBytes, randomInt, randomUUID} from 'node:crypto';
import {act, createGame, nextDeadline, publicView, ranks, resolvedOfferFormat, scores, shiftDeadlines, tick} from './offer-game.js';
import {captainCovers, isConnected} from './room-presence.js';
import {roomTask} from './room-clock.js';
import {maximumPlayers} from './public/game-config.js';

const live = room => room.mode === 'offer' && Boolean(room.offer);
const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
// As Bank: the TV moves on from an away contestant; the captain makes the same move only while the TV is gone.
const mayPass = (room, key) => key === room.host || captainCovers(room, key);
const playerActions = ['pick', 'open', 'ask', 'decide', 'vote', 'claim', 'spot'];
const statusFor = code => ['FORBIDDEN', 'NOT_YOUR_TURN'].includes(code) ? 403
  : ['INVALID_ACTION', 'INVALID_LOCKER', 'INVALID_BAND', 'INVALID_CHOICE', 'INVALID_TARGET'].includes(code) ? 400 : 409;

/** Public IDs of players whose phones are connected or inside the reconnect grace. */
function presentIds(room, now = Date.now()) {
  const ids = new Set();
  for (const [key, player] of room.players) if (isConnected(room, key, now)) ids.add(player.id);
  return ids;
}

function contestantMembers(room) {
  const turn = room.offer?.turn;
  if (!turn) return [];
  const id = turn.contestant.slice(2);
  return turn.contestant.startsWith('t:') ? room.offer.teams.find(team => team.id === id)?.members ?? [] : [id];
}

/** True while every phone playing the current contestant turn is away beyond the reconnect grace. */
export function offerContestantAway(room, now = Date.now()) {
  if (!live(room) || room.offer.phase !== 'turn') return false;
  const present = presentIds(room, now);
  const members = contestantMembers(room);
  return members.length > 0 && members.every(id => !present.has(id));
}

export function clearOfferTimer(room) {
  clearTimeout(room.offerTimer);
  room.offerTimer = undefined;
}

/** Arm the one timer for the claim window or the next reveal step. Re-armed by resumeTimers after a restore. */
export function armOfferTimer(room, publish) {
  clearOfferTimer(room);
  if (!live(room)) return;
  const at = nextDeadline(room.offer);
  if (at === undefined) return;
  const game = room.game;
  room.offerTimer = setTimeout(() => roomTask(room, 'offer step', () => {
    room.offerTimer = undefined;
    if (!live(room) || room.game !== game) return;
    if (tick(room.offer, {now:Date.now(), present:presentIds(room)})) sync(room, publish);
    else armOfferTimer(room, publish);
  }), Math.max(1, at - Date.now()));
  room.offerTimer.unref?.();
}

/** Presence changed: a claim window or team vote may now be complete. Called from the presence sweep. */
export function offerPresence(room, publish) {
  if (live(room) && tick(room.offer, {now:Date.now(), present:presentIds(room)})) sync(room, publish);
}

/** A restored room: deadlines move on by the time it was away, then the timer is armed again. */
export function reviveOffer(room, gap) {
  if (live(room)) shiftDeadlines(room.offer, gap);
}

function sync(room, publish) {
  const offer = room.offer;
  room.phase = offer.phase === 'finished' ? 'finished' : offer.phase === 'turn-result' ? 'offer-result' : 'offer-turn';
  room.index = Math.max(0, offer.turnNumber - 1);
  room.opened = 0;
  room.ends = 0;
  const totals = new Map(scores(offer).map(row => [row.id, row.score]));
  for (const player of room.players.values()) player.score = totals.get(player.id) ?? 0;
  if (offer.phase === 'finished' && !room.ceremony) {
    room.ceremony = {starts:Date.now(), skipped:false};
    // No answers, so no quiz awards.
    room.awards = [];
    // Contestant draw: who has been contestant, and when, so the next draw starts with those who have waited longest.
    room.offerLast ??= new Map();
    for (const key of offer.played) if (key.startsWith('p:')) room.offerLast.set(key.slice(2), room.game);
  }
  armOfferTimer(room, publish);
  publish(room);
}

function apply(room, result, publish) {
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.offer = result.state;
  sync(room, publish);
  return [204];
}

/** Contestant draw: players who have been contestant least recently in this room go first; ties are drawn at random. */
export function drawContestants(room, count, trustedRandomInt = randomInt) {
  const last = room.offerLast instanceof Map ? room.offerLast : new Map();
  const ids = [...room.players.values()].map(player => player.id);
  for (let index = ids.length - 1; index > 0; index--) {
    const other = trustedRandomInt(index + 1);
    [ids[index], ids[other]] = [ids[other], ids[index]];
  }
  return ids.map((id, order) => ({id, order, last:last.get(id) ?? -Infinity}))
    .sort((a, b) => a.last - b.last || a.order - b.order).slice(0, Math.min(count, ids.length)).map(row => row.id);
}

export function startOffer(room, publish, {trustedRandomInt = randomInt, gameId = 'offer-' + randomUUID(), seed = randomBytes(16).toString('hex'), now = Date.now()} = {}) {
  if (room.mode !== 'offer' || room.players.size < 2 || room.players.size > maximumPlayers('offer')) throw new TypeError(`The Night Broker needs 2–${maximumPlayers('offer')} players.`);
  const players = [...room.players.values()].map(({id, name}) => ({id, name}));
  const rules = room.offerRules;
  const contestants = resolvedOfferFormat(rules, players.length) === 'draw' ? drawContestants(room, rules.draw, trustedRandomInt) : undefined;
  const state = createGame({gameId, players, rules, contestants}, {randomInt:trustedRandomInt, seed, now});
  room.ceremony = undefined;
  return apply(room, {ok:true, state, duplicate:false}, publish);
}

/** Called with the authenticated x-game-key, never an actor named in the body. */
export function submitOffer(room, key, body, publish, {trustedRandomInt = randomInt, now = Date.now()} = {}) {
  if (!room.players.has(key)) return [403, 'Join The Night Broker as a player to take an action.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This game of The Night Broker has moved on.'];
  if (!playerActions.includes(body?.type)) return [400, 'Choose one of the buttons on your phone.'];
  const result = act(room.offer, {role:'player', playerId:room.players.get(key).id}, body,
    {randomInt:trustedRandomInt, now, present:presentIds(room, now)});
  return apply(room, result, publish);
}

/** The existing /advance has already bound this request to its room game, phase and index. */
export function advanceOffer(room, key, publish, {trustedRandomInt = randomInt, now = Date.now()} = {}) {
  if (!controls(room, key)) return [403, 'Only the captain or TV host can move The Night Broker on.'];
  if (!live(room)) return [409, 'This game of The Night Broker has moved on.'];
  const offer = room.offer;
  return apply(room, act(offer, {role:'host'}, {gameId:offer.gameId, turnId:offer.turnId, revision:offer.revision,
    actionId:'advance-' + offer.revision, type:'advance'}, {randomInt:trustedRandomInt, now}), publish);
}

/** Move on from an away contestant (their turn waits, kept as it is), or finish without them. */
export function passOffer(room, key, body, publish, {trustedRandomInt = randomInt, now = Date.now()} = {}) {
  if (!mayPass(room, key)) return [403, 'Only the TV host can move on from an away contestant.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This game of The Night Broker has moved on.'];
  if (body?.confirm !== true) return [400, 'Confirm before moving on from the away contestant.'];
  return apply(room, act(room.offer, {role:'host'}, {...body, type:'pass'}, {
    randomInt:trustedRandomInt, now, allowDisconnectedPass:offerContestantAway(room, now),
  }), publish);
}

function passCopy(view, offer) {
  const turn = view.turn;
  if (!turn) return undefined;
  const key = turn.contestant.key;
  const othersFresh = offer.queue.some(entry => !offer.movedOn.includes(entry));
  const suspend = othersFresh || (offer.queue.length > 0 && !offer.movedOn.includes(key));
  return suspend
    ? {label:'Move on', warning:turn.contestant.name + ' is away. Their turn goes to the end of the queue, exactly as it is, with no penalty.'}
    : {label:'Finish without them', warning:turn.contestant.name + ' is still away and everyone else has played. They will be marked “did not play” and left out of the placings.'};
}

/** The per-viewer whitelist: the TV (host key) gets the neutral view, each phone only its own secret. */
export function publicOffer(room, key) {
  if (!live(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const viewerId = key === room.host ? null : room.players.get(key)?.id ?? null;
  const present = presentIds(room);
  const view = publicView(room.offer, viewerId, {present});
  const roster = new Map([...room.players.values()].map(player => [player.id, player]));
  view.players = view.players.map(player => ({...player, ...(roster.get(player.id)?.avatar && {avatar:roster.get(player.id).avatar})}));
  view.awayIds = view.players.filter(player => !present.has(player.id)).map(player => player.id);
  const away = offerContestantAway(room);
  view.contestantAway = away;
  const canPass = mayPass(room, key) && away && view.phase === 'turn' && !['reveal', 'done'].includes(view.turn?.stage);
  view.canPass = canPass;
  if (canPass) Object.assign(view, {pass:passCopy(view, room.offer)});
  view.canAdvance = controls(room, key) && (view.phase === 'turn-result' || view.turn?.stage === 'reveal');
  return view;
}

/** Final places for results and Game Night. Players who never took their contestant turn have no place. */
export function offerRanks(room) {
  if (!live(room) || room.offer.phase !== 'finished') return new Map();
  return ranks(room.offer);
}
