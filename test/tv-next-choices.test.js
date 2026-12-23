import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

// The TV's last page offers the same three choices as the captain's phone: the same again, new settings, or the
// lobby. An old rule hid "New settings" until a later stylesheet arrived, so on a slow TV it was missing at first.
test('no stylesheet hides New settings on the TV after a game', async () => {
  const folders = [new URL('../public/', import.meta.url), new URL('../public/live-art/', import.meta.url)];
  for (const folder of folders) for (const name of (await readdir(folder)).filter(file => file.endsWith('.css'))) {
    const css = await readFile(new URL(name, folder), 'utf8');
    assert.doesNotMatch(css, /data-action="again"\][^{}]*\{[^}]*display:\s*none/, `${name} hides New settings`);
  }
});

test('on a short phone the answers wait while the captain is asked about ending the game, so both buttons stay thumb-sized', async () => {
  const css = await readFile(new URL('../public/one-screen.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-height:640px\) \{ html\.mobile-deck #app > \.one-screen:has\(> \.captain-end-game \.end-game-confirm\) \.question-panel \.answers \{ display:none; \} \}/);
});
