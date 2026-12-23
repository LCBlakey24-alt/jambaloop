// Offline Fire TV copy and artwork preflight. Limits and source links are in section 3 of the pack.
// No console credentials, network requests or writes. A pass still needs a visual and legal review.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {releasedGameIds} from '../released-games.js';
import {modes, maximumPlayers, roomCapacity, openGameIds, isOpenGame, afterHoursModes} from '../public/game-config.js';

const pack = new URL('../docs/appstore/', import.meta.url);
const art = new URL('images/', pack);
export const readPack = () => readFileSync(new URL('SUBMISSION_PACK_2026-12-13.md', pack), 'utf8');
const length = value => [...value].length;

function section(markdown, number) {
  const body = markdown.split('\n## ' + number + '. ')[1]?.split('\n## ')[0];
  assert.ok(body, 'Missing submission pack section ' + number);
  return body;
}

function fields(body) {
  return Array.from(body.matchAll(/^```\n([\s\S]*?)\n```$/gm), match => match[1].trim());
}

export function listingFields(markdown) {
  const text = markdown.replaceAll('\r\n', '\n');
  const listing = section(text, 4);
  const title = listing.match(/\*\*App title\*\* `([^`]+)`/)?.[1];
  assert.equal(title, 'Jambaloop', 'Check the product name');
  const descriptions = fields(listing);
  assert.equal(descriptions.length, 4, 'Expected short, long, features and keywords');
  const [short, long, bullets, keywords] = descriptions;
  const instructions = fields(section(text, 10));
  assert.equal(instructions.length, 1, 'Expected one reviewer guide');
  for (const field of [...descriptions, ...instructions]) {
    assert.ok(field && !/[<>]|\*\*|\[[^\]]+\]\(|\b(?:TODO|TBD)\b/i.test(field), 'Use plain text and resolve placeholders');
  }
  // Keep the whole blurb visible on TV, stricter than the store's byte ceiling.
  assert.ok(!short.includes('\n') && length(short) <= 200 && Buffer.byteLength(short) <= 2000, 'Short description must fit 200 characters');
  assert.ok(length(long) <= 4000, 'Long description exceeds 4000 characters');
  const features = bullets.split('\n').map(line => line.trim());
  assert.ok(features.length >= 3 && features.length <= 5 && features.every(Boolean) &&
    new Set(features).size === features.length, 'Use 3 to 5 distinct feature lines');
  assert.ok(!keywords.includes('\n') && keywords.split(',').every(item => item.trim()), 'Check comma-separated keywords');

  assert.deepEqual(modes.map(([id]) => id), [...releasedGameIds], 'Check the room catalogue');
  // The page promises what a player can open today: the open games are counted, and one that is Coming Soon is never named.
  const count = openGameIds.length;
  const waiting = [...modes.filter(([id]) => !isOpenGame(id)).map(([, name]) => name), 'Marble Race'];
  for (const name of waiting) {
    assert.ok(![...descriptions, ...instructions].some(field => field.includes(name)), name + ' is Coming Soon: leave it out');
  }
  for (const copy of [short, long, bullets]) {
    assert.deepEqual([...copy.matchAll(/\b(\d+) games\b/gi)].map(match => Number(match[1])), [count], 'Check TV game count');
  }
  for (const field of [short, long, ...instructions]) {
    assert.ok(/phone/i.test(field) && /internet/i.test(field), 'Explain the controller and connection requirements');
  }
  // The 18+ setting is described only while a game that has it can be played.
  if (afterHoursModes.some(isOpenGame)) {
    for (const field of [long, ...instructions]) {
      assert.match(field, /After Hours \(18\+\).{0,60}off by default/i, 'Disclose the optional 18+ setting');
    }
  } else assert.doesNotMatch([...descriptions].join(' '), /After Hours|18\+/i, 'No open game has the 18+ setting');
  // The configured room ceiling has not been validated as a player-count claim.
  assert.doesNotMatch([...descriptions, ...instructions].join(' '), new RegExp('\\b' + roomCapacity + '\\b'), 'Unverified room capacity');
  assert.equal(Number(long.match(/some games[^.]*?up to (\d+) players/i)?.[1]), maximumPlayers('moreless'), 'Qualify large groups by game');
  const tray = long.match(/Tumble Tray[^.]*?(\d+) individually[^.]*?(\d+) in Teams/i);
  assert.deepEqual(tray?.slice(1).map(Number), [maximumPlayers('edge', 'individual'),
    maximumPlayers('edge', 'teams')], 'Check the Tumble Tray formats');
  return {title, short, long, features, keywords, testingInstructions: instructions[0]};
}

// Flag changes to the APK's disclosures before reusing copy for an updated native build.
export function checkNativeNotes(markdown) {
  const app = new URL('../fire-tv-app/app/', import.meta.url);
  const manifest = readFileSync(new URL('src/main/AndroidManifest.xml', app), 'utf8');
  const permissions = [...manifest.matchAll(/<uses-permission(?:-sdk-\d+)?\b[^>]*android:name="([^"]+)"/g)];
  assert.deepEqual(permissions.map(match => match[1]).sort(),
    ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.INTERNET'],
    'Review the TV permissions in sections 7 and 10');
  const gradle = readFileSync(new URL('build.gradle', app), 'utf8');
  const version = gradle.match(/^\s*versionName ['"]([^'"]+)['"]/m)?.[1];
  const code = gradle.match(/^\s*versionCode (\d+)/m)?.[1];
  assert.ok(version && code && section(markdown, 9).includes(`version ${version} (code ${code})`),
    'Refresh the native release notes in section 9');
}

// Header checks only. Always inspect the actual captures for legibility, safe areas and current UI.
export function imageSize(name, bytes) {
  if (name.endsWith('.png')) {
    assert.ok(bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
      bytes.toString('ascii', 12, 16) === 'IHDR', name + ' needs a PNG header');
    assert.ok(bytes[24] === 8 && bytes[25] === 2, name + ' must be 24-bit RGB');
    for (let pos = 8; pos + 12 <= bytes.length; ) {
      const chunk = bytes.toString('ascii', pos + 4, pos + 8);
      assert.notEqual(chunk, 'tRNS', name + ' contains transparency');
      pos += 12 + bytes.readUInt32BE(pos);
      if (chunk === 'IEND' && pos === bytes.length) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    }
  } else if (name.endsWith('.jpg') && bytes.length >= 4 && bytes.readUInt16BE(0) === 0xffd8 &&
      bytes.readUInt16BE(bytes.length - 2) === 0xffd9) {
    let pos = 2;
    while (pos + 4 <= bytes.length && bytes[pos] === 0xff) {
      while (bytes[pos] === 0xff) pos++;
      const marker = bytes[pos++];
      if (marker === 0xda || pos + 2 > bytes.length) break;
      const size = bytes.readUInt16BE(pos);
      if (size < 2 || pos + size > bytes.length) break;
      if ([0xc0, 0xc1, 0xc2].includes(marker) && size >= 8) {
        assert.ok(bytes[pos + 2] === 8 && bytes[pos + 7] === 3, name + ' needs a three-channel JPEG');
        return [bytes.readUInt16BE(pos + 5), bytes.readUInt16BE(pos + 3)];
      }
      pos += size;
    }
  }
  throw new Error(name + ' has an invalid or incomplete image header');
}

export function checkImages(markdown) {
  const files = readdirSync(art).filter(name => /\.(png|jpe?g)$/i.test(name));
  const listed = [...section(markdown, 5).matchAll(/^\| `([^`]+)` \|/gm)].map(match => match[1]);
  assert.deepEqual(listed.sort(), files.sort(), 'Match the section 5 inventory to the image folder');
  const sizes = {
    'fire-tv-app-icon-1280x720.png': [1280, 720],
    'fire-tv-background-1920x1080.jpg': [1920, 1080],
    'icon-114.png': [114, 114],
    'icon-512.png': [512, 512],
  };
  for (const name of Object.keys(sizes)) assert.ok(files.includes(name), 'Missing ' + name);
  const screenshots = files.filter(name => name.startsWith('screenshot-'));
  assert.ok(screenshots.length >= 3 && screenshots.length <= 10, 'Use 3 to 10 screenshots');
  for (const name of screenshots) sizes[name] = [1920, 1080];
  for (const name of files) assert.deepEqual(imageSize(name, readFileSync(new URL(name, art))), sizes[name], name + ' dimensions');
  return screenshots.length;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = readPack();
  const copy = listingFields(text);
  checkNativeNotes(text);
  const screenshots = checkImages(text);
  console.log(process.argv.includes('--json') ? JSON.stringify(copy, null, 2) :
    `Listing checks passed. Short ${length(copy.short)}/200, long ${length(copy.long)}/4000, ${copy.features.length} features, ${screenshots} screenshots. Check artwork and release gates manually.`);
}
