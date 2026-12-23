// The host's question screen never loses its controls. Found on 9 December 2026:
//  - a host's own quiz may use 300-character questions and 120-character answers; on the TV and in a laptop
//    window the question panel then held up to 570px more than it showed, and Pause timer, Reveal answer and
//    Next question were below the screen (so was Knockout's Next question on a 16:10 laptop with an ordinary
//    three-line question and the "away" notice);
//  - in Spin the Wheel the timer pill lay over Reveal answer at every size, because it was centred on the stage
//    rather than on the question card beside the ringmaster.
// Each screen is opened on a TV (1280x720, 1920x1080) and in a laptop window (1366x768, 1440x900).
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/host-question-fit-browser.mjs [mode ...]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { rollKeys } from './wheel-spinners.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const pause = ms => new Promise(done => setTimeout(done, ms));
const words = 'which of these remarkably long and carefully worded statements about the history of the world is the one that most historians would agree is closest to being correct'.split(' ');
const long = (length, start, end) => { let out = start; for (let i = 0; out.length < length - 12; i++) out += ' ' + words[(i * 7 + start.length) % words.length]; return out.slice(0, length - 1) + end; };
// The longest quiz the editor accepts (public/custom-quiz.js), one question of each type, and one of unbreakable words.
const quiz = { title: 'The longest quiz the editor will accept, written to test every screen it reaches'.slice(0, 80), questions: [
  { type: 'choice', prompt: long(300, 'First', '?'), options: [0, 1, 2, 3].map(i => long(120, 'Answer ' + 'ABCD'[i], '.')), correct: 1 },
  { type: 'boolean', prompt: long(300, 'Second, true or false:', '?'), correct: 0 },
  { type: 'order', prompt: long(300, 'Third, put these in order:', '?'), options: [0, 1, 2, 3].map(i => long(120, 'Item ' + 'ABCD'[i], '.')) },
  { type: 'estimate', prompt: long(300, 'Fourth, estimate:', '?'), min: 0, max: 1000000000, correct: 123456789, unit: 'kilometres per hour sq' },
  { type: 'choice', prompt: 'Supercalifragilisticexpialidocious-Pneumonoultramicroscopicsilicovolcanoconiosis-Hippopotomonstrosesquippedaliophobia?', options: ['Pneumonoultramicroscopicsilicovolcanoconiosis', 'Floccinaucinihilipilification', 'Antidisestablishmentarianism', 'Hippopotomonstrosesquippedaliophobia'], correct: 0 },
] };
const plain = { title: 'A short quiz', questions: [{ type: 'choice', prompt: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], correct: 1 }] };
const sizes = [[1280, 720, true], [1920, 1080, true], [1366, 768, false], [1440, 900, false]];
const problems = [];

// What is wrong with the question screen in front of the host, if anything. On the four screens people use
// nothing may scroll. A window made smaller than those may scroll the card, as long as the buttons can be reached.
const inspect = (page, mayScroll = false) => page.evaluate(mayScroll => {
  const out = [];
  const panel = document.querySelector('.host-screen .question-panel');
  if (!panel) return ['no question panel'];
  const scrolls = panel.scrollHeight > panel.clientHeight + 1;
  if (scrolls && !mayScroll) out.push(`the card holds ${panel.scrollHeight - panel.clientHeight}px more than it shows`);
  if (scrolls && mayScroll) {
    if (!/auto|scroll/.test(getComputedStyle(panel).overflowY)) return ['the card holds more than it shows and cannot be scrolled'];
    panel.scrollTop = panel.scrollHeight;
  }
  const frame = panel.getBoundingClientRect();
  const label = element => (element.dataset.action || String(element.className || element.tagName).split(' ')[0]) + ' "' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const shown = element => { const box = element.getBoundingClientRect(); return box.width > 1 && box.height > 1 && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
  // The host's own controls: on the screen, inside the panel, with nothing lying over them.
  for (const button of document.querySelectorAll('.host-screen .tv-round button:not([disabled]), .host-screen .tv-round a[href]')) {
    if (!shown(button)) continue;
    const box = button.getBoundingClientRect();
    if (box.bottom > innerHeight + 1 || box.bottom > frame.bottom + 1 || box.right > innerWidth + 1 || box.top < frame.top - 1) { out.push('off the screen: ' + label(button)); continue; }
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    for (const [x, y] of [[box.left + 4, cy], [box.right - 4, cy], [cx, box.top + 3], [cx, box.bottom - 3], [cx, cy]]) {
      const top = document.elementFromPoint(x, y);
      if (top && !button.contains(top) && !top.contains(button)) { out.push(`covered by ${String(top.className || top.tagName).split(' ').slice(0, 2).join('.')}: ${label(button)}`); break; }
    }
  }
  // The question and every answer are whole.
  for (const element of panel.querySelectorAll(':scope > h2, .answers .answer, .order-list li, .round-footer')) {
    if (!shown(element) || (scrolls && mayScroll && !element.matches('.round-footer'))) continue;
    const box = element.getBoundingClientRect();
    if (box.bottom > frame.bottom + 1 || box.top < frame.top - 1 || box.right > frame.right + 1 || box.left < frame.left - 1) out.push('cut off by the panel: ' + label(element));
    if (element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).overflowX !== 'visible') out.push('text cut off inside: ' + label(element));
  }
  // The timer pill is clear of the answers.
  const hud = document.querySelector('.host-screen .tv-round-hud .tv-status');
  if (hud && shown(hud)) for (const answer of panel.querySelectorAll('.answers .answer, .order-list li')) {
    const a = hud.getBoundingClientRect(), b = answer.getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) { out.push('the timer pill lies over an answer'); break; }
  }
  return [...new Set(out)];
}, mayScroll);

async function room(mode, customQuiz) {
  const created = await api('', { body: { mode, category: 'mixed', count: 5, seconds: 20, format: 'choice', ...(customQuiz ? { customQuiz } : {}), seenQuestions: [] } });
  assert.equal(created.status, 201, 'room for ' + mode + ': ' + JSON.stringify(created.body));
  const { code, host } = created.body;
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) {
    const joined = await api('/' + code + '/join', { body: { name, seenQuestions: [] } });
    assert.equal(joined.status, 201);
    keys.push(joined.body.key);
  }
  const state = async () => (await api('/' + code, { key: host })).body;
  // Start, and step past a briefing, roll or leaderboard until the wanted phase.
  const until = async wanted => {
    for (let i = 0; i < 30; i++) {
      const s = await state();
      if (wanted(s)) return s;
      const body = { game: s.game, index: s.index };
      if (s.phase === 'ready') { for (const key of await rollKeys(site, code, host, keys, s)) await api('/' + code + '/roll', { key, body }); await pause(3400); }
      else if (s.phase === 'rolling') await pause(1200);
      else await api('/' + code + '/advance', { key: host, body: { ...body, phase: s.phase, lobbyVersion: s.lobbyVersion } });
      await pause(250);
    }
    throw new Error(mode + ' never reached the wanted screen');
  };
  return { code, host, until };
}
async function look(name, { code, host }, expectFit) {
  for (const [width, height, tv] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key, tv }) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code);
      if (tv) localStorage.setItem('jambaloop-screen', 'tv');
    }, { code, key: host, tv });
    const page = await context.newPage();
    await page.goto(site + (tv ? '/?tv' : '/'));
    await page.locator('.host-screen .question-panel').waitFor({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    const found = await inspect(page);
    const fit = await page.locator('.host-screen .question-panel').getAttribute('data-fit');
    if (expectFit === false && fit) found.push('an ordinary question was made smaller (step ' + fit + ')');
    const label = `${name}, ${tv ? 'TV' : 'laptop'} ${width}x${height}`;
    if (found.length) { problems.push({ label, found }); await page.screenshot({ path: `browser-screenshots/host-question-${name.replace(/\W+/g, '-')}-${width}x${height}.png` }); }
    // A window made smaller, then larger again: the question is fitted afresh each time.
    if (expectFit === true && width === 1920) {
      // 1366x640 is a 1366x768 laptop's window with the browser's own bars showing; 1100x620 a window not maximised.
      for (const [w, h] of [[1366, 640], [1100, 620]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(500);
        const small = await inspect(page, true);
        if (small.length) problems.push({ label: `${label} resized to ${w}x${h}`, found: small });
      }
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
      const again = await inspect(page);
      if (again.length) problems.push({ label: label + ' resized back', found: again });
    }
    await context.close();
  }
}

const wanted = mode => !only.length || only.includes(mode);
// The longest quiz the editor accepts, in three shows whose question cards are different shapes.
for (const mode of ['classic', 'knockout', 'dice'].filter(wanted)) {
  const game = await room(mode, quiz);
  for (let index = 0; index < quiz.questions.length; index++) {
    // Knockout can end early when nobody answers; what it reached has been checked by then.
    let s;
    try { s = await game.until(s => s.phase === 'finished' || (s.phase === 'question' && s.index === index)); } catch { break; }
    if (s.phase === 'finished') break;
    await look(`${mode} long ${quiz.questions[index].type} question ${index + 1}`, game, true);
    s = await game.until(s => s.phase === 'finished' || (s.phase === 'reveal' && s.index === index));
    if (s.phase === 'finished') break;
    await look(`${mode} long ${quiz.questions[index].type} reveal ${index + 1}`, game, true);
  }
}
// An ordinary question keeps its full size, and the Wheel's timer pill is clear of Reveal answer.
// Spin the Wheel takes no quiz of the host's own, so it plays its own questions, whatever their length.
// Dice Rally's card also carries the roll, the stake and the ride, so on a 16:10 laptop even a short question
// takes one step; it is only held to the same standard as the long quiz.
for (const mode of ['classic', 'wheel', 'dice', 'knockout'].filter(wanted)) {
  const own = mode !== 'wheel';
  const untouched = mode === 'classic' || mode === 'knockout' ? false : undefined;
  const game = await room(mode, own ? plain : undefined);
  await game.until(s => s.phase === 'question');
  await look(`${mode} ${own ? 'short' : 'own'} question`, game, untouched);
  await game.until(s => s.phase === 'reveal');
  await look(`${mode} ${own ? 'short' : 'own'} reveal`, game, untouched);
}
await browser.close();
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(problems.length, 0, 'the host question screen keeps its controls and shows every answer whole');
console.log('PASS: host question and reveal screens fit with the longest quiz the editor accepts, and with a short one, at ' + sizes.map(([w, h, tv]) => `${w}x${h}${tv ? ' TV' : ''}`).join(', '));
