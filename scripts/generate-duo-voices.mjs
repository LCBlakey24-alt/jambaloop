// Records Max and Poppy with ElevenLabs Dialogue (eleven_v3): each script is
// one natural back-and-forth take with mood tags such as [laughs] or
// [whispers]. Writes public/audio/duo/<key>.mp3 and the line timings to
// public/duo-recordings.js so captions follow the recording.
//   NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs [key ...] [--dry-run] [--redo]
//   NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs --staged=family|afterHours [--pools=<path prefix>,...] [--max=<characters>] [--stability=auto] [--dry-run]
// --staged records the unrecorded scripts in public/host-calls-staged-2026-12-26.js. Each take is
// numbered after the pool's current variants, and only once its mp3 and timings are saved is the
// line added to public/host-calls-2026-12-26.js, the one file the TV loads them from.
// --stability=auto records a take with any Poppy line at 1 (her accent holds) and the rest at 0.5.
// A dry run lists the local character budget without contacting ElevenLabs.
// Takes that already exist are skipped (unless --redo), and nothing starts if
// the month's remaining characters can't cover the batch. eleven_v3 dialogue has
// billed about 0.44 credits per script character on this account; pass
// --credits-per-character=<rate> (at most 1) to budget at a measured rate
// instead of one credit per character. Re-read the balance afterwards: it lags. The API key comes
// from XI_API_KEY or a network proxy that adds it. The free plan refuses cloud
// machines; a paid plan also carries the commercial licence.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { duoIntros, hosts, reactionTakes, skipQuips, stagedPool, welcomeBack, welcomeScript } from '../public/duo-scripts.js';
import { recordedStaged } from '../public/host-calls-2026-12-26.js';
import { stagedLines } from '../public/host-calls-staged-2026-12-26.js';
import { duoRecordings } from '../public/duo-recordings.js';
import { gameGuides, panelGuide } from '../public/guide-scripts.js';

const api = 'https://api.elevenlabs.io/v1';
const headers = { 'xi-api-key': process.env.XI_API_KEY || 'proxy-injected', 'content-type': 'application/json' };
const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const redo = args.includes('--redo');
// --stability=1 asks eleven_v3 for its most robust delivery: fewer flourishes, but the voice keeps its own
// accent. (Owner report, 29 November 2026: Poppy's Hot Potato calls drifted towards an Australian accent.)
const stabilityFlags = args.filter(arg => arg.startsWith('--stability='));
const valueOf = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const unknownOption = args.find(arg => arg.startsWith('--') && arg !== '--dry-run' && arg !== '--redo' && !stabilityFlags.includes(arg)
  && !['staged', 'pools', 'max', 'credits-per-character'].some(name => arg.startsWith(`--${name}=`)));
if (unknownOption) throw new Error('Unknown recording option: ' + unknownOption);
const level = stabilityFlags[0]?.slice('--stability='.length) ?? '0.5';
if (stabilityFlags.length > 1 || !['0', '0.5', '1', 'auto'].includes(level)) throw new Error('Stability must be 0, 0.5, 1 or auto.');
const stabilityFor = lines => level === 'auto' ? (lines.some(([host]) => host === 'poppy') ? 1 : 0.5) : Number(level);
const group = valueOf('staged');
if (group !== undefined && !['family', 'afterHours'].includes(group)) throw new Error('--staged must be family or afterHours.');
const poolFilter = valueOf('pools')?.split(',').filter(Boolean) ?? [];
const cap = Number(valueOf('max') ?? Infinity);
const rate = Number(valueOf('credits-per-character') ?? 1);
if (!(rate > 0 && rate <= 1)) throw new Error('--credits-per-character must be more than 0 and at most 1.');
const scripts = { ...duoIntros, welcome: welcomeScript, 'welcome-back': welcomeBack,
  ...Object.fromEntries(skipQuips.map((lines, index) => [`skip-${index + 1}`, lines])),
  ...reactionTakes,
  'guide-panel': panelGuide,
  ...Object.fromEntries(Object.entries(gameGuides).map(([mode, lines]) => [`guide-${mode}`, lines])) };
const wanted = args.filter(arg => !arg.startsWith('--'));
if (group && wanted.length) throw new Error('Name either keys or --staged, not both.');
const missing = wanted.filter(key => !Object.hasOwn(scripts, key));
if (missing.length) throw new Error('Unknown recording key: ' + missing.join(', '));
const folder = new URL('../public/audio/duo/', import.meta.url);
const recordings = { ...duoRecordings };
const characters = lines => lines.reduce((total, [, text]) => total + text.length, 0);

// Staged takes: every line not yet promoted, numbered after the pool's current variants.
const promoted = { family: { ...recordedStaged.family }, afterHours: { ...recordedStaged.afterHours } };
const stagedJobs = new Map();
if (group) {
  let total = 0;
  for (const [path, lines] of Object.entries(stagedLines(group))) {
    if (poolFilter.length && !poolFilter.some(prefix => path === prefix || path.startsWith(prefix + '.'))) continue;
    const { lines: live, prefix } = stagedPool(group, path);
    const done = new Set((promoted[group][path] ?? []).map(line => JSON.stringify(line)));
    let number = live.length;
    for (const line of lines) {
      if (done.has(JSON.stringify(line))) continue;
      const take = Array.isArray(line[0]) ? line : [line];
      if (total + characters(take) > cap) break;
      total += characters(take);
      const key = `${prefix}-${++number}`;
      scripts[key] = take;
      stagedJobs.set(key, { path, line });
    }
  }
}
const keys = group ? [...stagedJobs.keys()] : wanted.length ? [...new Set(wanted)] : Object.keys(scripts);
const jobs = group ? keys : keys.filter(key => redo || !recordings[key] || !existsSync(new URL(key + '.mp3', folder)));
const needed = jobs.reduce((sum, key) => sum + characters(scripts[key]), 0);
const estimate = Math.ceil(needed * rate);
console.log(`${jobs.length} ${jobs.length === 1 ? 'take' : 'takes'}, ${needed} script characters, stability ${level}.`);
if (rate !== 1) console.log(`Budgeted at ${rate} credits a character: about ${estimate} credits.`);
if (dry || jobs.length === 0) process.exit(0);
mkdirSync(folder, { recursive: true });
const check = await fetch(api + '/user/subscription', { headers });
if (!check.ok) throw new Error(`ElevenLabs subscription check failed (HTTP ${check.status}). Nothing was recorded.`);
const plan = await check.json();
if (!Number.isFinite(plan.character_limit) || !Number.isFinite(plan.character_count)) {
  throw new Error('ElevenLabs did not return a character allowance. Nothing was recorded.');
}
const left = plan.character_limit - plan.character_count;
console.log(`${jobs.length} takes to record, ${needed} characters; ${left} of ${plan.character_limit} left this month (${plan.tier}).`);
if (estimate > left) throw new Error('Not enough characters left this month. Nothing was recorded.');

const save = () => writeFileSync(new URL('../public/duo-recordings.js', import.meta.url), `// Caption timings for pre-recorded cast performances in public/audio/duo/<key>.mp3.
// Each line has a [start, end] pair in seconds on the finished recording.
export const duoRecordings = {
${Object.keys(recordings).sort().map(key => `  ${JSON.stringify(key)}: ${JSON.stringify(recordings[key])},`).join('\n')}
};

export const duoTake = key => \`/audio/duo/\${key}.mp3\`;
`);
const listPools = pools => Object.keys(pools).sort().map(path => `\n    ${JSON.stringify(path)}: [\n${pools[path].map(line => `      ${JSON.stringify(line)},`).join('\n')}\n    ],`).join('');
const savePromoted = () => writeFileSync(new URL('../public/host-calls-2026-12-26.js', import.meta.url), `// Host lines from the staged 26 December 2026 batch that HAVE been recorded.
// Generated by \`scripts/generate-duo-voices.mjs --staged=<group>\`: a line is
// written here only after its mp3 is saved in public/audio/duo/ and its
// caption timings are in public/duo-recordings.js, so the TV never plays a
// staged line that has no audio. The unrecorded scripts stay in
// public/host-calls-staged-2026-12-26.js, which nothing loads at runtime.
// \`family\` keys are pool paths in public/duo-scripts.js (e.g. "moments.funny.vote");
// \`afterHours\` keys are "<game>.<kind>" pools heard only in After Hours rooms.
export const recordedStaged = {
  family: {${listPools(promoted.family)}${Object.keys(promoted.family).length ? '\n  ' : ''}},
  afterHours: {${listPools(promoted.afterHours)}${Object.keys(promoted.afterHours).length ? '\n  ' : ''}},
};
`);
// A re-recorded file must be mastered again.
const ledgerUrl = new URL('../public/audio/mastered.json', import.meta.url);
const unmaster = key => {
  if (!existsSync(ledgerUrl)) return;
  const ledger = JSON.parse(readFileSync(ledgerUrl, 'utf8'));
  if (!ledger['duo/' + key + '.mp3']) return;
  delete ledger['duo/' + key + '.mp3'];
  writeFileSync(ledgerUrl, JSON.stringify(ledger, null, 1) + '\n');
};

for (const key of jobs) {
  const lines = scripts[key];
  const response = await fetch(`${api}/text-to-dialogue/with-timestamps?output_format=mp3_44100_96`, {
    method: 'POST', headers,
    body: JSON.stringify({ model_id: 'eleven_v3', settings: { stability: stabilityFor(lines) },
      inputs: lines.map(([host, text]) => ({ text, voice_id: hosts[host].voice })) }),
  });
  if (!response.ok) throw new Error(`${key}: ${response.status} ${await response.text()}`);
  const take = await response.json();
  const segments = take.voice_segments ?? [];
  const timings = lines.map((_, index) => {
    const parts = segments.filter(segment => segment.dialogue_input_index === index);
    if (!parts.length) throw new Error(`${key}: no timing for line ${index + 1}`);
    return [Math.round(Math.min(...parts.map(part => part.start_time_seconds)) * 100) / 100,
      Math.round(Math.max(...parts.map(part => part.end_time_seconds)) * 100) / 100];
  });
  unmaster(key);
  writeFileSync(new URL(key + '.mp3', folder), Buffer.from(take.audio_base64, 'base64'));
  recordings[key] = timings;
  save();
  // Only now, with the mp3 and its timings saved, does a staged line join the TV's pools.
  const staged = stagedJobs.get(key);
  if (staged) { (promoted[group][staged.path] ??= []).push(staged.line); savePromoted(); }
  console.log('recorded', key, `${timings.at(-1)[1]}s`);
}
const after = await (await fetch(api + '/user/subscription', { headers })).json();
console.log(`Done. ${after.character_limit - after.character_count} characters left this month.`);
