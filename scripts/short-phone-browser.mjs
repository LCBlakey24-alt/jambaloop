// On a short phone (360×640, a very common Android size) every answer button
// must be fully on screen and not covered by anything, for the captain (who
// also has room controls) and for an ordinary player.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { verifiedNewsNovember29 } from '../verified-news-2026-11-29.js';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const call = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST', headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  return response.status === 204 ? undefined : response.json();
};
const games = [
  ['classic', { format: 'choice' }], ['classic', { format: 'boolean' }], ['classic', { format: 'order' }],
  ['knockout', { format: 'choice' }], ['showdown', { format: 'choice', playStyle: 'teams', teamCount: 2 }], ['dice', { format: 'choice' }],
];
// The JUICE question exposed equal-height rows on a 320×568 phone: the long
// agency names made even "NASA" four lines tall. Keep the real wording and
// choices in the regression, both following the TV and with the full prompt.
const juice = verifiedNewsNovember29.find(question => question.id === 'news-juice-agency-2023');
const longChoices = { title: 'World News', questions: [{type: 'choice', prompt: juice.prompt,
  options: [juice.answer, ...juice.distractors], correct: 0}] };
for (const [phoneView, captainSeat] of [['answers', 0], ['full', 0], ['full', 1]]) games.push(['showdown', {
  format: 'choice', playStyle: 'teams', teamCount: 2, phoneView, customQuiz: longChoices,
}, {captainSeat}]);
try {
  await mkdir('browser-screenshots', {recursive: true});
  for (const [mode, extra, {captainSeat = 0} = {}] of games) {
    const scenario = `${mode}-${extra.format}${extra.customQuiz ? '-juice-' + extra.phoneView + (captainSeat ? '-sapphire' : '') : ''}`;
    const { code, host } = await call('', undefined, { mode, category: 'mixed', count: 5, seconds: 0, ...extra });
    assert.ok(code, mode + ' room');
    const keys = [];
    for (const name of ['Maya', 'Oliver']) keys.push((await call('/' + code + '/join', undefined, { name })).key);
    let state = await call('/' + code, host);
    // Sapphire / Poppy's longer team caption naturally wraps on the smallest
    // phone. Transfer room controls through the real lobby action so the
    // regression exercises that two-line caption beside the captain control.
    if (captainSeat) {
      await call('/' + code + '/captain', host, {game: state.game, player: state.players.find(player => player.name === 'Oliver').id});
      state = await call('/' + code, host);
    }
    await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion });
    for (let i = 0; i < 80; i++) {
      state = await call('/' + code, host);
      if (state.phase === 'question') break;
      if (state.phase === 'ready') await call('/' + code + '/roll', host, { game: state.game, index: state.index });
      await new Promise(done => setTimeout(done, 150));
    }
    assert.equal(state.phase, 'question', mode);
    for (const [who, key] of [['captain', keys[captainSeat]], ['player', keys[1 - captainSeat]]]) for (const [width, height] of [[360, 640], [320, 568]]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(([code, key]) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, [code, key]);
      await page.goto(site + '/?room=' + code);
      await page.locator('.answers button, .answers [draggable], .order-list li').first().waitFor({ timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(900);
      const found = await page.evaluate(() => {
        const answers = [...document.querySelectorAll('.answers button, .order-list li')];
        const problems = [];
        for (const answer of answers) {
          const box = answer.getBoundingClientRect();
          if (box.bottom > innerHeight + 1 || box.top < 0) { problems.push('off screen: ' + answer.textContent.trim().slice(0, 24)); continue; }
          // The element actually drawn at the middle and near the bottom of the button must be the button itself.
          for (const y of [box.top + box.height / 2, box.bottom - 6]) {
            const top = document.elementFromPoint(box.left + box.width / 2, y);
            if (top && !answer.contains(top) && !top.contains(answer)) problems.push('covered by ' + (top.className || top.tagName) + ': ' + answer.textContent.trim().slice(0, 24));
          }
          // Fitting a button must not hide any of the words inside it. Check
          // every rendered text line, not merely the answer's outer box.
          if (answer.matches('.answer')) for (const child of answer.children) {
            const range = document.createRange();
            range.selectNodeContents(child);
            if ([...range.getClientRects()].some(rect => rect.top < box.top - 1 || rect.bottom > box.bottom + 1 || rect.left < box.left - 1 || rect.right > box.right + 1)) {
              problems.push('text outside answer: ' + answer.textContent.trim().slice(0, 24));
            }
          }
        }
        // The order question's up/down arrows keep the 44px thumb floor (10 December 2026: they were 42x40).
        for (const arrow of document.querySelectorAll('.order-actions button')) {
          const box = arrow.getBoundingClientRect();
          if (box.width < 43.5 || box.height < 43.5) { problems.push('small arrow ' + Math.round(box.width) + 'x' + Math.round(box.height)); break; }
        }
        const captain = document.querySelector('.question-panel .captain-next');
        const team = document.querySelector('.question-panel .your-team');
        let teamLines = 0;
        if (team) {
          const range = document.createRange();
          range.selectNodeContents(team);
          teamLines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
        }
        return { count: answers.length, problems: [...new Set(problems)],
          captainBottom: captain?.getBoundingClientRect().bottom, teamText: team?.textContent, teamLines };
      });
      if (found.problems.length || extra.customQuiz) await page.screenshot({path: `browser-screenshots/short-phone-${scenario}-${who}-${width}x${height}.png`});
      assert.ok(found.count >= 2, `${mode} ${extra.format}: answers are shown`);
      assert.deepEqual(found.problems, [], `${scenario} ${who} ${width}×${height}`);
      if (extra.customQuiz && who === 'captain') assert.ok(found.captainBottom <= height + 1,
        `${scenario} captain control fits at ${width}×${height}: ${found.captainBottom}`);
      if (captainSeat && who === 'captain' && width === 320) {
        assert.match(found.teamText, /Team Sapphire.*Captain Poppy/);
        assert.ok(found.teamLines >= 2, 'the long-caption regression must actually render more than one line');
      }
      await context.close();
    }
    console.log(`PASS: ${scenario} answers and their full text are visible and uncovered on short phones`);
  }
} finally { await browser.close(); }
