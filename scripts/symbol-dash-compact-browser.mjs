// Start the draft app locally and set SITE. Run with Playwright installed.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
const site = process.env.SITE || 'http://127.0.0.1:3000';
try {
  for (const viewport of [{width:320,height:480}, {width:320,height:568}, {width:360,height:640}, {width:390,height:844}, {width:640,height:300}, {width:844,height:390}]) {
    const page = await browser.newPage({viewport, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    await page.goto(site);
    for (const seconds of [20, 0]) {
      const measurements = await page.evaluate(async seconds => {
        const {quizRaceView} = await import('/quiz-race-view.js');
        const symbol = 'shape:star';
        const app = document.querySelector('#app');
        document.documentElement.classList.add('mobile-deck');
        document.body.classList.add('playing');
        const driver = {id:'driver', name:'Driver', position:1, color:'#2255ee', speed:1, distance:0};
        const data = [];
        for (const size of [6, 9, 12, 16, 0]) {
          const race = { style:'symbols', difficulty:'mixed', length:100, racers:[driver], track:'neon', questionSeconds:seconds,
            own:{position:1, distance:0, question:size?{id:size, symbols:{target:symbol,tiles:Array(size).fill(symbol)}}:null} };
          const content = quizRaceView({race, mode:'quizrace', phase:'race', player:driver, playerCount:4, isCaptain:true}, {host:false, canControl:true, icons:()=>'', sending:false});
          app.innerHTML = '<div class="game player-only" data-mode="quizrace">' + content + '</div>';
          app.scrollTop = 0;
          await new Promise(resolve=>requestAnimationFrame(resolve));
          const {width,height,offsetTop,offsetLeft} = visualViewport;
          const grid = app.querySelector('.race-symbol-grid').getBoundingClientRect();
          const buttons = Array.from(app.querySelectorAll('.race-symbol-tile')).map(el => {
            const r = el.getBoundingClientRect();
            return {size:Math.min(r.width,r.height), visible:r.left>=offsetLeft && r.top>=offsetTop && r.right<=offsetLeft+width+1 && r.bottom<=offsetTop+height+1};
          });
          data.push({size, boardHeight:grid.height, visible:buttons.every(b=>b.visible && b.size>=43.9), count:buttons.length,
            steering:!!app.querySelector('.race-steering'),
            pass:!!app.querySelector('[data-action="race-pass"]'),
            boost:!!app.querySelector('[data-kind="boost"]'),
            pause:!!app.querySelector('[data-action="clock"]')});
        }
        return data;
      }, seconds);
      for (const state of measurements) {
        assert.equal(state.count, state.size);
        assert.equal(state.pass, seconds === 0 && state.size > 0);
        assert.ok(state.steering && state.boost && state.pause, 'live controls remain available');
        assert.ok(state.visible, JSON.stringify({viewport,...state}));
        assert.equal(state.boardHeight, measurements[0].boardHeight, 'board must not grow or collapse mid-race');
      }
      console.log({viewport, seconds}, measurements);
    }
    await page.close();
  }
} finally { await browser.close(); }
