import assert from 'node:assert/strict';

// Exercise the real full-table draw (30 seats since 19 December 2026) and one interactive phone. Keep the other
// phones connected through their normal live endpoints while checking the map at 720p and 1080p.
export async function checkBloodmoonCapacity(browser, site, out, size = 30) {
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
    const seats=await Promise.all(Array.from({length:size},(_,i)=>api(room+'/join',null,{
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
    async function screen(key,isHost,tv={width:1280,height:720}) {
      const page=await browser.newPage({viewport:isHost?tv:{width:320,height:568},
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
    const [tv,tv1080,phone]=await Promise.all([screen(host,true),screen(host,true,{width:1920,height:1080}),screen(guard.key,false)]);
    await advance();
    for (const [label,screenPage] of [['720p',tv],['1080p',tv1080]]) {
      const map=screenPage.locator('[data-blood="night"] .blood-village');
      const names=map.locator('li strong');
      await names.last().waitFor();
      assert.equal(await names.count(),size);
      const clipped=await names.evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.textContent));
      assert.deepEqual(clipped,[],label+': each complete TV name must be readable');
      // The whole village stays on the screen: no seat below the fold, and the names stay legible from a sofa.
      const fit=await names.evaluateAll(nodes=>({bottom:Math.max(...nodes.map(n=>n.getBoundingClientRect().bottom)),
        font:Math.min(...nodes.map(n=>parseFloat(getComputedStyle(n).fontSize))),height:innerHeight}));
      assert.ok(fit.bottom<=fit.height,label+': every seat is on screen '+JSON.stringify(fit));
      // No two homes overlap (a squeezed grid once stacked the first rows on top of each other).
      const overlaps=await map.locator('li').evaluateAll(nodes=>{
        const boxes=nodes.map(n=>n.getBoundingClientRect());
        let hits=0;
        boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>{
          if (a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1) hits++;
        }));
        return hits;
      });
      assert.equal(overlaps,0,label+': homes overlap');
      const spilled=await map.locator('li').evaluateAll(nodes=>nodes.filter(n=>{
        const home=n.getBoundingClientRect(),name=n.querySelector('strong').getBoundingClientRect();
        return name.top<home.top-1 || name.bottom>home.bottom+1 || name.right>home.right+1;
      }).map(n=>n.textContent.trim()));
      assert.deepEqual(spilled,[],label+': every name stays inside its home');
      assert.ok(fit.font>=(label==='720p'?12:16),label+': names stay legible '+JSON.stringify(fit));
      console.log(label,'village of',size,JSON.stringify(fit));
    }
    // Every seat is drawn, and every role (the Warden here) can tap every other player: the Warden's own
    // seat is not a button on the open list, so the list looks the same on every role's phone. The Warden
    // guards themselves from inside the private brief instead.
    const buttons=phone.locator('.blood-game > .blood-night-seats button');
    await buttons.first().waitFor();
    assert.equal(await buttons.count(),size);
    assert.equal(await phone.locator('.blood-game > .blood-night-seats button[data-action="blood-pick"]').count(),size-1);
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
    await Promise.all([tv.screenshot({path:out+`/tv-${size}-names.png`}),tv1080.screenshot({path:out+`/tv1080-${size}-names.png`}),
      phone.screenshot({path:out+`/phone-${size}-names.png`})]);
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
    // A full-table vote used to put Continue more than 3,000 pixels down a 720p TV.
    // Use one live host connection from here, resizing it to cover both TV sizes.
    await tv1080.close();
    await tv.reload({waitUntil:'domcontentloaded'});
    await tv.locator('[data-blood="night"]').waitFor();
    async function checkResults(list) {
      await tv.locator(list+' li').last().waitFor();
      assert.equal(await tv.locator(list+' li').count(),size);
      for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
        await tv.setViewportSize({width,height});
        // The TV recomputes the sofa-distance font floor on the next animation frame after resizing.
        await tv.evaluate(async()=>{
          await document.fonts.ready;
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        });
        const fits=await tv.locator(list).evaluate(el=>{
          const panel=el.closest('.blood-game').getBoundingClientRect();
          function inside(node,box) {
            const r=node.getBoundingClientRect();
            return r.width>0 && r.height>0 && r.left>=box.left-1 && r.right<=box.right+1 &&
              r.top>=box.top-1 && r.bottom<=box.bottom+1 && r.bottom<=innerHeight+1;
          }
          const buttons=el.parentElement.querySelectorAll('.actions button');
          return buttons.length>0 && [...buttons].every(b=>inside(b,panel)) &&
            [...el.children].every(li=>inside(li,panel) && [...li.querySelectorAll('strong, b')].every(label=>
              inside(label,li.getBoundingClientRect()) && label.scrollWidth<=label.clientWidth+1));
        });
        assert.ok(fits,width+'px: '+list+' names, labels and host actions must all fit');
        if (width===1280) await tv.screenshot({path:out+'/tv-'+size+'-'+list.slice(1)+'.png'});
      }
      const phoneList=phone.locator(list);
      await phoneList.waitFor();
      assert.ok(await phoneList.evaluate(el=>{
        const box=el.getBoundingClientRect();
        el.scrollTop=el.scrollHeight;
        return box.height>0 && box.bottom<=innerHeight+1 && el.lastElementChild.getBoundingClientRect().bottom<=box.bottom+1;
      }),list+': the last result is reachable inside the phone list');
    }
    async function openVote() {
      await advance(); // dawn
      await advance(); // discussion
      await advance(); // ballot
      const state=await api(room,host);
      assert.equal(state.phase,'blood-vote');
      return (seat,id)=>api(room+'/party',seat.key,{game:state.game,index:state.index,night:state.party.night,action:'vote',id});
    }
    const vote=await openVote();
    await Promise.all(seats.map((seat,i)=>vote(seat,dealt[(i+1)%size].player.id)));
    await checkResults('.blood-tally');
    assert.equal(await tv.locator('.blood-game [data-role]').count(),0,'the tie reveals no living roles');
    for (const player of dealt.filter(state=>state.party.you.role==='vampire')) {
      await advance(); // night, with no bite
      const ballot=await openVote();
      await ballot(guard,player.player.id);
      await advance(); // close voting
    }
    await advance(); // village win
    await checkResults('.blood-cast');
    assert.deepEqual(errors,[]);
    console.log(`PASS: ${size} full-length names on 720p and 1080p TV and 320px phone, last target tapped, cipher optional`);
  } finally {
    presence.abort();
    await Promise.all(pages.map(page=>page.context().close()));
  }
}
