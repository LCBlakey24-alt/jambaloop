// Puts the TV and phone pictures of one captured screen side by side, so a reviewer reads one sheet per screen.
//   node scripts/design-review-sheet.mjs [part of a name ...]   (default: every screen in browser-screenshots/design/)
import { readdir, readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const dir = resolve('browser-screenshots/design'), out = resolve('browser-screenshots/design-sheets');
await mkdir(out, { recursive: true });
const only = process.argv.slice(2);
const files = (await readdir(dir)).filter(file => file.endsWith('.png'));
const kinds = ['tv', 'tv1080', 'phone390', 'phone320', 'phoneland'];
const groups = new Map();
for (const file of files) {
  const match = file.match(/^(.*?)-(tv1080|tv|phone390|phone320|phoneland)(-[a-z0-9]+)?\.png$/);
  if (!match) continue;
  const key = match[1] + (match[3] || '');
  if (only.length && !only.some(part => key.includes(part))) continue;
  if (!groups.has(key)) groups.set(key, {});
  groups.get(key)[match[2]] = file;
}
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 2100, height: 740 } });
for (const [key, set] of groups) {
  // Inline the pictures: a blank page may not load file:// images.
  const images = (await Promise.all(kinds.filter(kind => set[kind]).map(async kind =>
    `<img src="data:image/png;base64,${(await readFile(`${dir}/${set[kind]}`)).toString('base64')}" style="height:720px;display:block">`))).join('');
  await page.setContent(`<body style="margin:0;background:#444;display:flex;gap:10px;padding:10px;width:max-content">${images}</body>`);
  await page.waitForFunction(() => [...document.images].every(image => image.complete));
  await page.locator('body').screenshot({ path: `${out}/${key}.png` });
}
await browser.close();
console.log('sheets', groups.size);
