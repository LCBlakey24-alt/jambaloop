import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('More or Less validates tiers, retains rematch settings and starts queued games on Regular', async () => {
  const child = spawn(process.execPath,['server.js'], {
    cwd:new URL('..',import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:''}, stdio:['ignore','pipe','inherit'],
  });
  try {
    const [output] = await once(child.stdout,'data');
    const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
    assert.ok(origin);
    async function request(path,key,body,status=200) {
      const response = await fetch(origin+'/api/rooms'+path, {
        method:body===undefined?'GET':'POST',
        headers:{'content-type':'application/json', ...(key?{'x-game-key':key}:{})},
        body:JSON.stringify(body),
      });
      const data = response.status===204 ? undefined : await response.json();
      assert.equal(response.status,status,JSON.stringify(data));
      return data;
    }
    const settings = {mode:'moreless', category:'mixed', format:'choice', count:3, seconds:0};
    for (const moreLessDifficulty of ['expert','Easy',3,null,{},['easy']]) {
      await request('',null,{...settings,moreLessDifficulty},400);
    }
    const room = await request('',null,settings,201);
    const path = '/'+room.code;
    const players = [];
    for (const name of ['Alex','Morgan','Taylor']) players.push(await request(path+'/join',null,{name},201));
    const state = key => request(path,key ?? room.host);
    const advance = async () => {
      const {game,index,phase} = await state();
      await request(path+'/advance',room.host,{game,index,phase},204);
    };
    const configure = async tier => {
      const current = await state();
      await request(path+'/configure',room.host,{...settings,moreLessDifficulty:tier,game:current.game,lobbyVersion:current.lobbyVersion},204);
    };
    const complete = async (tier,levels) => {
      await advance();
      for (let round=0;round<3;round++) {
        for (const key of [room.host,...players.map(player=>player.key)]) {
          const view = await state(key);
          assert.equal(view.moreLessDifficulty,tier);
          assert.equal(view.phase,'moreless-vote');
          assert.ok(levels.includes(view.party.difficulty));
          for (const secret of ['values','correct','source']) assert.equal(view.party[secret],undefined);
        }
        await advance();
        assert.equal((await state()).phase,'moreless-reveal');
        await advance();
      }
      assert.equal((await state()).phase,'finished');
    };
    assert.equal((await state()).moreLessDifficulty,'regular');
    let current = await state();
    await request(path+'/configure',players[1].key,{...settings,moreLessDifficulty:'hard',game:current.game,lobbyVersion:current.lobbyVersion},403);
    await request(path+'/configure',room.host,{...settings,moreLessDifficulty:'expert',game:current.game,lobbyVersion:current.lobbyVersion},400);
    assert.equal((await state()).moreLessDifficulty,'regular');
    await complete('regular',[3,4]);

    current = await state();
    await request(path+'/rematch',room.host,{...settings,moreLessDifficulty:'easy',game:current.game},204);
    await complete('easy',[1,2]);

    current = await state();
    await request(path+'/rematch',room.host,{...settings,moreLessDifficulty:'hard',game:current.game},204);
    await complete('hard',[5,6]);
    current = await state();
    await request(path+'/rematch',room.host,{sameGame:true,game:current.game},204);
    assert.equal((await state()).moreLessDifficulty,'hard');
    await configure('medium');
    assert.equal((await state(players[0].key)).moreLessDifficulty,'medium');
    await complete('medium',[3,4]);

    current = await state();
    await request(path+'/playlist',room.host,{queue:['moreless'],game:current.game,version:current.night.version},204);
    current = await state();
    await request(path+'/playlist/next',room.host,{game:current.game,version:current.night.version},204);
    assert.equal((await state()).moreLessDifficulty,'regular');
    assert.equal((await state()).phase,'lobby');
  } finally {
    child.kill();
    await once(child,'exit');
  }
});
