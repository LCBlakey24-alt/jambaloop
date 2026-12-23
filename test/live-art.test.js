import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { liveArtFamily, loadLiveArt } from '../public/live-art.js';

test('every playable show has its own illustrated set and every stage prop is shipped', () => {
  const paths = new Set();
  const styles = new Map();
  for (const [mode] of modes) {
    const family = liveArtFamily(mode);
    assert.ok(family, mode);
    if (!styles.has(family)) {
      styles.set(family, readFileSync(new URL('../public/live-art/' + family + '.css', import.meta.url), 'utf8'));
    }
    const css = styles.get(family);
    const declaration = css.match(new RegExp('\\.game\\[data-mode=["\']' + mode + '["\']\\]\\s*\\{([^}]+)\\}'));
    const art = declaration?.[1].match(/--live-set:\s*url\(["'](\/live-art\/[\w-]+\.webp)["']\)/)?.[1];
    assert.ok(art, mode + ' needs a game-specific set');
    assert.ok(!paths.has(art), mode + ' reuses another show’s scenery');
    paths.add(art);
  }
  for (const css of styles.values()) {
    for (const [, path] of css.matchAll(/url\(["'](\/live-art\/[^"')]+)["']\)/g)) {
      const bytes = readFileSync(new URL('../public' + path, import.meta.url));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
    }
  }
  assert.equal(liveArtFamily('__proto__'), undefined);
});

test('each controller uses its own compact, role-neutral scene', () => {
  const css = readFileSync(new URL('../public/live-art/controller.css', import.meta.url), 'utf8');
  const declarations = new Map([...css.matchAll(/\.game\.player-only\[data-mode="([a-z]+)"\]\s*\{ --hand-scene: url\('([^']+)'\)/g)]
    .map(([, mode, path]) => [mode, path]));
  const images = new Set();
  for (const [mode] of modes) {
    const path = '/live-art/phone/' + mode + '.webp';
    assert.equal(declarations.get(mode), path, mode);
    const bytes = readFileSync(new URL('../public' + path, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
    assert.ok(bytes.length <= 40960, path + ' exceeds the 40 KiB phone budget');
    images.add(bytes.toString('base64'));
  }
  assert.equal(images.size, modes.length, 'every show has a distinct illustration');
  assert.doesNotMatch(css, /\[data-role/, 'decorative phone artwork must never identify a secret role');
});

test('TV and controller load their own styles, reuse them on rematch and clear them in the lobby', () => {
  const links = new Set();
  const head = {
    querySelector(selector) {
      const attribute = selector.includes('controller-art') ? 'controllerArt' : 'liveArt';
      return [...links].find(link => attribute in link.dataset);
    },
    ownerDocument: { createElement: () => ({
      dataset: {},
      remove() { links.delete(this); },
      replaceWith(link) { this.remove(); links.add(link); },
    }) },
    append(link) { links.add(link); },
  };
  const sources = () => [...links].map(link => link.href).sort();
  loadLiveArt(undefined, {head});
  assert.deepEqual(sources(), []);
  // Every question game is played on the shared stage (23 December 2026), on the TV and on phones.
  loadLiveArt('wheel', {head});
  assert.deepEqual(sources(), ['/live-art/stage.css']);
  const firstSheet = [...links][0];
  loadLiveArt('board', {head});
  assert.ok(links.has(firstSheet));
  loadLiveArt('punchline', {head, controller:true});
  assert.deepEqual(sources(), ['/live-art/controller.css', '/live-art/party.css']);
  loadLiveArt('rare', {head, controller:true});
  assert.deepEqual(sources(), ['/live-art/stage.css'], 'a phone takes the stage’s own colours too');
  loadLiveArt(undefined, {head});
  assert.equal(links.size, 0);
});
