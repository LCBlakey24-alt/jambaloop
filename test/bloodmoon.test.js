import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capacityError, maximumPlayers } from '../public/game-config.js';
import { ABSTAIN, BLOODMOON_MAX, advanceBloodmoon, bloodmoonRoles, bloodmoonWhenReady, expireBloodmoon, publicBloodmoon, startBloodmoon, submitBloodmoon } from '../bloodmoon.js';

function table(size) {
  const room = { mode: 'bloodmoon', game: 1, phase: 'lobby', players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(), host: 'host', pausedAt: 0, ends: 0 };
  for (let i = 0; i < size; i++) {
    room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0 });
    room.lastSeen.set('k' + i, Date.now());
  }
  let published = 0;
  const publish = () => { published++; };
  startBloodmoon(room, publish);
  const party = room.party;
  const withRole = role => [...party.roles].filter(([, r]) => r === role).map(([key]) => key);
  const act = (key, data) => submitBloodmoon(room, key, { game: 1, night: party.night, ...data }, publish);
  const id = key => room.players.get(key).id;
  const stop = () => clearTimeout(room.deadline);
  return { room, party, publish, withRole, act, id, stop, published: () => published };
}

test('role counts for every table size', () => {
  assert.deepEqual(bloodmoonRoles(5), { vampire: 1, oracle: 1, warden: 1, villager: 2 });
  assert.deepEqual(bloodmoonRoles(7), { vampire: 1, oracle: 1, warden: 1, villager: 4 });
  assert.deepEqual(bloodmoonRoles(8), { vampire: 2, oracle: 1, warden: 1, villager: 4 });
  assert.deepEqual(bloodmoonRoles(12), { vampire: 2, oracle: 1, warden: 1, villager: 8 });
  assert.deepEqual(bloodmoonRoles(16), { vampire: 3, oracle: 1, warden: 1, villager: 11 });
  for (const size of [5, 6, 8, 12, 16]) {
    const { party, stop } = table(size);
    const dealt = {};
    for (const role of party.roles.values()) dealt[role] = (dealt[role] ?? 0) + 1;
    assert.deepEqual(dealt, bloodmoonRoles(size));
    stop();
  }
});

test('bigger villages (19 December 2026): one more vampire every five seats, up to 30 players', () => {
  const expected = { 17: 3, 18: 4, 22: 4, 23: 5, 27: 5, 28: 6, 30: 6 };
  for (const [size, vampires] of Object.entries(expected)) {
    assert.deepEqual(bloodmoonRoles(Number(size)), { vampire: vampires, oracle: 1, warden: 1, villager: Number(size) - vampires - 2 });
  }
  // Never a vampire majority at the start, and the share stays near one in five from 8 seats up.
  for (let size = 5; size <= 30; size++) {
    const { vampire } = bloodmoonRoles(size);
    assert.ok(vampire < (size - vampire), `${size}: vampires start outnumbered`);
    if (size >= 8) assert.ok(vampire / size >= .15 && vampire / size <= .25, `${size}: ${vampire} vampires`);
  }
  assert.equal(BLOODMOON_MAX, 30);
  assert.equal(maximumPlayers('bloodmoon'), 30);
  assert.match(capacityError('bloodmoon', 'individual', 31), /Bloodmoon supports up to 30 players; this room has 31/);
});

test('a full table of 30 deals every role privately and plays a night and a vote', () => {
  const { room, party, withRole, act, id, stop } = table(30);
  const dealt = {};
  for (const role of party.roles.values()) dealt[role] = (dealt[role] ?? 0) + 1;
  assert.deepEqual(dealt, { vampire: 6, oracle: 1, warden: 1, villager: 22 });
  for (const key of party.roles.keys()) act(key, { action: 'ready' });
  assert.equal(room.phase, 'blood-night');
  const vampires = withRole('vampire');
  const villagers = withRole('villager');
  const [oracle] = withRole('oracle');
  const [warden] = withRole('warden');
  // Six vampires must agree; a split bites nobody, so they line up on one name.
  for (const vampire of vampires) assert.deepEqual(act(vampire, { action: 'night', id: id(villagers[0]) }), [204]);
  act(oracle, { action: 'night', id: id(vampires[0]) });
  act(warden, { action: 'night', id: id(villagers[1]) });
  for (const villager of villagers) act(villager, { action: 'night', id: id(oracle) });
  assert.equal(room.phase, 'blood-dawn');
  assert.equal(party.dawn.victim, villagers[0]);
  // The shared view names no living role; each vampire sees exactly its five partners.
  const shared = publicBloodmoon(room, 'host');
  assert.equal(shared.seats.length, 30);
  assert.ok(shared.seats.filter(seat => seat.alive).every(seat => seat.role === undefined));
  for (const vampire of vampires) assert.equal(publicBloodmoon(room, vampire).you.mates.length, 5);
  assert.equal(publicBloodmoon(room, villagers[2]).you.mates.length, 0);
  advanceBloodmoon(room, () => {});
  advanceBloodmoon(room, () => {});
  assert.equal(room.phase, 'blood-vote');
  for (const key of party.alive) act(key, { action: 'vote', id: key === vampires[0] ? id(villagers[2]) : id(vampires[0]) });
  assert.equal(room.phase, 'blood-verdict');
  assert.equal(party.verdict.banished, vampires[0]);
  assert.equal(publicBloodmoon(room, 'host').hiding, 5);
  stop();
});

test('too few players never deals roles', () => {
  const { room, party } = table(4);
  assert.equal(room.phase, 'finished');
  assert.equal(party, undefined);
});

test('nobody but the owner ever sees a living role, pick, finding or ballot', () => {
  const { room, party, withRole, act, id, stop } = table(8);
  for (const key of party.roles.keys()) act(key, { action: 'ready' });
  assert.equal(room.phase, 'blood-night');
  const [v1, v2] = withRole('vampire');
  const [oracle] = withRole('oracle');
  const [warden] = withRole('warden');
  const villagers = withRole('villager');
  assert.deepEqual(act(v1, { action: 'night', id: id(villagers[0]) }), [204]);
  assert.deepEqual(act(oracle, { action: 'night', id: id(v1) }), [204]);
  assert.deepEqual(act(warden, { action: 'night', id: id(villagers[1]) }), [204]);

  const secret = /vampire|oracle|warden|villager/;
  for (const viewer of ['host', 'stranger', ...party.roles.keys()]) {
    const view = publicBloodmoon(room, viewer);
    const { you, counts, ...shared } = view;
    assert.ok(!secret.test(JSON.stringify(shared)), `${viewer}: the shared view names no role`);
    assert.ok(view.seats.every(seat => seat.role === undefined && !('key' in seat)));
    assert.ok(!JSON.stringify(view).includes('"k'), `${viewer}: no private player keys`);
    if (viewer === 'host' || viewer === 'stranger') assert.equal(you, undefined, 'the TV has no role of its own');
    else {
      assert.equal(you.role, party.roles.get(viewer));
      // Only vampires learn who their partners are, and what they picked.
      assert.equal(you.mates.length, you.role === 'vampire' ? 1 : 0);
      if (you.role !== 'oracle') assert.equal(you.findings, undefined);
    }
  }
  assert.equal(publicBloodmoon(room, v2).you.mates[0].pick, id(villagers[0]), 'a vampire sees their partner\'s pick');
  assert.equal(publicBloodmoon(room, 'host').done, 3, 'the TV only gets a total');
  stop();
});

test('a full game: bite, guard, oracle, vote, tie, and the village wins', () => {
  const { room, party, withRole, act, id, stop } = table(6);
  advanceBloodmoon(room, () => {});
  const [vampire] = withRole('vampire');
  const [oracle] = withRole('oracle');
  const [warden] = withRole('warden');
  const [a, b, c] = withRole('villager');

  // Night 1: the Warden guards the target, so nobody is bitten.
  // The refusal no longer says "not a vampire": shown on the phone, it would tell a neighbour this is a vampire (fix/bloodmoon-glance).
  assert.deepEqual(act(vampire, { action: 'night', id: id(vampire) }), [400, 'Choose someone else.']);
  act(vampire, { action: 'night', id: id(a) });
  act(warden, { action: 'night', id: id(a) });
  act(oracle, { action: 'night', id: id(vampire) });
  assert.deepEqual(act(oracle, { action: 'night', id: id(b) }), [204], 'a second pick is ignored');
  for (const key of [a, b, c]) act(key, { action: 'night', id: id(vampire) });
  assert.equal(room.phase, 'blood-dawn', 'the night closes once everyone has acted');
  assert.equal(publicBloodmoon(room, 'host').dawn.victim, null);
  assert.deepEqual(publicBloodmoon(room, oracle).you.findings.map(f => [f.id, f.vampire]), [[id(vampire), true]]);
  assert.equal(publicBloodmoon(room, a).you.findings, undefined);

  // Day 1: a tie banishes nobody.
  advanceBloodmoon(room, () => {});
  assert.equal(room.phase, 'blood-day');
  assert.deepEqual(act(a, { action: 'vote', id: id(b) }), [409, 'This action is no longer available.']);
  advanceBloodmoon(room, () => {});
  assert.deepEqual(act(a, { action: 'vote', id: id(a) })[0], 400, 'no voting for yourself');
  act(a, { action: 'vote', id: id(b) });
  act(b, { action: 'vote', id: id(a) });
  assert.equal(publicBloodmoon(room, 'host').verdict, undefined, 'no tally before the vote closes');
  assert.equal(publicBloodmoon(room, b).you.ballot, id(a));
  for (const key of [c, oracle, warden, vampire]) act(key, { action: 'vote', id: ABSTAIN });
  assert.equal(room.phase, 'blood-verdict');
  const tie = publicBloodmoon(room, 'host').verdict;
  assert.equal(tie.banished, null);
  assert.equal(tie.tied, true);
  assert.equal(tie.abstained, 4);

  // Night 2: the Warden may not guard the same player again; the bite lands.
  advanceBloodmoon(room, () => {});
  assert.equal(party.night, 2);
  assert.equal(act(warden, { action: 'night', id: id(a) })[0], 400);
  assert.equal(act(vampire, { action: 'night', night: 1, id: id(a) })[0], 409, 'a stale night is rejected');
  act(vampire, { action: 'night', id: id(a) });
  advanceBloodmoon(room, () => {});
  assert.equal(publicBloodmoon(room, 'host').dawn.victim.id, id(a));
  assert.equal(publicBloodmoon(room, 'host').dawn.victim.role, 'villager', 'a role is public once its owner is out');
  assert.equal(act(a, { action: 'night', id: id(b) })[0], 403, 'the bitten cannot act');

  // Day 2: the village banishes the vampire and wins.
  advanceBloodmoon(room, () => {});
  advanceBloodmoon(room, () => {});
  assert.equal(act(a, { action: 'vote', id: id(vampire) })[0], 403, 'the bitten cannot vote');
  for (const key of [b, c, oracle, warden]) act(key, { action: 'vote', id: id(vampire) });
  act(vampire, { action: 'vote', id: id(b) });
  assert.equal(publicBloodmoon(room, 'host').verdict.banished.role, 'vampire');
  advanceBloodmoon(room, () => {});
  assert.equal(room.phase, 'finished');
  const end = publicBloodmoon(room, 'host');
  assert.equal(end.winner, 'village');
  assert.ok(end.seats.every(seat => seat.role), 'every role is shown at the end');
  assert.equal(room.players.get(b).score, 400, 'a surviving winner');
  assert.equal(room.players.get(a).score, 300, 'a winner who was bitten');
  assert.equal(room.players.get(vampire).score, 0);
  stop();
});

test('vampires win when they match the village; split vampires bite nobody', () => {
  const { room, party, withRole, act, id, stop } = table(8);
  advanceBloodmoon(room, () => {});
  const [v1, v2] = withRole('vampire');
  const others = [...party.roles.keys()].filter(key => ![v1, v2].includes(key));
  act(v1, { action: 'night', id: id(others[0]) });
  act(v2, { action: 'night', id: id(others[1]) });
  advanceBloodmoon(room, () => {});
  assert.equal(publicBloodmoon(room, 'host').dawn.victim, null, 'a split bite is no bite');
  // Vampires may change their mind to agree.
  advanceBloodmoon(room, () => {}); advanceBloodmoon(room, () => {}); advanceBloodmoon(room, () => {}); advanceBloodmoon(room, () => {});
  assert.equal(room.phase, 'blood-night');
  for (let i = 0; room.phase !== 'finished' && i < 6; i++) {
    const target = others.find(key => party.alive.has(key) && party.roles.get(key) !== 'warden') ?? others.find(key => party.alive.has(key));
    act(v1, { action: 'night', id: id(others.find(key => party.alive.has(key) && key !== target)) });
    act(v1, { action: 'night', id: id(target) });
    act(v2, { action: 'night', id: id(target) });
    advanceBloodmoon(room, () => {});   // dawn
    advanceBloodmoon(room, () => {});   // day, or the end
    if (room.phase === 'finished') break;
    advanceBloodmoon(room, () => {});   // vote
    advanceBloodmoon(room, () => {});   // verdict (nobody voted)
    advanceBloodmoon(room, () => {});   // next night
  }
  assert.equal(room.phase, 'finished');
  assert.equal(publicBloodmoon(room, 'host').winner, 'vampires');
  assert.equal(room.players.get(v1).score, 400);
  stop();
});

test('late joiners watch without a role and cannot act', () => {
  const { room, act, stop } = table(6);
  room.players.set('late', { id: 'late-id', name: 'Late', score: 0 });
  assert.equal(act('late', { action: 'ready' })[0], 403);
  const view = publicBloodmoon(room, 'late');
  assert.equal(view.you, undefined);
  assert.equal(view.watching, true);
  stop();
});

test('over HTTP: the TV host state and a rival phone never carry a living role', async () => {
  const { spawn } = await import('node:child_process');
  const { once } = await import('node:events');
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const [output] = await once(server.stdout, 'data');
    const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
    const call = async (path, key, body) => {
      const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
        headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, body: response.status === 204 ? undefined : await response.json() };
    };
    const { body: { code, host } } = await call('', undefined, { mode: 'bloodmoon', category: 'mixed', count: 1, seconds: 0 });
    const keys = [];
    for (const name of ['Ada', 'Bo', 'Cy', 'Di']) keys.push((await call(`/${code}/join`, undefined, { name })).body.key);
    const lobby = (await call('/' + code, host)).body;
    const start = () => call(`/${code}/advance`, host, { game: lobby.game, phase: 'lobby', index: 0, lobbyVersion: lobby.lobbyVersion });
    assert.equal((await start()).status, 409, 'four players are not enough');
    keys.push((await call(`/${code}/join`, undefined, { name: 'Ed' })).body.key);
    const ready = (await call('/' + code, host)).body;
    assert.equal((await call(`/${code}/advance`, host, { game: ready.game, phase: 'lobby', index: 0, lobbyVersion: ready.lobbyVersion })).status, 204);
    const tv = (await call('/' + code, host)).body;
    assert.equal(tv.phase, 'blood-roles');
    assert.equal(tv.party.you, undefined);
    assert.ok(!/"role"|vampire"|oracle"|warden"|villager"/.test(JSON.stringify({ ...tv.party, counts: undefined })), 'no role in the TV state');
    const roles = [];
    for (const key of keys) {
      const own = (await call('/' + code, key)).body;
      roles.push(own.party.you.role);
      assert.ok(own.party.seats.every(seat => seat.role === undefined), 'a phone sees no one else\'s role');
    }
    assert.deepEqual(roles.sort(), ['oracle', 'vampire', 'villager', 'villager', 'warden']);
    assert.equal((await call(`/${code}/party`, host, { game: tv.game, index: 0, action: 'ready' })).status, 403, 'the TV cannot act as a player');
    for (const key of keys) assert.equal((await call(`/${code}/party`,key,{game:tv.game,action:'ready'})).status,204);
    const night = (await call('/'+code,host)).body;
    assert.equal(night.phase,'blood-night');
    const [solver,rival] = keys;
    const mine = (await call('/'+code,solver)).body.party.you.nightCipher;
    assert.equal(mine.locked,false);
    assert.equal(mine.solution,undefined);
    const attempt={game:night.game,night:night.party.night,action:'night-cipher',option:1};
    assert.equal((await call(`/${code}/party`,host,attempt)).status,403);
    assert.equal((await call(`/${code}/party`,solver,attempt)).status,204);
    assert.equal((await call(`/${code}/party`,solver,attempt)).status,409);
    const reconnected = (await call('/'+code,solver)).body;
    assert.equal(reconnected.party.you.nightCipher.locked,true);
    assert.equal(typeof reconnected.party.you.nightCipher.correct,'boolean');
    assert.equal(reconnected.party.you.cipherBonus,undefined);
    const other = (await call('/'+code,rival)).body;
    assert.equal(other.party.you.nightCipher.locked,false);
    assert.equal(other.party.you.nightCipher.correct,undefined);
    assert.equal(other.party.you.nightCipher.solution,undefined);
    const neutralNight = (await call('/'+code,host)).body;
    assert.deepEqual(neutralNight.party,night.party,'the public night snapshot is unchanged by a private puzzle');
    assert.ok(neutralNight.players.every(player=>player.score===0));
    assert.equal(neutralNight.whoIsIn,undefined);
  } finally { server.kill(); }
});

test('at the deadline, one dissenting vampire prevents a bite even in a three-vampire pack', t => {
  const {room, withRole, act, id, stop, publish}=table(13);
  t.after(stop);
  advanceBloodmoon(room,publish);
  const [v1,v2,v3]=withRole('vampire');
  const [a,b]=withRole('villager');
  for(const [v,target] of [[v1,a],[v2,a],[v3,b]]) act(v,{action:'night',id:id(target)});
  room.ends=Date.now()-1;
  expireBloodmoon(room,publish);
  assert.equal(room.phase,'blood-dawn');
  assert.equal(publicBloodmoon(room,'host').dawn.victim,null);
});

test('a fallen vampire cannot follow live partners’ current targets', t => {
  const {room, party, withRole, act, id, stop, publish}=table(13);
  t.after(stop);
  const [out,live,other]=withRole('vampire');
  party.alive.delete(out);
  party.fallen.push({key:out,how:'banished',night:0});
  advanceBloodmoon(room,publish);
  const [villager]=withRole('villager');
  act(live,{action:'night',id:id(villager)});
  assert.equal(publicBloodmoon(room,other).you.mates.find(m=>m.id===id(live)).pick,id(villager));
  assert.equal(publicBloodmoon(room,out).you.mates.find(m=>m.id===id(live)).pick,undefined);
});

test('a night hunch is advisory and appears only to the villager who made it', t => {
  const {room,party,withRole,act,id,stop,publish}=table(6);
  t.after(stop);
  advanceBloodmoon(room,publish);
  const [owner,other]=withRole('villager');
  const [vampire]=withRole('vampire');
  assert.equal(act(owner,{action:'night',id:id(owner)})[0],400);
  assert.equal(act(owner,{action:'night',id:id(vampire)})[0],204);
  assert.equal(publicBloodmoon(room,owner).you.pick,id(vampire));
  assert.equal(publicBloodmoon(room,other).you.pick,undefined);
  // No vampire, Warden or Oracle submitted. A unanimous hunch cannot bite,
  // banish, guard or inspect its subject.
  for(const key of withRole('villager')) act(key,{action:'night',id:id(vampire)});
  room.ends=Date.now()-1;
  expireBloodmoon(room,publish);
  assert.equal(room.phase,'blood-dawn');
  assert.equal(publicBloodmoon(room,'host').dawn.victim,null);
  assert.ok(party.alive.has(vampire));
  assert.deepEqual(publicBloodmoon(room,owner).you.hunch,{id:id(vampire),name:room.players.get(vampire).name,night:1});
  for(const key of ['host','stranger',vampire,...withRole('oracle'),...withRole('warden')])
    assert.equal(publicBloodmoon(room,key).you?.hunch,undefined);
  advanceBloodmoon(room,publish);
  advanceBloodmoon(room,publish);
  assert.ok(publicBloodmoon(room,owner).you.hunch);
  advanceBloodmoon(room,publish);
  advanceBloodmoon(room,publish);
  assert.equal(publicBloodmoon(room,owner).you.hunch,undefined);
  assert.equal(publicBloodmoon(room,owner).you.pick,undefined);
});

test('a presence change can close a night; a paused clock and a split pack retain their turn', t => {
  const {room, party, withRole, act, id, stop, publish}=table(8);
  t.after(stop);
  advanceBloodmoon(room,publish);
  const [absent,first,second]=withRole('villager');
  const [v1,v2]=withRole('vampire');
  for(const key of party.alive){
    if(key===absent)continue;
    const target=key===v2?second:key===first?second:first;
    act(key,{action:'night',id:id(target)});
  }
  room.lastSeen.delete(absent);
  assert.equal(bloodmoonWhenReady(room,publish),false,'vampires still have time to agree');
  room.pausedAt=Date.now();
  assert.equal(act(v2,{action:'night',id:id(first)})[0],409);
  assert.equal(bloodmoonWhenReady(room,publish),false);
  room.pausedAt=0;
  // A connected renegotiation completes the room even with a missing villager.
  assert.equal(act(v2,{action:'night',id:id(first)})[0],204);
  assert.equal(room.phase,'blood-dawn');
  assert.equal(publicBloodmoon(room,v1).you.pick,undefined);
});

test('presence expiry alone resolves when all other connected players have named someone', t => {
  const {room, party, withRole, act, id, stop, publish}=table(5);
  t.after(stop);
  advanceBloodmoon(room,publish);
  const [absent,other]=withRole('villager');
  for(const key of party.alive) if(key!==absent) act(key,{action:'night',id:id(key===other?absent:other)});
  assert.equal(room.phase,'blood-night');
  room.lastSeen.delete(absent);
  assert.equal(bloodmoonWhenReady(room,publish),true);
  assert.equal(room.phase,'blood-dawn');
});

test('Night Cipher is private, nonblocking and credits both qualifying factions, even the fallen, only at finale', t => {
  const {room,party,withRole,act,id,stop,publish,published}=table(5);
  t.after(stop);
  advanceBloodmoon(room,publish);
  const [vampire]=withRole('vampire'), [warden]=withRole('warden'), [oracle]=withRole('oracle');
  const [victim,other]=withRole('villager');
  const neutral=JSON.stringify(publicBloodmoon(room,'host'));
  const transmissions=published(), privateRecipients=[];
  const cipher=(key,option,extra={})=>submitBloodmoon(room,key,{action:'night-cipher',game:1,night:1,option,...extra},
    publish,(_room,keys)=>privateRecipients.push(keys));
  assert.equal(cipher(vampire,0,{night:0})[0],409);
  assert.equal(cipher(oracle,99)[0],400);
  assert.equal(cipher('outsider',0)[0],403);
  for(const key of [vampire,victim,oracle]){
    const draw=party.ciphers.get(key);
    assert.equal(cipher(key,draw.options.indexOf(draw.puzzle.solution))[0],204);
    assert.equal(cipher(key,0)[0],409);
    assert.equal(publicBloodmoon(room,key).you.nightCipher.correct,true);
    assert.equal(publicBloodmoon(room,key).you.cipherBonus,undefined);
    assert.equal(room.players.get(key).score,0);
  }
  assert.deepEqual(privateRecipients,[[vampire],[victim],[oracle]]);
  assert.equal(published(),transmissions,'no broadcast or public revision for a cipher submission');
  assert.equal(JSON.stringify(publicBloodmoon(room,'host')),neutral);
  assert.equal(publicBloodmoon(room,other).you.nightCipher.locked,false);
  assert.equal(publicBloodmoon(room,'host').done,0,'optional puzzles do not submit a name');

  for(const [key,target] of [[vampire,victim],[warden,warden],[oracle,vampire],[victim,vampire],[other,vampire]])
    assert.equal(act(key,{action:'night',id:id(target)})[0],204);
  assert.equal(room.phase,'blood-dawn','two unanswered puzzles never hold the night');
  assert.equal(publicBloodmoon(room,'host').dawn.victim.id,id(victim));
  assert.equal(cipher(victim,0)[0],403);
  for(const key of party.roles.keys()){
    assert.equal(room.players.get(key).score,0);
    assert.equal(publicBloodmoon(room,key).you.cipherBonus,undefined);
    assert.equal(publicBloodmoon(room,key).you.nightCipher,undefined);
  }
  advanceBloodmoon(room,publish); advanceBloodmoon(room,publish);
  for(const key of party.alive) act(key,{action:'vote',id:key===vampire?ABSTAIN:id(vampire)});
  advanceBloodmoon(room,publish);
  assert.equal(room.phase,'finished');
  assert.equal(party.winner,'village');
  for(const key of party.roles.keys()){
    const expected=key===vampire?5:key===victim?305:405;
    assert.equal(room.players.get(key).score,expected);
    assert.equal(publicBloodmoon(room,key).you.earned,expected);
    assert.equal(publicBloodmoon(room,key).you.cipherBonus,5);
  }
  advanceBloodmoon(room,publish);
  assert.equal(room.players.get(warden).score,405,'a repeated advance cannot pay twice');
});
