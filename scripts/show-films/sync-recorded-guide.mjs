// Refresh the film ledger and English captions for a recorded guide before rendering it.
// Usage: node scripts/show-films/sync-recorded-guide.mjs bank relicriot colourcircuit
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {duoRecordings, duoTake} from '../../public/duo-recordings.js';
import {hosts, spoken} from '../../public/duo-scripts.js';
import {gameGuides} from '../../public/guide-scripts.js';

const root = new URL('../../', import.meta.url);
const ledgerPath = new URL('audio-source.json', import.meta.url);
const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
const modes = process.argv.slice(2);
if (!modes.length) throw new Error('Supply at least one recorded guide ID.');

function clock(seconds) {
  return new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);
}

function wrap(words, width) {
  const lines = [];
  for (const word of words) {
    if (!lines.length || lines.at(-1).length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] += ' ' + word;
  }
  return lines;
}

function captionBlocks({start, end, speaker, text}) {
  // Page the whole utterance so a line break never strands a last word.
  // Score valid two-line pages by reading length and natural phrase endings.
  const words = text.split(/\s+/);
  const choices = Array(words.length + 1);
  choices[words.length] = {cost:0};
  for (let start = words.length - 1; start >= 0; start--) {
    for (let end = start + 1; end <= words.length; end++) {
      const phrase = words.slice(start, end);
      const display = start === 0 ? [speaker + ':', ...phrase] : phrase;
      const wrapped = wrap(display, 41);
      if (wrapped.length > 2) break;
      const length = phrase.join(' ').length;
      const boundary = /[.!?,;:]$/.test(words[end - 1]);
      const cost = choices[end].cost + 1 + ((length - 56) / 35) ** 2 + (end < words.length && !boundary ? .65 : 0);
      if (!choices[start] || cost < choices[start].cost) choices[start] = {end, wrapped, cost};
    }
  }
  const groups = [];
  for (let start = 0; start < words.length;) {
    const {wrapped, end} = choices[start];
    if (start === 0) wrapped[0] = wrapped[0].slice(speaker.length + 2);
    groups.push(wrapped);
    start = end;
  }
  const weights = groups.map(lines => lines.join(' ').length);
  const total = weights.reduce((sum, n) => sum + n, 0);
  let elapsed = 0;
  return groups.map((lines, i) => {
    const from = start + (end - start) * elapsed / total;
    elapsed += weights[i];
    const to = i + 1 === groups.length ? end : start + (end - start) * elapsed / total;
    const words = lines.join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    return clock(from) + ' --> ' + clock(to) + '\n<v ' + speaker + '>' +
      (i === 0 ? speaker + ': ' : '') + words + '</v>';
  });
}

for (const mode of modes) {
  const key = 'guide-' + mode;
  const lines = Object.hasOwn(gameGuides, mode) && gameGuides[mode];
  const timings = duoRecordings[key];
  if (!lines || timings?.length !== lines.length) throw new Error('Missing recorded dialogue for ' + mode);
  const stem = 'public' + duoTake(key);
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'csv=p=0', fileURLToPath(new URL(stem, root))], {encoding:'utf8'}).trim());
  const cues = lines.map(([host, text], i) => {
    const [start, end] = timings[i];
    if (!(start >= (timings[i-1]?.[1] ?? 0) && end > start && end <= duration + .02)) {
      throw new Error(mode + ' recorded timing outside soundtrack at line ' + (i + 1));
    }
    return {start, end, speaker:hosts[host].name, text:spoken(text)};
  });
  ledger[mode] = {...ledger[mode], stem, duration:Number(duration.toFixed(3)), cues};
  writeFileSync(new URL('public/videos/' + mode + '.vtt', root), 'WEBVTT\n\n' + cues.flatMap(captionBlocks).join('\n\n') + '\n');
}
writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
