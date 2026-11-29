import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoomKeeper} from '../public/room-keeper.js';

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
