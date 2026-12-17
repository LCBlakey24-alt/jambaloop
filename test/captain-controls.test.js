// The captain's phone is the room's remote control (owner direction, 28 November 2026): every button it
// shows must work. Sketch Sprint and Spotlight Wheel used to show the captain "Reveal drawing", "Next
// artist", "Spin for an expert" and the like, and the server refused every one of them, because those
// games (with Rare Find and Fork in the Tracks) let only the TV host move rounds on. Now the captain moves
// every step on that the TV can, except the steps listed in public/captain-controls.js, which stay with the
// TV for a reason: there the captain's phone shows no button and says that the TV moves the step on.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { partyView } from '../public/party-views.js';
import { cardTableView } from '../public/card-table-view.js';
import { partySettings } from '../public/game-night.js';
import { cardTableModes, partyModes, questionCounts, minimumPlayers } from '../public/game-config.js';
import { captainMayMove, onlyTvMovesOn, tvOnlyStepList, tvStepNote, tvStepWithFallback } from '../public/captain-controls.js';
import { gameViews } from '../public/view-loader.js';
// Each game's view arrives on demand in the browser (public/view-loader.js); these checks draw them all.
await gameViews.loadAll();

const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
// As public/app.js: a playing captain has no button at a step held for the TV while the TV is there.
const phone = state => partyView(state, { host: false, canControl: Boolean(state.isCaptain) && !(tvStepWithFallback(state.mode, state.phase) && !state.tvAway), escape, icons: () => '', reply: '' });
const advanceButton = /data-action="advance"/;

async function withServer(run) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += String(chunk); });
  try {
    const [line] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => { throw Error('Server exited ' + code + ': ' + stderr); })]);
    const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
    assert.ok(origin, 'No server origin: ' + stderr);
    const call = async (path, key, data) => {
      const response = await fetch(origin + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
        headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
        ...(data === undefined ? {} : { body: JSON.stringify(data) }), signal: AbortSignal.timeout(10000) });
      return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
    // A room whose first player (the captain) has started the game from their phone.
    const room = async (settings, players) => {
      const made = await call('', undefined, settings);
      assert.equal(made.status, 201, JSON.stringify(made.body));
      const path = '/' + made.body.code, host = made.body.host, keys = [];
      for (let i = 0; i < players; i++) keys.push((await call(path + '/join', undefined, { name: 'Player ' + (i + 1) })).body.key);
      const state = async (key = host) => (await call(path, key)).body;
      const [captain, ...others] = keys;
      assert.equal((await state(captain)).isCaptain, true, 'the first player to join is the captain');
      const press = async (key, at, extra = {}) => call(path + '/advance', key, { game: at.game, phase: at.phase, index: at.index, ...extra });
      const lobby = await state();
      assert.equal((await press(captain, lobby, { lobbyVersion: lobby.lobbyVersion })).status, 204, 'the captain starts the game');
      const party = async (key, data) => { const at = await state(key); return call(path + '/party', key, { game: at.game, index: at.index, ...data }); };
      return { path, host, keys, captain, others, state, press, party, call, liveUrl: origin + '/api/rooms' + path + '/live' };
    };
    await run({ call, room });
  } finally { child.kill(); }
}

// The game has moved on: a different step, round or party state on the TV.
const moment = state => JSON.stringify([state.phase, state.index, state.party]);

test('only the listed steps stay with the TV host, each for a stated reason', () => {
  // Floor Time (added after PR #145) keeps its live steps with the TV: the captain is a speaker or a voter.
  // Don't Look!, Sketch Sprint and Shade (party audit, 30 November 2026): a playing captain could cut another
  // team's turn or a clue short. They stay with the TV while it is there, and fall back to the captain if not.
  assert.deepEqual(tvOnlyStepList, [['rare', 'rare-review'], ['tracks', 'party-build'],
    ['debate', 'debate-first'], ['debate', 'debate-second'], ['debate', 'debate-vote'], ['debate', 'debate-reveal'],
    ['dontlook', 'look-turn'], ['sketch', 'sketch-draw'], ['shade', 'shade-clue'], ['shade', 'shade-clue2'], ['shade', 'shade-clue3']]);
  for (const [mode, phase] of tvOnlyStepList) {
    const fallback = ['dontlook', 'sketch', 'shade'].includes(mode);
    assert.equal(tvStepWithFallback(mode, phase), fallback);
    assert.equal(captainMayMove(mode, phase, false), false, `${mode} ${phase}: not while the TV is there`);
    assert.equal(captainMayMove(mode, phase, true), fallback, `${mode} ${phase}: ${fallback ? 'the captain covers for an absent TV' : 'always the TV'}`);
  }
  for (const [mode, phase] of tvOnlyStepList) {
    assert.equal(onlyTvMovesOn(mode, phase), true);
    assert.match(tvStepNote(mode, phase), /TV host/, 'the phone says plainly that the TV moves it on');
  }
  for (const [mode, phase] of [['sketch', 'sketch-reveal'], ['shade', 'shade-reveal'], ['dontlook', 'look-result'], ['spotlight', 'spotlight-ready'], ['spotlight', 'spotlight-expert'],
    ['spotlight', 'spotlight-answer'], ['spotlight', 'spotlight-reveal'], ['rare', 'rare-write'], ['rare', 'rare-reveal'], ['tracks', 'party-placed'],
    ['tracks', 'party-reveal'], ['classic', 'question'], ['classic', 'reveal'], ['constructor', 'lobby'], ['rare', 'constructor']]) {
    assert.equal(onlyTvMovesOn(mode, phase), false, `${mode} ${phase} is the captain's to move on too`);
    assert.equal(tvStepNote(mode, phase), undefined);
  }
});

test('Sketch Sprint: the captain reveals the drawing and calls the next artist from their phone', async () => {
  await withServer(async ({ room }) => {
    const g = await room({ mode: 'sketch', format: 'choice', category: 'mixed', count: 3, seconds: 0, playStyle: 'individual' }, 3);
    const labels = [];
    for (let turn = 0; turn < 6; turn++) {
      const at = await g.state(g.captain);
      const html = phone(at);
      assert.match(html, advanceButton, `${at.phase}: the captain has a button`);
      labels.push(html.match(/data-action="advance">([^<]+)/)[1].trim());
      assert.doesNotMatch(phone(await g.state(g.others[0])), advanceButton, 'other phones never show it');
      assert.equal((await g.press(g.others[0], at)).status, 403, 'a player who is not the captain is still refused');
      const pressed = await g.press(g.captain, at);
      assert.equal(pressed.status, 204, JSON.stringify(pressed.body));
      const after = await g.state();
      assert.notEqual(moment(after), moment(at), 'the press moved the game on');
      // A second tap of the same button (or one that arrives late) is ignored, never applied to the next step.
      assert.equal((await g.press(g.captain, at)).status, 204);
      assert.equal(moment(await g.state()), moment(after), 'a stale press changes nothing');
    }
    assert.deepEqual(labels, ['Reveal drawing', 'Next artist', 'Reveal drawing', 'Next artist', 'Reveal drawing', 'Final results']);
    assert.equal((await g.state()).phase, 'finished');
  });
});

test('Spotlight Wheel: the captain spins, skips a slow turn and calls the next contestant, but never skips their own turn', async () => {
  await withServer(async ({ room }) => {
    const g = await room({ mode: 'spotlight', category: 'mixed', format: 'choice', count: 1, seconds: 0 }, 3);
    const seen = new Set();
    for (let step = 0; step < 20; step++) {
      const at = await g.state(g.captain);
      if (at.phase === 'finished') break;
      const html = phone(at);
      const ownTurn = at.phase === 'spotlight-expert' && at.party.expertTurn || at.phase === 'spotlight-answer' && at.party.contestantTurn;
      if (ownTurn) {
        // As the expert the captain advises, and as the contestant they answer: no "skip my own turn" button.
        assert.doesNotMatch(html, advanceButton, `${at.phase}: no skip button on the captain's own turn`);
        assert.equal((await g.party(g.captain, { action: at.phase === 'spotlight-expert' ? 'advice' : 'answer', option: 0 })).status, 204);
        seen.add(at.phase + ' (own turn)');
        continue;
      }
      assert.match(html, advanceButton, `${at.phase}: the captain has a button`);
      assert.equal((await g.press(g.others[0], at)).status, 403, 'a player who is not the captain is still refused');
      assert.equal((await g.press(g.captain, at)).status, 204, `${at.phase}: the captain's button works`);
      const after = await g.state();
      assert.notEqual(moment(after), moment(at));
      assert.equal((await g.press(g.captain, at)).status, 204);
      assert.equal(moment(await g.state()), moment(after), 'a stale press changes nothing');
      seen.add(at.phase);
    }
    assert.equal((await g.state()).phase, 'finished');
    for (const phase of ['spotlight-ready', 'spotlight-expert', 'spotlight-answer', 'spotlight-reveal']) assert.ok(seen.has(phase), phase);
    assert.ok(seen.has('spotlight-answer (own turn)'), 'the captain had a turn as contestant');
  });
});

test('Rare Find: the captain closes the answers and moves on after the reveal; only the TV host finishes the answer review', async () => {
  await withServer(async ({ room }) => {
    const g = await room({ mode: 'rare', category: 'mixed', count: 3, format: 'choice', seconds: 0 }, 3);
    let at = await g.state(g.captain);
    assert.equal(at.phase, 'rare-write');
    assert.match(phone(at), /data-action="advance">Close answers</);
    assert.doesNotMatch(phone(await g.state(g.others[0])), advanceButton);
    const odd = 'Zxqv not on any list';
    assert.equal((await g.party(g.others[0], { action: 'write', text: odd })).status, 204);
    assert.equal((await g.press(g.others[1], at)).status, 403, 'a player who is not the captain is still refused');
    assert.equal((await g.press(g.captain, at)).status, 204, 'the captain closes the answers for a player who has wandered off');
    at = await g.state(g.captain);
    assert.equal(at.phase, 'rare-review');
    // The review is the TV host's alone: the captain never sees the unrecognised answers or a button for them.
    assert.doesNotMatch(JSON.stringify(at), /Zxqv/);
    const html = phone(at);
    assert.doesNotMatch(html, advanceButton, 'no dead button during the review');
    assert.ok(html.includes(escape(tvStepNote('rare', 'rare-review'))), 'the captain is told the TV moves this step on');
    const refused = await g.press(g.captain, at);
    assert.equal(refused.status, 403);
    assert.equal(refused.body.error, tvStepNote('rare', 'rare-review'));
    const tv = await g.state();
    for (const row of tv.party.reviews) assert.equal((await g.call(g.path + '/party', g.host, { game: tv.game, index: tv.index, action: 'review', token: row.token, decision: 'reject' })).status, 204);
    assert.equal((await g.press(g.host, tv)).status, 204);
    at = await g.state(g.captain);
    assert.equal(at.phase, 'rare-reveal');
    assert.match(phone(at), /data-action="advance">\s*Next rarity round/);
    assert.equal((await g.press(g.captain, at)).status, 204, 'the captain starts the next round');
    const next = await g.state();
    assert.deepEqual([next.phase, next.index], ['rare-write', 1]);
    assert.equal((await g.press(g.captain, at)).status, 204);
    assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['rare-write', 1], 'a stale press changes nothing');
  });
});

test('Fork in the Tracks: the captain moves on after each placement and verdict and starts the rematch; the card vote stays with the TV', async () => {
  await withServer(async ({ room }) => {
    const g = await room({ mode: 'tracks', category: 'mixed', format: 'mixed', seconds: 0, count: 3, playStyle: 'teams', teamCount: 2 }, 3);
    const phases = new Set();
    for (let step = 0; step < 60; step++) {
      const at = await g.state(g.captain);
      phases.add(at.phase);
      const html = phone(at);
      if (at.phase === 'finished') {
        assert.match(html, /data-action="(quick-replay|choose-game)"/, 'the captain can start the next game');
        assert.equal((await g.call(g.path + '/rematch', g.captain, { game: at.game, sameGame: true })).status, 204);
        break;
      }
      if (at.phase === 'party-build') {
        assert.doesNotMatch(html, advanceButton, 'no dead button during the card vote');
        assert.ok(html.includes(escape(tvStepNote('tracks', 'party-build'))), 'the captain is told the TV can close the vote early');
        const refused = await g.press(g.captain, at);
        assert.equal(refused.status, 403);
        assert.equal(refused.body.error, tvStepNote('tracks', 'party-build'));
        for (const key of g.keys) {
          const own = await g.state(key);
          if (own.phase === 'party-build' && !own.party.driverTurn && !own.party.voted) await g.party(key, { action: 'card', step: own.party.step, option: 0 });
        }
        continue;
      }
      if (at.phase === 'party-judge') {
        assert.doesNotMatch(html, advanceButton, 'the Trolley Driver decides, not the captain');
        for (const key of g.keys) if ((await g.state(key)).party.canJudge) await g.party(key, { action: 'judge', track: 0 });
        continue;
      }
      assert.match(html, advanceButton, `${at.phase}: the captain has a button`);
      assert.doesNotMatch(phone(await g.state(g.others[0])), advanceButton, 'other phones never show it');
      assert.equal((await g.press(g.others[0], at)).status, 403, 'a player who is not the captain is still refused');
      assert.equal((await g.press(g.captain, at)).status, 204, `${at.phase}: the captain's button works`);
      assert.notEqual(moment(await g.state()), moment(at));
    }
    for (const phase of ['party-build', 'party-placed', 'party-judge', 'party-reveal', 'finished']) assert.ok(phases.has(phase), phase);
    assert.equal((await g.state()).phase, 'lobby', 'the rematch is ready');
  });
});

test('every partyView game: each captain button moves the game on and each end screen lets the captain play again', async () => {
  await withServer(async ({ room }) => {
    const problems = [];
    // Hot Potato runs on its countdown. Retained-hand tables, Bank and Pinfall Party use their
    // own renderers and authenticated actions. The dedicated tests below and
    // card-table-http/bank-http/strike-http cover their start/turn/result/rematch controls; The Night Broker's contestant acts on
    // their phone too, and the-offer-http covers its captain Next and rematch. Turnbuckle Tussle's bouts run on the server's
    // bell and its own authenticated actions (test/slam-deck-http.test.js).
    for (const mode of partyModes.filter(id => !['potato', 'bank', 'strike', 'offer', 'slamdeck', ...cardTableModes].includes(id))) {
      const g = await room({ ...partySettings(mode), count: questionCounts(mode, 'choice', 'mixed')[0], seconds: 0 }, Math.max(4, minimumPlayers(mode)));
      const stepLimit = mode === 'gridgambit' ? 36 * 3 + 1 : 60;
      for (let step = 0; step < stepLimit; step++) {
        const at = await g.state(g.captain);
        const html = phone(at);
        for (const key of g.others) if (advanceButton.test(phone(await g.state(key)))) problems.push(`${mode} ${at.phase}: a player who is not the captain has a button`);
        if (at.phase === 'finished') {
          if (!/data-action="(quick-replay|choose-game)"/.test(html)) problems.push(`${mode}: the end screen has no way for the captain to play again`);
          break;
        }
        const before = moment(await g.state());
        if (advanceButton.test(html)) {
          if (!captainMayMove(mode, at.phase, at.tvAway)) problems.push(`${mode} ${at.phase}: a button for a step only the TV moves on`);
          const pressed = await g.press(g.captain, at);
          if (pressed.status !== 204) problems.push(`${mode} ${at.phase}: the captain's button was refused (${pressed.status} ${pressed.body?.error})`);
          else if (moment(await g.state()) === before) problems.push(`${mode} ${at.phase}: the captain's button did nothing`);
          else continue;
        }
        // No captain button here: move on as the TV and the players would.
        const tv = await g.state();
        if (mode === 'gridgambit' && ['grid-pick','grid-question'].includes(tv.phase)) {
          const seats = await Promise.all(g.keys.map(key => g.state(key)));
          const active = g.keys[seats.findIndex(seat => seat.party.isActive)];
          assert.ok(active, 'one connected seat owns the Grid turn');
          const {turn,board,selected} = tv.party;
          const action = tv.phase === 'grid-pick'
            ? {action:'pick', turn, tile:board.flatMap(column => column.tiles).find(tile => !tile.used).id}
            : {action:'answer', turn, tile:selected.id, option:0};
          assert.equal((await g.party(active, action)).status,204);
          continue;
        }
        await g.press(g.host, tv);
        if (moment(await g.state()) !== before) continue;
        if (tv.phase === 'rare-review') for (const row of tv.party.reviews ?? []) await g.call(g.path + '/party', g.host, { game: tv.game, index: tv.index, action: 'review', token: row.token, decision: 'reject' });
        for (const key of g.keys) if ((await g.state(key)).party?.canJudge) await g.party(key, { action: 'judge', track: 0 });
        if (moment(await g.state()) === before) { problems.push(`${mode} ${tv.phase}: stuck`); break; }
      }
      if (mode === 'gridgambit') assert.equal((await g.state()).phase, 'finished');
    }
    assert.deepEqual(problems, []);
  });
});

for (const mode of cardTableModes) {
  test(`${mode}: cardTableView exposes usable private controls and captain replay without an advance bypass`, async () => {
    await withServer(async ({room}) => {
      const g = await room({...partySettings(mode), seconds:0}, minimumPlayers(mode));
      const cardPhone = (state, selection) => cardTableView(state, {host:false, canControl:Boolean(state.isCaptain), escape, icons:() => '', selection});
      let captain = await g.state(g.captain);
      assert.equal(captain.phase, 'card-table');
      assert.equal(captain.party, undefined);
      assert.doesNotMatch(cardPhone(captain), advanceButton);
      assert.equal((await g.press(g.captain, captain)).status,409);
      assert.equal((await g.press(g.host, await g.state())).status,409);
      if (captain.cardTable.phase === 'picking') {
        // Relic Riot opens with its pick: only the captain's phone may deal, and dealing is not an advance bypass.
        assert.match(cardPhone(captain), /data-action="table-deal"/);
        for (const key of g.others) assert.doesNotMatch(cardPhone(await g.state(key)), /data-action="table-deal"/);
        const table = captain.cardTable;
        assert.equal((await g.call(g.path + '/card-table', g.captain, {game:captain.game, gameId:table.gameId, turnId:table.turnId,
          revision:table.revision, actionId:'captain-deal', type:'deal'})).status, 204);
        captain = await g.state(g.captain);
        assert.equal(captain.cardTable.phase, 'playing');
      }
      let actions = 0;
      while (captain.phase !== 'finished') {
        const seats = await Promise.all(g.keys.map(key => g.state(key)));
        const index = seats.findIndex(seat => seat.player.id === seat.cardTable.currentPlayerId);
        assert.ok(index >= 0);
        const current = seats[index], table = current.cardTable;
        const card = table.hand.find(card => table.legalCardIds.includes(card.id));
        const selection = card ? {cardId:card.id, ...(card.requiresTarget ? {targetId:table.targetIds[0]} : {}),
          ...(['wild','draw4'].includes(card.kind) ? {colour:'teal'} : {})} : undefined;
        const type = card ? 'play' : table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw';
        const html = cardPhone(current,selection);
        assert.match(html,new RegExp(`data-action="table-${type}"(?![^>]* disabled)`), 'the required action is enabled on its owner’s phone');
        assert.doesNotMatch(html,advanceButton);
        for (const waiting of seats.filter((_,seatIndex) => seatIndex !== index)) {
          assert.doesNotMatch(cardPhone(waiting),/data-action="table-(play|draw|keep|end)"/, 'another phone has only inspect controls');
        }
        assert.equal((await g.call(g.path + '/card-table',g.keys[index],{game:current.game,gameId:table.gameId,
          turnId:table.turnId,revision:table.revision,actionId:`captain-card-${actions}`,type,...selection})).status,204);
        captain = await g.state(g.captain);
        assert.ok(++actions <= 800);
      }
      assert.match(cardPhone(captain),/data-action="quick-replay"/);
      assert.match(cardPhone(captain),/data-action="choose-game"/);
      assert.doesNotMatch(cardPhone(await g.state(g.others[0])),/data-action="(quick-replay|choose-game)"/);
      assert.equal((await g.call(g.path + '/rematch',g.captain,{game:captain.game,sameGame:true})).status,204);
      assert.equal((await g.state()).phase,'lobby');
      assert.equal((await g.state()).cardTable,undefined);
    });
  });
}

test('Floor Time: the captain cannot end a speech, close the vote or skip the verdict; the TV host can', async () => {
  await withServer(async ({ room }) => {
    const g = await room({ ...partySettings('debate'), count: 1, seconds: 0 }, minimumPlayers('debate'));
    const seen = [];
    for (let step = 0; step < 12; step++) {
      const at = await g.state();
      if (at.phase === 'finished') break;
      if (at.phase === 'debate-vote') for (const key of g.keys) if ((await g.state(key)).party?.canVote) await g.party(key, { action: 'vote', side: 0 });
      const now = await g.state();
      if (now.phase === 'finished') break;
      if (onlyTvMovesOn('debate', now.phase)) {
        seen.push(now.phase);
        const refused = await g.press(g.captain, now);
        assert.equal(refused.status, 403, `the captain is refused at ${now.phase}`);
        assert.match(refused.body.error, /TV host/);
        assert.equal(moment(await g.state()), moment(now), `${now.phase} does not move for the captain`);
      }
      const before = moment(await g.state());
      assert.equal((await g.press(g.host, now)).status, 204, `the TV host moves ${now.phase} on`);
      if (moment(await g.state()) === before) break;
    }
    assert.ok(seen.includes('debate-first') && seen.includes('debate-second'), 'both speeches were checked: ' + seen.join(','));
  });
});

// Party audit, 30 November 2026: a playing captain could end another team's Don't Look! turn, close a Sketch
// Sprint drawing right after their own correct guess, or close a Shade clue early. With the TV connected only
// the TV moves these steps on; once the TV goes away the captain covers for it, so the room never sticks.
test('Don\'t Look!, Sketch Sprint and Shade: the captain cannot cut a turn short while the TV is there', async () => {
  const { get } = await import('node:http');
  await withServer(async ({ room }) => {
    for (const [settings, players, phase] of [
      [{ mode: 'dontlook', category: 'mixed', count: 1, seconds: 0, playStyle: 'individual' }, 4, 'look-turn'],
      [{ mode: 'sketch', format: 'choice', category: 'mixed', count: 3, seconds: 0, playStyle: 'individual' }, 3, 'sketch-draw'],
      [{ mode: 'shade', category: 'mixed', count: 1, seconds: 0, playStyle: 'individual' }, 3, 'shade-clue'],
    ]) {
      const g = await room(settings, players);
      for (let i = 0; i < 6 && (await g.state()).phase !== phase; i++) await g.press(g.host, await g.state());
      const at = await g.state();
      assert.equal(at.phase, phase, settings.mode + ' reached ' + phase);
      // The TV opens its live stream.
      const stream = await new Promise((done, fail) => {
        const request = get(g.liveUrl, { headers: { 'x-game-key': g.host } }, response => done({ response, request }));
        request.on('error', fail);
      });
      try {
        await new Promise(done => setTimeout(done, 200));
        const captainView = await g.state(g.captain);
        assert.equal(captainView.tvAway, undefined, settings.mode + ': the TV is there');
        assert.equal(advanceButton.test(phone(captainView)), false, settings.mode + ': the captain has no button while the TV is there');
        assert.equal((await g.press(g.captain, at)).status, 403, settings.mode + ': the server refuses the captain');
        assert.equal((await g.state()).phase, phase, settings.mode + ': still on the same step');
      } finally {
        stream.request.destroy();
      }
      await new Promise(done => setTimeout(done, 200));
      const away = await g.state(g.captain);
      assert.equal(away.tvAway, true, settings.mode + ': the TV has gone');
      assert.equal((await g.press(g.captain, at)).status, 204, settings.mode + ': the captain covers for the absent TV');
      assert.notEqual((await g.state()).phase + (await g.state()).index, at.phase + at.index, settings.mode + ': the step moved on');
    }
  });
});
