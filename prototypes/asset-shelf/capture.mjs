// Captures one contact sheet per game from the shelf viewer into docs/asset-shelf-2026-12-22/<game>.jpg.
// Run from the repository root:  node prototypes/asset-shelf/capture.mjs
// Needs Playwright with Chrome (not a project dependency; CHROME_BIN overrides /usr/bin/google-chrome).
import {mkdir, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';
import {createShelfServer} from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../docs/asset-shelf-2026-12-22');
await mkdir(out, {recursive: true});
const catalogue = JSON.parse(await readFile(path.join(here, 'catalogue.json'), 'utf8'));
const games = [...new Set(catalogue.models.map(m => m.game))];

const server = createShelfServer();
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/prototypes/asset-shelf/`;
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const game of games) {
    const page = await browser.newPage({viewport: {width: 1280, height: 720}});
    const count = catalogue.models.filter(m => m.game === game).length;
    const rows = Math.ceil(count / 5);
    await page.setViewportSize({width: 1280, height: Math.max(560, 110 + rows * 330)});
    await page.goto(`${base}#game=${game}&still`);
    await page.waitForFunction(() => document.body.dataset.loaded === 'true', null, {timeout: 60000});
    await page.waitForTimeout(400);
    await page.screenshot({path: path.join(out, `${game}.jpg`), type: 'jpeg', quality: 80, fullPage: true});
    await page.close();
    console.log(`${game}: ${count} models`);
  }
} finally {
  await browser.close();
  server.close();
}
