import assert from 'node:assert/strict';

// Exercise the real sixteen-seat draw and one interactive phone. Keep the other
// phones connected through their normal live endpoints while checking the map.
export async function checkBloodmoonCapacity(browser, site, out) {
  const presence = new AbortController();
  const pages = [];
  const errors = [];
  async function api(path, key, data) {
    const response = await fetch(site+'/api/rooms'+path, {
      method:data ? 'POST' : 'GET',
      headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      body:data && JSON.stringify(data),
    });
    assert.ok(response.ok, await response.clone().text());
    return response.status===204 ? undefined : response.json();
  }
  try {
    const {code,host}=await api('',null,{mode:'bloodmoon',category:'mixed',count:1,seconds:0});
    const room='/'+code;
    const seats=await Promise.all(Array.from({length:16},(_,i)=>api(room+'/join',null,{
      name:'Alexandria Winterfern '+String(i+1).padStart(2,'0'),
    })));
    async function advance() {
      const state=await api(room,host);
      await api(room+'/advance',host,{game:state.game,index:state.index,phase:state.phase,lobbyVersion:state.lobbyVersion});
    }
    await advance();
    const dealt=await Promise.all(seats.map(seat=>api(room,seat.key)));
    const guard=seats[dealt.findIndex(state=>state.party.you.role==='warden')];
    assert.ok(guard);
    await Promise.all(seats.filter(seat=>seat!==guard).map(async seat=>{
      const live=await fetch(site+'/api/rooms'+room+'/live',{headers:{'x-game-key':seat.key},signal:presence.signal});
      assert.equal(live.status,200);
    }));
    async function screen(key,isHost) {
      const page=await browser.newPage({viewport:isHost?{width:1280,height:720}:{width:320,height:568},
        isMobile:!isHost,hasTouch:!isHost,reducedMotion:'reduce'});
      pages.push(page);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(({key,code,isHost})=>{
        sessionStorage.setItem('quizmas-session',JSON.stringify({key,code,host:isHost}));
        sessionStorage.setItem('jambaloop-welcomed',code);
      },{key,code,isHost});
      await page.goto(site+'/?room='+code,{waitUntil:'domcontentloaded'});
      await page.locator('.blood-game').waitFor();
      return page;
    }
    const [tv,phone]=await Promise.all([screen(host,true),screen(guard.key,false)]);
    await advance();
    const map=tv.locator('[data-blood="night"] .blood-village');
    const names=map.locator('li strong');
    await names.last().waitFor();
    assert.equal(await names.count(),16);
    const clipped=await names.evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent));
    assert.deepEqual(clipped,[],'each complete TV name must be readable');
    // Every seat is drawn, and every role (the Warden here) can tap the 15 other players: the Warden's own
    // seat is not a button on the open list, so the list looks the same on every role's phone. The Warden
    // guards themselves from inside the private brief instead.
    const buttons=phone.locator('.blood-game > .blood-night-seats button');
    await buttons.first().waitFor();
    assert.equal(await buttons.count(),16);
    assert.equal(await phone.locator('.blood-game > .blood-night-seats button[data-action="blood-pick"]').count(),15);
    assert.equal(await phone.locator('.blood-role-card [data-action="blood-pick"]',{hasText:'Guard yourself'}).count(),1);
    assert.equal(await buttons.evaluateAll(list=>list.filter(b=>{
      const box=b.getBoundingClientRect(),label=b.querySelector('.blood-seat-name').getBoundingClientRect();
      return box.height<44 || box.width<44 || label.top<box.top || label.bottom>box.bottom;
    }).length),0,'every name fits its tap target');
    const drawer=phone.locator('.blood-cipher');
    assert.ok(await drawer.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.height>=44 && r.top>=0 && r.bottom<=innerHeight;
    }),'the optional cipher has a visible full-sized opener');
    await Promise.all([tv.screenshot({path:out+'/tv-16-names.png'}),phone.screenshot({path:out+'/phone-16-names.png'})]);
    const last=phone.locator('.blood-game > .blood-night-seats button[data-action="blood-pick"]').last();
    const id=await last.getAttribute('data-id');
    await last.tap();
    await phone.locator('.blood-locked').waitFor();
    const own=(await api(room,guard.key)).party.you;
    assert.equal(own.pick,id);
    assert.equal(own.nightCipher.locked,false,'a name can be sent without opening the cipher');
    await drawer.locator('summary').tap();
    const answers=drawer.locator('[data-action="blood-cipher"]');
    const option=await answers.last().boundingBox();
    assert.ok(option.height>=44 && option.y>=0 && option.y+option.height<=568, 'last cipher answer fits the small phone');
    await answers.last().tap();
    await phone.waitForFunction(()=>!document.querySelector('[data-action="blood-cipher"]'));
    assert.equal((await api(room,guard.key)).party.you.nightCipher.locked,true);
    assert.deepEqual(errors,[]);
    console.log('PASS: 16 full-length names on 720p TV and 320px phone, last target tapped, cipher optional');
  } finally {
    presence.abort();
    await Promise.all(pages.map(page=>page.context().close()));
  }
}
