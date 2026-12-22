// Open a phone in a fresh classic room at 320px and measure the "Look at the TV" heading.
import { chromium } from 'playwright';
const site = process.env.SITE;
const api = async (path, body, key) => { const r = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET', headers: { ...(key ? { 'x-game-key': key } : {}), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); return t ? JSON.parse(t) : {}; };
const mode = process.argv[2] || 'classic';
const { queuedSettings } = await import(process.cwd() + '/public/night-settings.js');
const settings = { ...queuedSettings(mode, 'club'), seenQuestions: [] }; if (Array.isArray(settings.count)) settings.count = settings.count[0];
const { code, host } = await api('', settings);
const keys = []; for (const n of ['Ada', 'Bo', 'Cy']) keys.push((await api('/' + code + '/join', { name: n, seenQuestions: [] })).key);
let s = await api('/' + code, undefined, host);
await api('/' + code + '/advance', { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }, host);
await new Promise(r => setTimeout(r, 2500));
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await ctx.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code, key: keys[1] });
const page = await ctx.newPage(); await page.goto(site + '/'); await page.waitForTimeout(3000);
console.log(await page.evaluate(() => { const h = [...document.querySelectorAll('h2')].find(e => /TV/.test(e.textContent)); if (!h) return 'none'; const st = getComputedStyle(h); return { text: h.textContent, ls: st.letterSpacing, ws: st.wordSpacing, font: st.fontFamily, size: st.fontSize, cls: h.className, parent: h.parentElement.className }; }));
await page.screenshot({ path: process.argv[3] || '/tmp/claude-0/-home-user-jambaloop/0c03a199-bf83-5052-9dcb-7796a1092b75/scratchpad/probe.png' });
await browser.close();
