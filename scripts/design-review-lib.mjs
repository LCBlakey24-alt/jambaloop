// Shared helpers for the design review captures. Real rooms, real seats, no fixtures: a room is created through
// the public API, players join it, and each screen is an ordinary restored session.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { minimumPlayers } from '../public/game-config.js';
import { queuedSettings } from '../public/night-settings.js';

export const site = process.env.SITE || 'http://127.0.0.1:32000';
export const args = process.argv.slice(2);
export const only = args.filter(arg => !arg.startsWith('--'));
export const flag = name => args.includes('--' + name);
export const option = (name, fallback = '') => (args.find(arg => arg.startsWith(`--${name}=`)) ?? `--${name}=${fallback}`).slice(name.length + 3);
export const out = 'browser-screenshots/design';
export const notes = [];
export const pause = ms => new Promise(done => setTimeout(done, ms));
export const longNames = ['Alexandria Coast-Whitfld', 'Bartholomew Rivers', 'Charlie Meadows', 'Darcy Lane', 'Ellis Woods', 'Frankie Bay', 'Georgie Park', 'Harper Vale'];
export const shortNames = ['Ada', 'Bo', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'];
const tag = option('tag');
const suffix = tag ? '-' + tag : '';
const reducedMotion = flag('motion') ? 'no-preference' : 'reduce';

await mkdir(out, { recursive: true });
export const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });

export async function api(path, { body, key } = {}) {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let parsed; try { parsed = text ? JSON.parse(text) : undefined; } catch { parsed = text; }
  return { status: response.status, body: parsed };
}

/** Creates a room for `mode`, seats `count` players and returns the keys. */
export async function room(mode, { count, names = flag('long') ? longNames : shortNames, settings = {} } = {}) {
  const body = { ...queuedSettings(mode, 'club'), seenQuestions: [], ...settings };
  if (Array.isArray(body.count)) body.count = body.count[0];
  const created = await api('', { body });
  if (created.status !== 201) throw new Error(mode + ' create ' + JSON.stringify(created.body));
  const { code, host } = created.body;
  const seats = [];
  const total = count || Number(option('players')) || Math.max(4, minimumPlayers(mode));
  for (let i = 0; i < total; i++) {
    const joined = await api('/' + code + '/join', { body: { name: names[i % names.length], seenQuestions: [] } });
    if (joined.status !== 201) throw new Error(mode + ' join ' + JSON.stringify(joined.body));
    const own = (await api('/' + code, { key: joined.body.key })).body;
    seats.push({ key: joined.body.key, id: own.player?.id, name: names[i % names.length] });
  }
  return { code, host, seats, keys: seats.map(seat => seat.key), mode };
}
export const state = async (game, key = game.host) => (await api('/' + game.code, { key })).body;
/** Advances as the host from whatever phase the room is in. */
export async function advance(game) {
  const s = await state(game);
  return api('/' + game.code + '/advance', { key: game.host, body: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } });
}

export const sizes = { tv: [1280, 720], tv1080: [1920, 1080], phone390: [390, 844], phone320: [320, 568], phoneland: [844, 390] };
/** Opens a restored session: the TV when `key` is the host key, otherwise that player's phone. */
export async function open(game, key, size) {
  const [width, height] = sizes[size];
  const host = key === game.host;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion, ...(host ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(({ code, key, host }) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    sessionStorage.setItem('jambaloop-welcomed', code);
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
  }, { code: game.code, key, host });
  const page = await context.newPage();
  page.on('pageerror', error => notes.push(`${game.mode} ${size} error: ${error.message}`));
  await page.goto(site + (host ? '/?tv' : '/'));
  page.label = size;
  return page;
}
/** Screenshots a page and records sideways scrolling, clipped text and controls outside the screen. */
export async function shot(page, name) {
  await page.waitForTimeout(700);
  const report = await page.evaluate(() => {
    const visible = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return box.width > 1 && box.height > 1 && style.visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
    const host = Boolean(document.querySelector('.game.host-screen'));
    const offscreen = [...document.querySelectorAll('.game button, .game h1, .game h2')].filter(visible)
      .filter(element => { const box = element.getBoundingClientRect(); return box.right > innerWidth + 1 || box.left < -1 || (host && box.bottom > innerHeight + 1); })
      .map(element => (element.className || element.tagName) + ':' + element.textContent.trim().slice(0, 24));
    const clipped = [...document.querySelectorAll('.game button, .game h1, .game h2, .game p, .game li')].filter(visible)
      .filter(element => getComputedStyle(element).overflowX !== 'visible' && element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).textOverflow !== 'ellipsis')
      .map(element => (element.className || element.tagName) + ':' + element.textContent.trim().slice(0, 24));
    const small = [...document.querySelectorAll('.game.player-only .game-panel button')].filter(visible)
      .filter(element => { const box = element.getBoundingClientRect(); return box.height < 43.5 || box.width < 43.5; })
      .map(element => (element.className || element.tagName) + ':' + element.textContent.trim().slice(0, 24));
    return { sideways: document.scrollingElement.scrollWidth > innerWidth + 1, tall: host && document.scrollingElement.scrollHeight > innerHeight + 2, offscreen: offscreen.slice(0, 4), clipped: clipped.slice(0, 4), small: small.slice(0, 4) };
  });
  const problems = [report.sideways && 'scrolls sideways', report.tall && 'TV scrolls down', report.offscreen.length && 'off screen: ' + report.offscreen.join(' | '),
    report.clipped.length && 'clipped: ' + report.clipped.join(' | '), report.small.length && 'small targets: ' + report.small.join(' | ')].filter(Boolean);
  if (problems.length) notes.push(`${name}-${page.label}${suffix}: ${problems.join('; ')}`);
  await page.screenshot({ path: `${out}/${name}-${page.label}${suffix}.png` });
}

/** WCAG contrast of visible text against the nearest solid background. Text over artwork or gradients is counted
 * separately, because a single ratio cannot describe it. Returns the failing pairs, worst first. */
export async function contrast(page) {
  return page.evaluate(() => {
    const parse = value => { const m = value.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
    const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const failing = []; let checked = 0, art = 0;
    const walker = document.createTreeWalker(document.querySelector('.game') ?? document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let node; (node = walker.nextNode());) {
      const text = node.textContent.trim(); const element = node.parentElement;
      if (text.length < 2 || !element || seen.has(element)) continue;
      seen.add(element);
      const box = element.getBoundingClientRect(); const style = getComputedStyle(element);
      if (box.width < 2 || box.height < 2 || style.visibility === 'hidden' || Number(style.opacity) === 0 || element.closest('[hidden],.sr-only,[aria-hidden="true"]')) continue;
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const layers = []; let picture = false;
      for (let at = element; at; at = at.parentElement) {
        const s = getComputedStyle(at);
        if (s.backgroundImage !== 'none') { picture = true; break; }
        const colour = parse(s.backgroundColor);
        if (colour && colour.a > 0) { layers.push(colour); if (colour.a >= .995) break; }
      }
      if (picture || !layers.length || layers.at(-1).a < .995) { art++; continue; }
      let back = layers.pop(); while (layers.length) back = over(layers.pop(), back);
      const ink = parse(style.color); if (!ink) continue;
      const fore = over({ ...ink, a: ink.a * Number(style.opacity) }, back);
      const a = lum(fore), b = lum(back); const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const size = parseFloat(style.fontSize); const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      checked++;
      if (ratio < (large ? 3 : 4.5)) failing.push({ ratio: Math.round(ratio * 100) / 100, size: Math.round(size), text: text.slice(0, 28), where: String(element.className || element.tagName).slice(0, 40) });
    }
    return { checked, art, failing: failing.sort((x, y) => x.ratio - y.ratio).slice(0, 8), smallest: Math.min(...[...seen].filter(e => e.getBoundingClientRect().width > 2 && !e.closest('[hidden],.sr-only')).map(e => parseFloat(getComputedStyle(e).fontSize))) };
  });
}
export const shots = async (pages, name) => { for (const page of pages) await shot(page, name); };
export async function finish() {
  await browser.close();
  for (const note of notes) console.log('NOTE', note);
  console.log(notes.length ? `${notes.length} notes` : 'no layout notes');
}
