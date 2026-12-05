// Whole Relic Riot games through the real server, from the character pick to the result and the rematch.
// Scripted players choose legal moves at random from a fixed seed, and on every
// step the test checks who may act, what each screen is allowed to see, and
// that a range of wrong requests is refused without changing anything.
// Tables: free-for-all at 2, 3, 4, 8 and 12 players; Heroes v Monsters at 4, 5 and 12.
// RELIC_FULL_GAMES=<n> plays n games at each small table (default 6) and a third as many at the big ones.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {createDeck, secondShields, tableRules, CHARACTERS} from '../relic-riot-game.js';
import {openKept, sealingKey} from '../room-handover.js';

const GAMES_PER_TABLE = Math.max(1, Number(process.env.RELIC_FULL_GAMES) || 6);
const secret = 'relic-riot-full-games-test-only-sealing-key';
const sealKey = sealingKey(secret);
const characterIds = CHARACTERS.map(item => item.id);
const cardIdPattern = new RegExp(`"((?:${characterIds.join('|')})-[a-z]+-\\d+)"`, 'g');
const cardIdsIn = value => [...JSON.stringify(value ?? null).matchAll(cardIdPattern)].map(match => match[1]);

function random(seed) {
  let value = seed >>> 0 || 1;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
}

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore', 'pipe', 'pipe']});
  const log = {errors:''};
  child.stderr.on('data', chunk => {log.errors += String(chunk);});
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => {throw new Error(`Server exited ${status}: ${log.errors}`);})]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, log.errors);
  t.after(async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  });
  let requests = 0;
  async function send(path, key, body) {
    requests++;
    const response = await fetch(origin + '/api/rooms' + path, {
      method:body === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
    });
    return response;
  }
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await send(path, key, body);
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {origin, api, log, requests:() => requests};
}

async function openLive(t, server, code, key) {
  const lines = [];
  const request = get(`${server.origin}/api/rooms/${code}/live`, {headers:{'x-game-key':key}});
  request.on('error', () => {});
  t.after(() => request.destroy());
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  let buffer = '';
  response.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) lines.push(JSON.parse(line));
    }
  });
  return {lines, close:() => request.destroy()};
}

// What one screen may hold. Card identities may appear in exactly two places:
// the viewer's own hand (always their own hero's cards) and the short public
// log of cards that really were played. Anywhere else is a leak.
function assertScreen(state, {heroId, played, keys, label}) {
  const text = JSON.stringify(state);
  for (const key of keys) assert.ok(!text.includes(key), `${label}: a session key never appears in a snapshot`);
  const table = state.cardTable;
  assert.ok(table, `${label}: the table is on screen`);
  for (const field of ['deck', 'discard', 'receipts', 'activeIndex', 'turnDamage', 'eventNumber', 'table', 'sideSeats', 'lapLength']) assert.equal(table[field], undefined, `${label}: ${field}`);
  for (const player of table.players) for (const field of ['hand', 'deck', 'discard', 'turnsTaken', 'lastCharacterId']) assert.equal(player[field], undefined, `${label}: player ${field}`);
  const {hand, legalCardIds, log, latestEvent, ...rest} = table;
  assert.deepEqual(cardIdsIn({...state, cardTable:rest}), [], `${label}: no card identity outside the hand and the public log`);
  if (!heroId) assert.deepEqual(hand, [], `${label}: this screen has no hand`);
  for (const card of hand) assert.ok(card.id.startsWith(heroId + '-'), `${label}: a hand holds only its own hero’s cards`);
  for (const event of [...log, latestEvent].filter(Boolean)) {
    const {card, ...other} = event;
    assert.deepEqual(cardIdsIn(other), [], `${label}: an event names no card except the one played`);
    if (card) assert.ok(played.has(card.id), `${label}: the log shows only cards that were played (${card.id})`);
  }
  const handIds = new Set(hand.map(card => card.id));
  assert.ok(table.legalCardIds.every(id => handIds.has(id)));
}

const probesRun = new Map();
const note = name => probesRun.set(name, (probesRun.get(name) ?? 0) + 1);

async function playRoom(t, server, count, mode, GAMES, rng) {
  const api = server.api;
  const teams = mode === 'teams', rules = tableRules(mode, count);
  const names = ['Alex', 'Sam', 'Robin', 'Jo', 'Kit', 'Lee', 'Max', 'Nell', 'Oz', 'Pat', 'Quinn', 'Rae'].slice(0, count);
  const {code, host} = await api('', undefined, {mode:'relicriot', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', relicBattle:mode}, 201);
  const path = '/' + code;
  const seats = [];
  for (const name of names) {
    const {key} = await api(path + '/join', undefined, {name}, 201);
    seats.push({key, name, id:(await api(path, key)).player.id});
  }
  const keys = [host, ...seats.map(seat => seat.key)];
  const byId = new Map(seats.map(seat => [seat.id, seat]));
  const streams = await Promise.all(keys.map(key => openLive(t, server, code, key)));
  const lengths = [], arrangements = new Set(), starters = new Set();
  let actionNumber = 0;

  for (let game = 1; game <= GAMES; game++) {
    const lobby = await api(path, host);
    assert.equal(lobby.phase, 'lobby');
    assert.equal(lobby.cardTable, undefined);
    await api(path + '/advance', seats[0].key, {game:lobby.game, phase:lobby.phase, index:lobby.index});
    let tv = await api(path, host);
    assert.equal(tv.phase, 'card-table');
    const gameId = tv.cardTable.gameId;

    // The pick. Each phone makes a wish (clashes and surprises included); sometimes the last one leaves it to the deal.
    assert.deepEqual([tv.cardTable.phase, tv.cardTable.battle, tv.cardTable.characters.length, tv.cardTable.canDeal], ['picking', mode, 12, true]);
    assertScreen(tv, {heroId:null, played:new Set(), keys, label:'TV pick'});
    const wishes = new Map();
    const pickBody = (state, type, extra = {}) => ({game:state.game, gameId, turnId:state.cardTable.turnId, revision:state.cardTable.revision,
      actionId:`pick-${code}-${++actionNumber}`, type, ...extra});
    const leaveOne = rng(3) === 0;
    for (const [index, seat] of seats.entries()) {
      const own = await api(path, seat.key);
      assertScreen(own, {heroId:null, played:new Set(), keys, label:seat.name + ' pick'});
      assert.deepEqual([own.cardTable.phase, own.cardTable.hand, own.cardTable.canDeal], ['picking', [], index === 0]);
      if (index === count - 1) {
        // Wrong requests while choosing.
        await api(path + '/card-table', seat.key, pickBody(own, 'pick', {characterId:'dragon'}), 400); note('pick: no such character');
        await api(path + '/card-table', host, pickBody(own, 'pick', {characterId:'moth'}), 403); note('pick: the TV chooses a character');
        await api(path + '/card-table', seat.key, pickBody(own, 'deal'), 403); note('pick: a player who is not the captain deals');
        await api(path + '/card-table', seat.key, pickBody(own, 'play', {cardId:'moth-rattle-1'}), 400); note('pick: a card played before the deal');
        await api(path + '/card-table-pass', host, {...pickBody(await api(path, host), 'pass'), confirm:true}, 400); note('pick: a pass before the deal');
        assert.equal((await api(path, host)).cardTable.phase, 'picking');
        if (leaveOne) break;
      }
      const wish = rng(4) === 0 ? null : characterIds[rng(12)];
      const body = pickBody(own, 'pick', {characterId:wish});
      await api(path + '/card-table', seat.key, body);
      if (rng(3) === 0) { await api(path + '/card-table', seat.key, body); note('pick: double tap'); }
      wishes.set(seat.id, wish);
      const shown = await api(path, seat.key);
      if (shown.cardTable.phase === 'picking') assert.deepEqual([shown.cardTable.pickedId, shown.cardTable.pickReady], [wish, true], 'a reload shows the wish again');
    }
    tv = await api(path, host);
    if (leaveOne) {
      assert.equal(tv.cardTable.phase, 'picking', 'the game waits for the last phone');
      await api(path + '/card-table', rng(2) ? host : seats[0].key, pickBody(tv, 'deal'));
      note('pick: dealt by the TV or captain');
      tv = await api(path, host);
    }
    assert.equal(tv.cardTable.phase, 'playing', 'the cards are dealt');
    const heroOf = new Map(tv.cardTable.players.map(player => [player.id, player.heroId]));
    assert.equal(new Set(heroOf.values()).size, count, 'every player has a different character');
    const sides = tv.cardTable.players.map(player => player.side);
    const heroesCount = sides.filter(side => side === 'heroes').length;
    if (!teams) {
      // An uncontested wish is always granted in a free-for-all.
      for (const [id, wish] of wishes) if (wish && [...wishes.values()].filter(other => other === wish).length === 1) assert.equal(heroOf.get(id), wish);
      assert.deepEqual(tv.cardTable.players.map(player => player.health), Array(count).fill(12));
      assert.deepEqual(tv.cardTable.players.map(player => player.shield), count === 2 ? [0, rules.secondShield] : Array(count).fill(0));
    } else {
      assert.ok(Math.abs(2 * heroesCount - count) <= 1, 'the sides differ by one at most');
      const paired = 2 * Math.min(heroesCount, count - heroesCount);
      assert.deepEqual(sides.slice(0, paired), sides.slice(0, paired).map((_, index) => sides[index % 2]), 'the sides sit alternately');
      const small = count % 2 ? (2 * heroesCount < count ? 'heroes' : 'monsters') : null;
      if (small) assert.equal(sides[0], small, 'the smaller side has the first turn');
      // The side that moves second shares its stated shield out one at a time from its first seat.
      // So does the smaller side, which moves first in an uneven battle.
      const shareOut = secondShields(small ? rules.smallShield : rules.secondShield, Math.floor(count / 2));
      let seatOnSide = 0;
      assert.deepEqual(tv.cardTable.players.map(player => [player.health, player.shield]), tv.cardTable.players.map(player =>
        small ? (player.side === small ? [12 + rules.smallHealth, shareOut[seatOnSide++]] : [12, 0]) : [12, player.side === sides[1] ? shareOut[seatOnSide++] : 0]));
    }
    // Everyone starts with three cards and the first player has drawn one; a second duellist starts with one more.
    assert.deepEqual(tv.cardTable.players.map(player => player.handCount), [4, ...Array(count - 1).fill(3 + rules.secondCards)]);
    arrangements.add(tv.cardTable.players.map(player => player.id + ':' + player.heroId).join());
    starters.add(tv.cardTable.currentPlayerId);
    const played = new Set();
    let steps = 0, lastTurn = 0, lastRound = 1, chain = {turnId:'', cards:0, playerId:''};

    while (tv.phase !== 'finished') {
      assert.ok(++steps <= 600, 'a game never stalls');
      const table = tv.cardTable;
      assert.equal(table.phase, 'playing');
      assert.ok(table.turnNumber >= lastTurn && table.round >= lastRound && table.round <= 22);
      assert.ok(table.turnNumber <= 30 * count, 'no more turns than the storm allows');
      lastTurn = table.turnNumber; lastRound = table.round;
      const activeSeat = byId.get(table.currentPlayerId);
      assert.ok(activeSeat, 'exactly one seated player is active');
      assert.equal(table.players.find(player => player.id === activeSeat.id).eliminated, false);
      assert.equal(table.activeConnected, true);
      assert.equal(table.canPass, false);
      assertScreen(tv, {heroId:null, played, keys, label:'TV'});

      // Every phone, every step.
      const views = new Map();
      for (const seat of seats) {
        const own = await api(path, seat.key);
        views.set(seat.id, own);
        assertScreen(own, {heroId:heroOf.get(seat.id), played, keys, label:seat.name});
        const mine = own.cardTable;
        assert.deepEqual([mine.gameId, mine.turnId, mine.revision], [table.gameId, table.turnId, table.revision]);
        assert.deepEqual(mine.players, table.players, 'every screen shows the same public arena');
        assert.equal(mine.hand.length, table.players.find(player => player.id === seat.id).handCount);
        if (seat === activeSeat) {
          assert.equal(mine.legalCardIds.length, mine.hand.length);
          assert.ok(mine.hand.length >= 1 && mine.targetIds.length >= 1, 'the active player always has a move');
          assert.ok(mine.targetIds.every(id => id !== seat.id && !table.players.find(player => player.id === id).eliminated));
          if (teams) assert.ok(mine.targetIds.every(id => table.players.find(player => player.id === id).side !== table.players.find(player => player.id === seat.id).side), 'only the other side can be attacked');
          if (rules.reach) assert.ok(mine.targetIds.length <= 2 * rules.reach, 'a big free-for-all reaches two rivals each way');
          assert.ok(mine.friendIds.includes(seat.id));
          assert.equal(mine.canEnd, mine.cardsPlayed > 0);
        } else assert.deepEqual([mine.legalCardIds, mine.targetIds, mine.canEnd], [[], [], false]);
      }
      const own = views.get(activeSeat.id), mine = own.cardTable;

      // The server's private state agrees with what each phone was shown.
      if (steps === 1 || rng(6) === 0) {
        const stored = await api(path + '/keep', host);
        const hidden = openKept(sealKey, stored.room, stored.faces).room.cardTable;
        for (const player of hidden.players) {
          assert.deepEqual(views.get(player.id).cardTable.hand.map(card => card.id), player.hand);
          assert.deepEqual([...player.hand, ...player.deck, ...player.discard].sort(), createDeck(player.characterId).sort());
          const secretIds = new Set([...player.deck, ...player.hand]);
          for (const [viewerId, view] of [...views, ['tv', tv]]) {
            if (viewerId === player.id) continue;
            const {log, latestEvent, ...rest} = view.cardTable;
            for (const id of cardIdsIn({...view, cardTable:rest})) assert.ok(!secretIds.has(id), `${player.name}’s ${id} reached ${viewerId}`);
          }
        }
      }

      const envelope = (type, extra = {}) => ({game:own.game, gameId:mine.gameId, turnId:mine.turnId, revision:mine.revision,
        actionId:`full-${code}-${++actionNumber}`, type, ...extra});
      const unchanged = async name => {
        note(name);
        assert.deepEqual((await api(path, host)).cardTable, table, `${name} changed the table`);
        assert.deepEqual((await api(path, activeSeat.key)).cardTable, mine, `${name} changed the active hand`);
      };
      const refuse = async (name, route, key, body, status) => {
        await api(path + route, key, body, status);
        await unchanged(name);
      };
      const attack = mine.hand.find(card => card.requiresTarget), selfCard = mine.hand.find(card => !card.requiresTarget);
      const out = table.players.find(player => player.eliminated);
      const otherSeat = seats.find(seat => seat !== activeSeat && !table.players.find(player => player.id === seat.id).eliminated);
      const otherHand = views.get(otherSeat.id).cardTable.hand;
      const notHeld = {id:createDeck(heroOf.get(activeSeat.id)).find(id => !mine.hand.some(held => held.id === id))};
      const me = table.players.find(player => player.id === activeSeat.id);
      const ally = teams && table.players.find(player => player.id !== me.id && player.side === me.side && !player.eliminated);
      const beyond = table.players.find(player => player.id !== me.id && !player.eliminated && !mine.targetIds.includes(player.id) && (!teams || player.side !== me.side));
      const anyTarget = mine.targetIds[0];
      const probes = [
        ['TV plays a card', () => refuse('TV plays a card', '/card-table', host, envelope('play', {cardId:mine.hand[0].id, targetId:anyTarget}), 403)],
        ['no session', () => refuse('no session', '/card-table', undefined, envelope('play', {cardId:mine.hand[0].id, targetId:anyTarget}), 403)],
        ['card still in own deck', () => refuse('card still in own deck', '/card-table', activeSeat.key, envelope('play', {cardId:notHeld.id, targetId:anyTarget}), 409)],
        ['stale turn', () => refuse('stale turn', '/card-table', activeSeat.key,
          {...envelope('play', {cardId:mine.hand[0].id, targetId:anyTarget}), turnId:`${mine.gameId}:${mine.turnNumber - 1}`}, 409)],
        ['stale revision', () => refuse('stale revision', '/card-table', activeSeat.key,
          {...envelope('play', {cardId:mine.hand[0].id, targetId:anyTarget}), revision:mine.revision - 1}, 409)],
        ['earlier game', () => refuse('earlier game', '/card-table', activeSeat.key,
          {...envelope('play', {cardId:mine.hand[0].id, targetId:anyTarget}), game:own.game - 1}, 409)],
        ['player passes', () => refuse('player passes', '/card-table-pass', activeSeat.key, {...envelope('pass'), confirm:true}, 403)],
        ['TV passes a connected turn', () => refuse('TV passes a connected turn', '/card-table-pass', host, {...envelope('pass'), confirm:true}, 409)],
        ['TV pass without confirming', () => refuse('TV pass without confirming', '/card-table-pass', host, envelope('pass'), 400)],
        ['Next pressed on the TV', () => refuse('Next pressed on the TV', '/advance', host, {game:tv.game, phase:tv.phase, index:tv.index}, 409)],
        ['made-up action', () => refuse('made-up action', '/card-table', activeSeat.key, envelope('draw'), 400)],
      ];
      // A rival can be left with no cards after a long Chain; these two need one of theirs.
      if (otherHand.length) probes.push(
        ['not your turn', () => refuse('not your turn', '/card-table', otherSeat.key,
          envelope('play', {cardId:otherHand[0].id, ...(otherHand[0].requiresTarget ? {targetId:activeSeat.id} : {})}), 403)],
        ['another player’s card', () => refuse('another player’s card', '/card-table', activeSeat.key, envelope('play', {cardId:otherHand[0].id, targetId:anyTarget}), 409)]);
      if (attack) probes.push(
        ['attack yourself', () => refuse('attack yourself', '/card-table', activeSeat.key, envelope('play', {cardId:attack.id, targetId:activeSeat.id}), 400)],
        ['attack with no rival chosen', () => refuse('attack with no rival chosen', '/card-table', activeSeat.key, envelope('play', {cardId:attack.id}), 400)]);
      if (attack && ally) probes.push(['attack a teammate', () => refuse('attack a teammate', '/card-table', activeSeat.key, envelope('play', {cardId:attack.id, targetId:ally.id}), 400)]);
      if (attack && beyond) probes.push(['attack a rival out of reach', () => refuse('attack a rival out of reach', '/card-table', activeSeat.key, envelope('play', {cardId:attack.id, targetId:beyond.id}), 400)]);
      if (attack && out) probes.push(['attack a knocked-out hero', () => refuse('attack a knocked-out hero', '/card-table', activeSeat.key,
        envelope('play', {cardId:attack.id, targetId:out.id}), 400)]);
      if (selfCard) probes.push(['aim a self card at a rival', () => refuse('aim a self card at a rival', '/card-table', activeSeat.key,
        envelope('play', {cardId:selfCard.id, targetId:anyTarget}), 400)]);
      if (mine.cardsPlayed === 0) probes.push(['end before playing', () => refuse('end before playing', '/card-table', activeSeat.key, envelope('end'), 409)]);
      if (out) {
        const outView = views.get(out.id).cardTable;
        if (outView.hand.length) probes.push(['knocked-out hero plays', () => refuse('knocked-out hero plays', '/card-table', byId.get(out.id).key,
          envelope('play', {cardId:outView.hand[0].id, ...(outView.hand[0].requiresTarget ? {targetId:activeSeat.id} : {})}), 403)]);
      }
      // A fourth card: the player who has just used all three plays tries again.
      if (chain.cards === 3 && chain.playerId !== activeSeat.id) {
        const previous = views.get(chain.playerId).cardTable;
        if (previous.hand.length) {
          const card = previous.hand[0], target = card.requiresTarget ? {targetId:activeSeat.id} : {};
          await refuse('fourth card, fresh screen', '/card-table', byId.get(chain.playerId).key, envelope('play', {cardId:card.id, ...target}), 403);
          await refuse('fourth card, old turn', '/card-table', byId.get(chain.playerId).key,
            {...envelope('play', {cardId:card.id, ...target}), turnId:chain.turnId}, 409);
        }
        chain = {turnId:'', cards:0, playerId:''};
      }
      for (let tries = 0; tries < 2; tries++) await probes[rng(probes.length)][1]();

      // The real move.
      let body;
      if (mine.canEnd && rng(5) === 0) body = envelope('end');
      else {
        const card = mine.hand[rng(mine.hand.length)];
        // A helping card may name a teammate (or its owner), or nobody at all.
        const friend = card.friendly && rng(3) ? mine.friendIds[rng(mine.friendIds.length)] : undefined;
        body = envelope('play', {cardId:card.id, ...(card.requiresTarget ? {targetId:mine.targetIds[rng(mine.targetIds.length)]} : friend ? {targetId:friend} : {})});
        played.add(card.id);
      }
      await api(path + '/card-table', activeSeat.key, body);
      const after = await api(path, host);
      assert.equal(after.cardTable.revision, table.revision + 1, 'one accepted move, one revision');
      // The newest match: Return to Sender can bring a card back to be played twice in one turn, at different rivals.
      const event = after.cardTable.log.findLast(entry => entry.turnNumber === table.turnNumber
        && (body.type === 'end' ? entry.type === 'ended' : entry.type === 'played' && entry.card.id === body.cardId));
      assert.ok(event, 'the TV log tells what was played');
      assert.equal(event.playerId, activeSeat.id);
      if (body.type === 'play') assert.equal(event.targetId, body.targetId ?? null);
      chain = chain.turnId === mine.turnId ? {...chain, cards:chain.cards + (body.type === 'play')}
        : {turnId:mine.turnId, cards:Number(body.type === 'play'), playerId:activeSeat.id};

      // A double tap or a retry over a poor connection.
      if (rng(3) === 0) {
        await api(path + '/card-table', activeSeat.key, body);
        note('double tap');
        assert.deepEqual((await api(path, host)).cardTable, after.cardTable, 'a repeated request changes nothing');
        await api(path + '/card-table', activeSeat.key, {...body, actionId:body.actionId + '-again'}, 409);
        note('same move, new request ID');
        if (body.type === 'play') {
          await api(path + '/card-table', activeSeat.key, {...body, cardId:notHeld.id}, 409);
          note('request ID reused for another card');
        }
        assert.deepEqual((await api(path, host)).cardTable, after.cardTable);
      }
      tv = after;
    }

    // The result.
    const end = tv.cardTable;
    assertScreen(tv, {heroId:null, played, keys, label:'TV result'});
    assert.ok(end.winnerIds.length >= 1);
    assert.equal(end.results.length, count);
    assert.ok((teams ? ['last-side', 'storm-last', 'storm-draw'] : ['last-standing', 'storm-last', 'storm-draw']).includes(end.finishReason));
    const ranks = end.results.map(row => row.rank);
    if (teams) {
      assert.ok(end.results.every(row => row.rank === (end.winningSide === null || row.side === end.winningSide ? 1 : 2)), 'a side wins or loses together');
      assert.equal(end.winningSide === null, end.finishReason === 'storm-draw');
    } else ranks.forEach(rank => assert.equal(rank, ranks.filter(other => other < rank).length + 1));
    assert.deepEqual(end.results.filter(row => row.rank === 1).map(row => row.id).sort(), [...end.winnerIds].sort());
    assert.equal(tv.night.results.length, game, 'each finished game is recorded once');
    assert.deepEqual(new Set(tv.night.results.at(-1).winners), new Set(end.winnerIds));
    for (const seat of seats) {
      const own = await api(path, seat.key);
      assertScreen(own, {heroId:heroOf.get(seat.id), played, keys, label:seat.name + ' result'});
      assert.equal(own.rank, end.results.find(row => row.id === seat.id).rank);
      assert.deepEqual([own.cardTable.legalCardIds, own.cardTable.targetIds, own.cardTable.canEnd], [[], [], false]);
      // A finished game takes no more cards.
      if (own.cardTable.hand.length) await api(path + '/card-table', seat.key, {game:own.game, gameId:end.gameId, turnId:end.turnId,
        revision:end.revision, actionId:`late-${code}-${++actionNumber}`, type:'play', cardId:own.cardTable.hand[0].id}, 409);
    }
    note('card after the final whistle');
    assert.equal((await api(path, host)).night.results.length, game);
    lengths.push({turns:end.turnNumber, laps:end.round, moves:end.revision, storm:end.log.some(entry => entry.type === 'storm'), shared:teams ? end.winningSide === null : end.winnerIds.length > 1});

    // Rematch: a new shuffle, order and heroes.
    await api(path + '/rematch', seats[1].key, {game:tv.game, sameGame:true}, 403);
    await api(path + '/rematch', seats[0].key, {game:tv.game, sameGame:true});
    const next = await api(path, host);
    assert.deepEqual([next.phase, next.mode, next.game, next.cardTable], ['lobby', 'relicriot', tv.game + 1, undefined]);
    assert.ok(next.players.every(player => player.score === 0));
    assert.notEqual(gameId, undefined);
  }

  // Everything that was pushed to each screen during all of those games.
  await pause(100);
  for (let index = 0; index < streams.length; index++) {
    const lines = streams[index].lines.filter(line => !line.$keep && line.cardTable);
    assert.ok(lines.length > GAMES * 10, 'the stream carried the games');
    assert.ok(lines.some(line => line.cardTable.phase === 'picking'), 'the stream carried the pick as well');
    for (const line of lines) {
      const table = line.cardTable;
      const heroId = index === 0 ? null : table.players.find(player => player.id === seats[index - 1].id).heroId;
      const {hand, legalCardIds, log, latestEvent, ...rest} = table;
      assert.deepEqual(cardIdsIn({...line, cardTable:rest}), []);
      const held = new Set(hand.map(card => card.id));
      assert.ok(legalCardIds.every(id => held.has(id)));
      if (!heroId) assert.deepEqual(hand, []);
      for (const card of hand) assert.ok(card.id.startsWith(heroId + '-'), 'a stream carries only its own player’s hand');
      for (const key of keys) assert.ok(!JSON.stringify(line).includes(key));
      for (const event of [...log, latestEvent].filter(Boolean)) {
        const {card, ...other} = event;
        assert.deepEqual(cardIdsIn(other), []);
        if (card) assert.ok(card.id.startsWith(table.players.find(player => player.id === event.playerId).heroId + '-'));
      }
    }
    streams[index].close();
  }
  if (GAMES >= 4) assert.ok(arrangements.size > 1, 'rematches reshuffle seats and heroes');
  return {lengths, arrangements:arrangements.size, starters:starters.size};
}

const summary = [];
const tables = [[2, 'ffa'], [3, 'ffa'], [4, 'ffa'], [8, 'ffa'], [12, 'ffa'], [4, 'teams'], [5, 'teams'], [12, 'teams']];
for (const [count, mode] of tables) {
  const games = count <= 5 ? GAMES_PER_TABLE : Math.max(1, Math.ceil(GAMES_PER_TABLE / 3));
  const title = mode === 'teams' ? 'Heroes v Monsters' : 'free-for-all';
  test(`${games} complete ${count}-player ${title} Relic Riot games through the real server: the pick, legal play only, private hands, clean refusals`, {timeout:600_000}, async t => {
    const server = await startServer(t);
    const result = await playRoom(t, server, count, mode, games, random(20261202 + count + (mode === 'teams' ? 100 : 0)));
    assert.equal(server.log.errors, '', 'the server logged no error');
    const sorted = key => result.lengths.map(row => row[key]).sort((a, b) => a - b);
    const turns = sorted('turns'), laps = sorted('laps');
    const line = `${count} players, ${title}: ${games} games, turns ${turns[0]}–${turns.at(-1)} (median ${turns[turns.length >> 1]}), laps ${laps[0]}–${laps.at(-1)}, `
      + `storm reached in ${result.lengths.filter(row => row.storm).length}, shared wins ${result.lengths.filter(row => row.shared).length}, `
      + `${result.arrangements} seat/character arrangements, ${server.requests()} requests`;
    summary.push(line);
    t.diagnostic(line);
  });
}

test('the wrong-request checks above were all exercised', () => {
  const expected = ['not your turn', 'TV plays a card', 'no session', 'card still in own deck', 'another player’s card', 'stale turn',
    'stale revision', 'earlier game', 'player passes', 'TV passes a connected turn', 'TV pass without confirming', 'Next pressed on the TV',
    'made-up action', 'attack yourself', 'attack with no rival chosen', 'attack a knocked-out hero', 'aim a self card at a rival',
    'end before playing', 'knocked-out hero plays', 'fourth card, fresh screen', 'fourth card, old turn', 'double tap',
    'same move, new request ID', 'request ID reused for another card', 'card after the final whistle',
    'attack a teammate', 'attack a rival out of reach', 'pick: no such character', 'pick: the TV chooses a character',
    'pick: a player who is not the captain deals', 'pick: a card played before the deal', 'pick: a pass before the deal', 'pick: double tap',
    'pick: dealt by the TV or captain'];
  const missing = expected.filter(name => !probesRun.has(name));
  // The rarer situations need a few games to arise; a one-game smoke run is not held to them.
  if (GAMES_PER_TABLE >= 6) assert.deepEqual(missing, []);
  assert.ok(CHARACTERS.length === 12 && summary.length === tables.length);
});
