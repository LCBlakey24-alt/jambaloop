#!/usr/bin/env node
// Build the local review as one offline file. No live Jambaloop code is changed.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root = dirname(fileURLToPath(import.meta.url));
const snapshots = new Map();
const read = name => {
  const bytes = readFileSync(resolve(root, name));
  snapshots.set(name, bytes);
  return bytes;
};
const source = name => read(name).toString('utf8');
const fail = message => { throw new Error(message); };
const htmlEscape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const mimeTypes = {'.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.woff2':'font/woff2'};
const cards = readdirSync(resolve(root, 'art/cards')).filter(name => name.endsWith('.svg')).sort();
const rasters = readdirSync(resolve(root, 'art')).filter(name => /\.(webp|png|jpg)$/.test(name)).sort();
const expectedCards = ['back.svg', 'joker-1.svg', 'joker-2.svg',
  ...['clubs', 'diamonds', 'hearts', 'spades'].flatMap(suit =>
    Array.from({length:13}, (_, index) => suit + '-' + (index + 1) + '.svg'))].sort();
if (JSON.stringify(cards) !== JSON.stringify(expectedCards)) fail('Expected the full 55-file card artwork set.');
const assetNames = [...cards.map(name => 'art/cards/' + name), ...rasters.map(name => 'art/' + name),
  '../../public/fonts/bungee.woff2', '../../public/fonts/outfit.woff2'];
const assets = Object.fromEntries(assetNames.map(name => {
  const bytes = read(name);
  if (name.endsWith('.svg')) {
    const svg = bytes.toString('utf8');
    for (const [, uri] of svg.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/g)) {
      if (!uri.startsWith('#')) fail('External resource in card artwork: ' + name);
    }
    if (/<(?:script|foreignObject)\b|@import|url\((?!["']?#)/i.test(svg)) fail('Unsupported active card artwork: ' + name);
  }
  return [name, 'data:' + mimeTypes[extname(name)] + ';base64,' + bytes.toString('base64')];
}));
const asset = name => assets[name] ?? fail('Resource is not in the portable asset set: ' + name);

let html = source('review.html');
let css = source('review.css').replace(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/g,
  (_, quote, name) => 'url("' + asset(name) + '")');
if (/@import|<\/style/i.test(css)) fail('Unsupported import or closing style tag in review CSS.');

// These three modules share no conflicting top-level bindings. Fail on any new
// module syntax instead of silently applying an incomplete general bundler.
const imports = new Map([
  ['../../bank-game.js', []],
  ['scenarios.js', ["import {act, createDeck, createGame} from './engine.js';"]],
  ['review.js', ["import {act, createDeck, createGame, publicView, shuffleDeck} from './engine.js';",
    "import {scenarios, createScenario} from './scenarios.js';"]],
]);
const modules = [...imports].map(([name, expectedImports]) => {
  let code = source(name);
  for (const statement of expectedImports) {
    if (code.split(statement).length !== 2) fail('Expected one known import in ' + name + ': ' + statement);
    code = code.replace(statement, '');
  }
  code = code.replace(/^export (?=(?:function|const|let)\s)/gm, '');
  if (/^\s*(?:import|export)\b|\bimport\s*\(/m.test(code)) fail('Unsupported module syntax in ' + name);
  if (name === 'review.js') {
    const cardSource = "$('tv-card').src = 'art/cards/' + host.currentCard.id + '.svg';";
    if (code.split(cardSource).length !== 2) fail('Expected one dynamic card image assignment in review.js.');
    code = code.replace(cardSource,
      "$('tv-card').src = bankEmbeddedAssets['art/cards/' + host.currentCard.id + '.svg'];");
  }
  return '// Source: ' + name + '\n' + code;
});
const artAssets = Object.fromEntries(Object.entries(assets).filter(([name]) => name.startsWith('art/')));
const bundle = 'const bankEmbeddedAssets = Object.freeze(' + JSON.stringify(artAssets) + ');\n\n' + modules.join('\n\n');
execFileSync(process.execPath, ['--input-type=module', '--check'], {input:bundle, stdio:['pipe', 'pipe', 'pipe']});
if (/\b(?:fetch|WebSocket|XMLHttpRequest|EventSource)\s*\(/.test(bundle)) fail('Unexpected network API in the local review.');

function replaceOnce(value, pattern, replacement, label) {
  if ([...value.matchAll(pattern)].length !== 1) fail('Expected one ' + label + '.');
  return value.replace(pattern, () => replacement);
}
html = replaceOnce(html, /<link\b[^>]*href=["']review\.css["'][^>]*>/g,
  '<style>\n' + css + '\n</style>', 'review stylesheet');
html = html.replace(/\bsrc=(["'])(art\/[^"']+)\1/g, (_, quote, name) => 'src="' + asset(name) + '"');
html = replaceOnce(html, /<script\b[^>]*src=["']review\.js["'][^>]*>\s*<\/script>/g,
  '<script type="module">\n' + bundle.replace(/<\/script/gi, '<\\/script') + '\n</script>', 'review script');

// The font licence texts remain inside the portable file without changing its UI.
const fontLicences = ['bungee', 'outfit'].map(name => name.toUpperCase() + '\n' + source('../../public/fonts/' + name + '-OFL.txt')).join('\n\n');
html = replaceOnce(html, /<\/body>/g,
  '<template id="bank-font-licences"><pre>' + htmlEscape(fontLicences) + '</pre></template>\n</body>', 'body closing tag');
const policy = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'";
html = replaceOnce(html, /<meta charset="utf-8">/g,
  '<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">\n  <!-- Generated by build-review.mjs; edit the source review files, then rebuild. -->', 'UTF-8 declaration');

// Validate resource-bearing HTML and CSS separately; font licence URLs are text.
const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
for (const [, name, uri] of markup.matchAll(/\b(src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) {
  if (!uri.startsWith('data:') && !uri.startsWith('#')) fail('Unembedded ' + name + ': ' + uri);
}
if (/\bsrcset\s*=|<iframe\b|<object\b|<embed\b/i.test(markup)) fail('Unsupported resource markup in portable review.');
for (const [, uri] of css.matchAll(/url\(["']?([^)'"\s]+)/g)) {
  if (!uri.startsWith('data:')) fail('Unembedded CSS resource: ' + uri);
}
for (const [name, bytes] of snapshots) {
  if (!readFileSync(resolve(root, name)).equals(bytes)) fail('Source changed during export; rebuild: ' + name);
}

const output = resolve(root, 'bank-review.html');
writeFileSync(output, html);
console.log(JSON.stringify({output, bytes:Buffer.byteLength(html), cards:cards.length,
  rasterImages:rasters.length, fonts:2, sha256:createHash('sha256').update(html).digest('hex')}, null, 2));
