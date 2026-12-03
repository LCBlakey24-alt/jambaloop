// One offline edit list drives both the voice mix and the film's WebVTT cues.
// The individual game guides and the party's lightweight voice-only fallback
// keep their own recordings and their original caption timing.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spoken, welcomeScript } from '../../public/duo-scripts.js';
import { duoRecordings } from '../../public/duo-recordings.js';
import { gameGuides } from '../../public/guide-scripts.js';

const scripts = { welcome: welcomeScript, 'guide-classic': gameGuides.classic };
const cuts = [
  // Physical cut points are in quiet gaps of the mastered MP3s. Some word
  // tails extend just past their line's authored caption boundary.
  { take: 'welcome', lines: [0, 7], audio: [0, 32.90], playAt: 0 },
  { take: 'guide-classic', lines: [1, 1], scenes: ['settings'], audio: [5.20, 10.17], playAt: 32.90 },
  { take: 'welcome', lines: [8, 8], audio: [32.90, 39.41], playAt: 37.98 },
  { take: 'guide-classic', lines: [5, 6], scenes: ['reveal', 'winner'], audio: [27.99, 38.60], playAt: 44.50 },
  { take: 'welcome', lines: [9, 10], audio: [39.41, 51.96], playAt: 55.12 },
  // Four seconds of music under the same-room continuation choices.
  { pause: 4 },
  { take: 'welcome', lines: [11, 12], audio: [51.96, 57.60], playAt: 71.61 },
];

const seconds = value => Math.round(value * 1000) / 1000;

export function welcomeTimeline() {
  const cues = [];
  const segments = [];
  let cursor = 0;
  for (const cut of cuts) {
    if (cut.pause) {
      cursor += cut.pause;
      continue;
    }
    const [first, last] = cut.lines;
    const timings = duoRecordings[cut.take];
    const offset = cursor - timings[first][0];
    for (let i = first; i <= last; i++) {
      const [speaker, words, originalScene] = scripts[cut.take][i];
      const [start, end] = timings[i];
      cues.push({
        speaker, text: spoken(words), start: seconds(offset + start), end: seconds(offset + end),
        scene: cut.scenes?.[i - first] ?? originalScene,
      });
    }
    cursor = cues.at(-1).end;
    const [sourceStart, sourceEnd] = cut.audio;
    segments.push({ take: cut.take, sourceStart, sourceEnd, playAt: cut.playAt });
  }
  return { duration: seconds(cursor + 1.44), segments, cues };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(welcomeTimeline()));
}
