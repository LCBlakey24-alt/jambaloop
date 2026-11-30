import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoomKeeper} from '../public/room-keeper.js';

const sealedCopy = {room:'fixture-room',faces:'fixture-photo-data'};
const confirmationRequired = (scope = 'group') => new Response(JSON.stringify({adultConfirmationRequired:scope,error:'Confirm After Hours.'}), {status:409});
const settle = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return {promise,resolve}; };

function fixture(t, confirmAdultAccess) {
  const storage = new Map();
  const store = {getItem:key => storage.get(key) ?? null,setItem:(key,value) => storage.set(key,value),removeItem:key => storage.delete(key)};
  for (const name of ['sessionStorage','localStorage']) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {configurable:true,value:store});
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  }
  let current = {host:true,code:'123456',key:'fixture-host'};
  const responses = [];
  const keeper = createRoomKeeper(() => current, response => responses.push(response), confirmAdultAccess);
  keeper.hold(current.code, {code:current.code,revision:1,digest:'test',...sealedCopy});
  return {keeper,responses,storage,get host() { return current; },set host(value) { current = value; }};
}

function restore(keeper, host) {
  return new Promise(resolve => assert.equal(keeper.restore(host, resolve), true));
}

test('a TV waits between temporary restore failures without losing its held copy', async t => {
  t.mock.timers.enable({apis:['Date'], now:10000});
  const host = {host:true, code:'123456', key:'fixture-host'};
  const keeper = createRoomKeeper(() => host);
  keeper.hold(host.code,{code:host.code,revision:1,room:'fixture-room',faces:'fixture-photo-data',digest:'test'});
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    assert.deepEqual(JSON.parse(request.body),{room:'fixture-room',faces:'fixture-photo-data'});
    return ++attempts === 1 ? new Response(null,{status:503,headers:{'retry-after':'5'}}) : new Response(null,{status:201});
  });
  const restore = () => new Promise(resolve => assert.equal(keeper.restore(host,resolve),true));
  assert.equal(await restore(), 'retry');
  for (let i=0; i<10; i++) assert.equal(keeper.restore(host,assert.fail),true);
  assert.equal(attempts,1,'the old draining process gets one request, even if the room polls repeatedly');
  t.mock.timers.tick(4999);
  assert.equal(keeper.restore(host,assert.fail),true);
  assert.equal(attempts,1,'honour the response’s Retry-After window');
  t.mock.timers.tick(1);
  assert.equal(await restore(),'restored');
  assert.equal(attempts,2);
});

test('an After Hours restore retries once only after an explicit declaration for that copy', async t => {
  const scopes = [];
  const {keeper,host,responses} = fixture(t, async scope => { scopes.push(scope); return true; });
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.equal(url, '/api/rooms/restore');
    assert.equal(request.headers['x-game-key'], host.key);
    requests.push(JSON.parse(request.body));
    return requests.length === 1 ? confirmationRequired() : new Response(null, {status:201});
  });
  assert.equal(await restore(keeper, host), 'restored');
  assert.deepEqual(scopes, ['group']);
  assert.deepEqual(requests, [sealedCopy,{...sealedCopy,adultConfirmed:true}]);
  assert.equal(responses.length, 1);
  assert.equal(keeper.confirmationPaused(host), false);
});

test('declining a declaration keeps the sealed copy and pauses automatic prompts until an explicit retry', async t => {
  let accepted = false, confirmations = 0, requests = 0;
  const {keeper,host,storage} = fixture(t, async () => { confirmations++; return accepted; });
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests++;
    const body = JSON.parse(request.body);
    assert.equal(body.room, sealedCopy.room);
    return body.adultConfirmed ? new Response(null, {status:201}) : confirmationRequired();
  });
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(keeper.confirmationPaused(host), true);
  assert.equal(JSON.parse(storage.get('jambaloop-room-keep')).room, sealedCopy.room);
  for (let i = 0; i < 10; i++) assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(confirmations, 1);
  assert.equal(requests, 1);
  accepted = true;
  assert.equal(keeper.retryConfirmation(host), true);
  assert.equal(await restore(keeper, host), 'restored');
  assert.equal(confirmations, 2);
  assert.equal(requests, 3);
});

test('an unavailable declaration dialog preserves recovery instead of treating consent409 as expiry', async t => {
  const {keeper,host,storage} = fixture(t);
  t.mock.method(globalThis, 'fetch', async () => confirmationRequired());
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(keeper.confirmationPaused(host), true);
  assert.equal(JSON.parse(storage.get('jambaloop-room-keep')).room, sealedCopy.room);
});

test('a repeated consent409 after approval is bounded and does not silently discard the copy', async t => {
  let confirmations = 0, attempts = 0;
  const {keeper,host,storage} = fixture(t, async () => { confirmations++; return true; });
  t.mock.method(globalThis, 'fetch', async () => { attempts++; return confirmationRequired(); });
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(confirmations, 1);
  assert.equal(attempts, 2);
  assert.equal(keeper.confirmationPaused(host), true);
  assert.equal(JSON.parse(storage.get('jambaloop-room-keep')).room, sealedCopy.room);
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(attempts, 2);
});

test('a real conflicting saved room still expires and clears its stored copy', async t => {
  const {keeper,host,storage} = fixture(t, assert.fail);
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({error:'This room code is already in use.'}), {status:409}));
  assert.equal(await restore(keeper, host), 'expired');
  assert.equal(storage.has('jambaloop-room-keep'), false);
  assert.equal(keeper.restore(host, assert.fail), false);
});

test('an in-flight declaration cannot restore a replaced session, even with the same room code', async t => {
  const prompted = deferred(), choice = deferred();
  const room = fixture(t, async () => { prompted.resolve(); return choice.promise; });
  const original = room.host, requests = [], results = [];
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests.push({body:JSON.parse(request.body),key:request.headers['x-game-key']});
    return requests.length === 1 ? confirmationRequired() : new Response(null, {status:201});
  });
  assert.equal(room.keeper.restore(original, result => results.push(result)), true);
  await prompted.promise;
  room.host = {...original,key:'replacement-host'};
  room.keeper.hold(room.host.code, {code:room.host.code,revision:2,room:'replacement-copy',digest:'new'});
  choice.resolve(true);
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(results, []);
  assert.equal(room.keeper.retryConfirmation(original), false);
  assert.equal(await restore(room.keeper, room.host), 'restored');
  assert.deepEqual(requests[1], {body:{room:'replacement-copy'},key:'replacement-host'});
});

test('a declaration cannot acknowledge a newer sealed copy in the same session', async t => {
  const prompted = deferred(), choice = deferred();
  const {keeper,host} = fixture(t, async () => { prompted.resolve(); return choice.promise; });
  const requests = [], results = [];
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests.push(JSON.parse(request.body));
    return requests.length === 1 ? confirmationRequired() : new Response(null, {status:201});
  });
  assert.equal(keeper.restore(host, result => results.push(result)), true);
  await prompted.promise;
  keeper.hold(host.code, {code:host.code,revision:2,room:'newer-copy',digest:'new'});
  choice.resolve(true);
  await settle();
  assert.equal(requests.length, 1);
  assert.deepEqual(results, []);
  assert.equal(await restore(keeper, host), 'restored');
  assert.deepEqual(requests[1], {room:'newer-copy'});
});

test('a temporary failure after approval retains scoped consent and respects Retry-After', async t => {
  t.mock.timers.enable({apis:['Date'],now:10000});
  let confirmations = 0;
  const {keeper,host} = fixture(t, async () => { confirmations++; return true; });
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests.push(JSON.parse(request.body));
    return requests.length === 1 ? confirmationRequired()
      : requests.length === 2 ? new Response(null, {status:503,headers:{'retry-after':'5'}})
        : new Response(null, {status:201});
  });
  assert.equal(await restore(keeper, host), 'retry');
  assert.equal(keeper.restore(host, assert.fail), true);
  assert.equal(requests.length, 2);
  t.mock.timers.tick(5000);
  assert.equal(await restore(keeper, host), 'restored');
  assert.equal(confirmations, 1);
  assert.deepEqual(requests, [sealedCopy,{...sealedCopy,adultConfirmed:true},{...sealedCopy,adultConfirmed:true}]);
});

test('an obsolete conflict cannot erase a replacement session copy', async t => {
  const pending = deferred();
  const room = fixture(t);
  const original = room.host, requests = [], results = [];
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests.push(JSON.parse(request.body));
    return requests.length === 1 ? pending.promise : new Response(null, {status:201});
  });
  assert.equal(room.keeper.restore(original, result => results.push(result)), true);
  room.host = {host:true,code:'654321',key:'new-host'};
  room.keeper.hold(room.host.code, {code:room.host.code,revision:1,room:'new-room-copy'});
  pending.resolve(new Response(JSON.stringify({error:'Room code in use.'}), {status:409}));
  await settle();
  assert.deepEqual(results, []);
  assert.equal(JSON.parse(room.storage.get('jambaloop-room-keep')).room, 'new-room-copy');
  assert.equal(await restore(room.keeper, room.host), 'restored');
  assert.deepEqual(requests[1], {room:'new-room-copy'});
});

test('a slow keep response cannot overwrite a replacement session with the same room code', async t => {
  const reading = deferred(), body = deferred();
  const room = fixture(t);
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    if (++requests === 1) return {status:200,ok:true,json:() => { reading.resolve(); return body.promise; }};
    assert.deepEqual(JSON.parse(request.body), {room:'replacement-copy'});
    return new Response(null, {status:201});
  });
  const asking = room.keeper.ask();
  await reading.promise;
  room.host = {...room.host,key:'new-host'};
  room.keeper.hold(room.host.code, {code:room.host.code,revision:2,room:'replacement-copy'});
  body.resolve({code:room.host.code,revision:20,room:'old-session-copy'});
  await asking;
  assert.equal(await restore(room.keeper, room.host), 'restored');
});

test('a room recovered by another TV releases its old paused recovery after a fresh keep request', async t => {
  let confirmations = 0;
  const {keeper,host} = fixture(t, async () => { confirmations++; return false; });
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (++requests === 1) return confirmationRequired();
    if (url.includes('/keep?')) return new Response(JSON.stringify({code:host.code,revision:2,room:'restored-copy',digest:'new'}));
    assert.deepEqual(JSON.parse(request.body), {room:'restored-copy'});
    return new Response(null, {status:201});
  });
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(await keeper.ask(), true);
  assert.equal(keeper.confirmationPaused(host), false);
  assert.equal(await restore(keeper, host), 'restored');
  assert.equal(confirmations, 1);
});

test('a keep request started before a declined declaration cannot resume automatic prompts', async t => {
  const oldKeep = deferred();
  let confirmations = 0, attempts = 0;
  const {keeper,host} = fixture(t, async () => { confirmations++; return false; });
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.includes('/keep?')) return oldKeep.promise;
    attempts++;
    return confirmationRequired();
  });
  const asking = keeper.ask();
  assert.equal(await restore(keeper, host), 'confirmation-required');
  oldKeep.resolve(new Response(JSON.stringify({code:host.code,revision:1,digest:'test',...sealedCopy})));
  await asking;
  assert.equal(keeper.confirmationPaused(host), true);
  assert.equal(await restore(keeper, host), 'confirmation-required');
  assert.equal(confirmations, 1);
  assert.equal(attempts, 1);
});
