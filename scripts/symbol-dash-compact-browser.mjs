// Symbol Dash on every phone shape. Start the app locally and set SITE.
// In a real room, at every width and height, nothing in reach of a thumb leaves the screen and every one of the
// sixteen squares is at least 44 px, with short words and with the longest names and messages. The board keeps one
// size from the first grid to the last, and between grids. That holds for the captain with the TV away as well, whose
// "End game early" card lies over the game's name in the top bar.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
const site = process.env.SITE || 'http://127.0.0.1:3000';
try {
  const api = async (path, key, data) => {
    const response = await fetch(site+'/api/rooms'+path, {method:data?'POST':'GET',
      headers:{'content-type':'application/json', ...(key?{'x-game-key':key}:{})}, body:data?JSON.stringify(data):undefined});
    assert.ok(response.ok, path+': '+response.status);
    return response.status === 204 ? undefined : response.json();
  };
  const heights = [480, 533, 568, 600, 640, 667, 700, 740, 741, 760, 800, 844, 882, 932];
  const portrait = [320, 344, 360, 390, 412, 430].flatMap(width => heights.filter(height => height/width > 1.3 && height/width < 2.7).map(height => [width, height]));
  const landscape = [[568,320], [640,300], [640,360], [667,375], [740,360], [780,344], [844,390], [882,344], [915,412], [932,430]];
  async function sweep(seat, raceQuestionSeconds, shapes, tvAway = false) {
    const {code, host} = await api('', null, {mode:'quizrace', category:'mixed', format:'choice', count:5, seconds:0,
      raceLength:'long', raceDifficulty:'expert', raceQuestionSeconds});
    const seats = [];
    for (const name of ['Ada', 'Bo']) seats.push(await api('/'+code+'/join', null, {name}));
    const context = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
    await context.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), {code, key:seats[seat].key, host:false});
    const page = await context.newPage();
    await page.goto(site);
    await page.locator('.game.player-only').waitFor();
    const tvStream = tvAway ? undefined : new AbortController();
    if (tvStream) fetch(site+'/api/rooms/'+code+'/live', {signal:tvStream.signal, headers:{'x-game-key':host}})
      .then(async response => { assert.ok(response.ok, 'the TV stream: '+response.status); for await (const chunk of response.body) void chunk; }).catch(error => { if (error.name !== 'AbortError') throw error; });
    const {game, phase, index, lobbyVersion} = await api('/'+code, host);
    await api('/'+code+'/advance', host, {game, phase, index, lobbyVersion});
    await page.locator('.race-symbol-tile').first().waitFor({timeout:15000});
    // The TV: a second screen that holds its live stream open, or nothing, until the captain's phone is told it has gone.
    if (tvAway) await page.locator('.captain-end-game').waitFor({timeout:45000});
    let smallest = Infinity;
    for (const [width, height] of shapes) {
      await page.setViewportSize({width, height});
      await page.waitForFunction(h => innerHeight === h && getComputedStyle(document.documentElement).getPropertyValue('--phone-height').trim() === h+'px', height);
      for (const long of [false, true]) {
        // Set the words, measure and put them back in one task, between two updates from the server.
        const seen = await (await page.waitForFunction(long => {
          const tiles = [...document.querySelectorAll('.race-symbol-tile')];
          if (tiles.length !== 16) return false;
          const words = [['.race-symbol-target strong','SEMICIRCLE'], ['[data-race-alert]','🛡 Your shield stopped Bartholomew Longname X!'],
            ['.is-boost small','ARMED · match now!'], ['.is-ram small','3 left · hit Bartholomew Longname X']]
            .map(([selector, text]) => ({node:document.querySelector(selector), text}));
          for (const word of words) { word.was = word.node.textContent; if (long) word.node.textContent = word.text; else if (word.node.matches('[data-race-alert]')) word.node.textContent = ''; }
          const controls = [...tiles, ...document.querySelectorAll('.race-powers button, .race-pass, .race-phone > [data-action="clock"], .race-steering button')].map(node => node.getBoundingClientRect());
          const app = document.querySelector('#app');
          const seen = {square:Math.min(...tiles.map(tile => Math.min(tile.offsetWidth, tile.offsetHeight))), count:controls.length,
            card:Boolean(document.querySelector('.captain-end-game')),
            bottom:Math.max(...controls.map(box => box.bottom)), right:Math.max(...controls.map(box => box.right)), scroll:app.scrollHeight-app.clientHeight};
          // Six, nine and twelve squares, and the moment between grids, leave the board and the powers where they are.
          const grid = document.querySelector('.race-symbol-grid'), powers = document.querySelector('.race-powers');
          const place = () => { const box = grid.getBoundingClientRect(); return [box.top, box.bottom, powers.getBoundingClientRect().top].map(Math.round).join(); };
          const full = place(), size = grid.dataset.size;
          seen.moved = [6, 9, 12, 0].filter(count => {
            grid.replaceChildren(...tiles.slice(0, count)); grid.dataset.size = count || size; grid.classList.toggle('is-empty', !count);
            return place() !== full;
          });
          grid.replaceChildren(...tiles); grid.dataset.size = size; grid.classList.remove('is-empty');
          for (const word of words) word.node.textContent = word.was;
          return seen;
        }, long, {polling:30, timeout:8000})).jsonValue();
        const where = JSON.stringify({width, height, long, seat, raceQuestionSeconds, ...seen});
        assert.equal(seen.count, 22 + (raceQuestionSeconds ? 0 : 1) + (seat ? 0 : 1), 'Every control is drawn: '+where);
        assert.ok(seen.square >= 44, 'Squares are big enough to tap: '+where);
        assert.ok(seen.bottom <= height && seen.right <= width && seen.scroll <= 1, 'Nothing leaves the screen: '+where);
        assert.deepEqual(seen.moved, [], 'The board never changes size or place: '+where);
        assert.equal(seen.card, tvAway, 'The TV-away card is there only when the TV is: '+where);
        smallest = Math.min(smallest, seen.square);
      }
    }
    if (tvAway) {
      const covered = async (selector, name) => assert.deepEqual(await page.evaluate(selector => [...document.querySelectorAll(selector)].filter(node => {
        const box = node.getBoundingClientRect(), top = document.elementFromPoint((box.left+box.right)/2, (box.top+box.bottom)/2);
        return box.width < 44 || box.height < 43 || !node.contains(top);
      }).map(node => node.textContent.trim()), selector), [], name);
      for (const [width, height] of [shapes[0], shapes.at(-1)]) {
        await page.setViewportSize({width, height});
        await page.waitForFunction(h => innerHeight === h && getComputedStyle(document.documentElement).getPropertyValue('--phone-height').trim() === h+'px', height);
        await covered('.end-game-open, .game-top .room-safety-open, .game-top [data-action="leave"], .race-powers button', 'Everything can be tapped with the card up at '+width+'x'+height);
        await page.locator('[data-action="end-game-ask"]').tap();
        await page.locator('.end-game-confirm').waitFor();
        await covered('.end-game-actions button', 'The question can be answered at '+width+'x'+height);
        await page.locator('[data-action="end-game-cancel"]').tap();
        await page.locator('.end-game-open').waitFor();
      }
    }
    tvStream?.abort();
    await context.close();
    return {layouts:shapes.length*2, smallest};
  }
  const swept = await Promise.all([[0,0,portrait], [0,4,portrait], [1,0,portrait], [0,0,landscape], [1,4,landscape], [0,0,portrait,true], [0,4,landscape,true]].map(run => sweep(...run)));
  console.log(`PASS: ${swept.reduce((sum, run) => sum+run.layouts, 0)} real phone layouts keep every control on the screen; the smallest square is ${Math.min(...swept.map(run => run.smallest))}px`);
} finally { await browser.close(); }
