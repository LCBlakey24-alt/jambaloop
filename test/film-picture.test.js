import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {filmModeIds} from '../public/game-media.js';
import {filmPictures} from '../public/film-picture-manifest.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {withdrawnFilmCaptions} from '../public/outdated-recordings.js';
import {blankPicture, createPictureCheck, pictureAt, captionText} from '../public/film-picture.js';
import {filmPlayer} from '../public/game-film.js';

function jpegSize(bytes) {
  let offset=2;
  while(offset<bytes.length) {
    while(bytes[offset]===0xff) offset++;
    const marker=bytes[offset++], length=bytes.readUInt16BE(offset);
    if ([0xc0,0xc1,0xc2].includes(marker)) return [bytes.readUInt16BE(offset+5),bytes.readUInt16BE(offset+3)];
    offset+=length;
  }
  throw new Error('JPEG has no frame dimensions');
}

test('every published film has a modest timeline of reproducible original stills', () => {
  assert.deepEqual(Object.keys(filmPictures).sort(), [...filmModeIds, 'welcome'].sort());
  const welcomeShots = JSON.parse(readFileSync(new URL('../scripts/welcome-film/shots.json', import.meta.url)));
  assert.deepEqual(filmPictures.welcome.frames.map(([start]) => start), welcomeShots.map(([start]) => start));
  // Each of these directors cuts on the recorded line, including adjacent
  // lines that reuse the same HTML guide scene for different card examples. A withdrawn film (Relic Riot since
  // 5 December 2026) keeps the cuts of the recording it was made from, not the re-recorded guide narration.
  for (const mode of ['bank','relicriot','colourcircuit','moreless']) {
    assert.deepEqual(filmPictures[mode].frames.map(([start]) => start),
      (withdrawnFilmCaptions[mode]?.timings ?? duoRecordings['guide-' + mode]).map(([start]) => start), mode + ' illustrated cuts');
  }
  const files = new Set();
  for (const [mode, entry] of Object.entries(filmPictures)) {
    // The longer site tour covers room setup, player controls and continuation in 13 chapters.
    const maxFrames = mode === 'welcome' ? 13 : 10;
    assert.ok(entry.duration > 0 && entry.frames.length >= 5 && entry.frames.length <= maxFrames, mode);
    assert.equal(entry.frames[0][0], 0, mode);
    const movie = readFileSync(new URL(`../public/videos/${mode}.mp4`, import.meta.url));
    assert.equal(createHash('sha256').update(movie).digest('hex'), entry.sha256, mode + ' stills need rebuilding after the film changes');
    for (const [index, [start, path, captured]] of entry.frames.entries()) {
      const end = entry.frames[index + 1]?.[0] ?? entry.duration;
      assert.ok(start >= 0 && end > start && captured > start && captured < end, path);
      assert.match(path, new RegExp(`^/videos/stills/${mode}/[0-9]{2}\\.jpg$`));
      assert.ok(!files.has(path), path); files.add(path);
      const file = new URL('../public' + path, import.meta.url);
      const bytes = readFileSync(file);
      assert.deepEqual([...bytes.subarray(0, 2)], [0xff,0xd8], path);
      assert.deepEqual(jpegSize(bytes), [960,540], path);
      assert.ok(statSync(file).size < 200000, path + ' must stay light enough for on-demand TV/phone pictures');
    }
  }
});

test('blank detection distinguishes absent or uniform output from a dark illustrated frame', () => {
  const solid = value => Uint8ClampedArray.from({length:64 * 36 * 4}, (_, i) => i % 4 === 3 ? 255 : value);
  assert.equal(blankPicture(solid(0)), true);
  assert.equal(blankPicture(solid(255)), true);
  assert.equal(blankPicture(solid(80)), true);
  const darkImage = solid(5);
  for (let i=0;i<darkImage.length;i+=16) { darkImage[i]=90; darkImage[i+1]=48; }
  assert.equal(blankPicture(darkImage), false);
  assert.equal(blankPicture(new Uint8ClampedArray([255,0,0,255,0,0,255,255])), false, 'different colours with equal brightness are a picture');
  assert.equal(blankPicture(undefined), false);
  assert.equal(blankPicture([]), false);
});

test('automatic recovery needs progressing playback and several blank samples after warmup', () => {
  const check = createPictureCheck();
  assert.deepEqual([0,.75,1.5,2.25,3].map(time => check.sample(time, true)), [false,false,false,false,true]);
  check.reset();
  assert.deepEqual([10,10,10,10,10].map(time => check.sample(time, true)), [false,false,false,false,false]);
  check.reset();
  assert.equal(check.sample(0, true), false);
  assert.equal(check.sample(30, true), false, 'a seek starts a new warmup');
  assert.equal(check.sample(30.75, true), false);
  assert.equal(check.sample(31.5, true), false);
  assert.equal(check.sample(32.25, false), false, 'one good picture interrupts a blank run');
  assert.equal(check.sample(33, true), false);
  assert.equal(check.sample(33.75, true), false);
  assert.equal(check.sample(34.5, true), true);
  check.reset();
  assert.equal(check.sample(35, true), false, 'pause/visibility reset cannot immediately force recovery');
});

test('seeking uses the correct scene boundary and never advances the audio clock', () => {
  const frames = [[0,'first'],[5,'second'],[10,'last']];
  assert.equal(pictureAt(frames,0)[1], 'first');
  assert.equal(pictureAt(frames,4.99)[1], 'first');
  assert.equal(pictureAt(frames,5)[1], 'second');
  assert.equal(pictureAt(frames,100)[1], 'last');
  assert.equal(pictureAt(frames,1)[1], 'first');
});

test('illustrated captions preserve spoken words without printing WebVTT voice markup', () => {
  assert.equal(captionText({text:'<v Max>Max: Pick <b>one</b> &amp; send it.</v>'}), 'Max: Pick one & send it.');
  assert.equal(captionText({text:'<v Poppy>ignored raw markup</v>',getCueAsHTML:()=>({textContent:'Poppy: Choose a card.'})}), 'Poppy: Choose a card.');
  assert.equal(captionText({text:'[Trolley bell rings]'}), '[Trolley bell rings]');
});

test('film markup keeps native playback and captions without preloading illustrations', () => {
  const html = filmPlayer('classic', 'Classic Quiz');
  assert.match(html, /controls playsinline preload="none"/);
  assert.match(html, /<track kind="captions"[^>]+label="English">/);
  assert.doesNotMatch(html, /<track[^>]+\bdefault\b/);
  assert.match(html, /data-film-captions aria-pressed="false"/);
  assert.match(html, /Picture not showing\?/);
  assert.match(html, /data-film-controls hidden/);
  assert.doesNotMatch(html, /src="\/videos\/stills\//);
  assert.doesNotMatch(html, /<audio|autoplay/);
  assert.equal(filmPlayer('missing-game','Unknown'), '');
});
