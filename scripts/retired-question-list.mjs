// Writes docs/QUESTIONS_RETIRED_2026-12-23.md from the retirement data, so the list
// people read can never drift from the one the game uses.
//   node scripts/retired-question-list.mjs          rewrite the list
//   node scripts/retired-question-list.mjs --print  print it instead
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {categories} from '../public/game-config.js';
import {gridOnlyRows} from '../grid-gambit-bank.js';
import {authoredRowsForAudit} from '../questions.js';
import {retiredReason} from '../question-levels.js';

const reasons = {
  tooEasy: 'Too easy: most players would feel talked down to',
  specialist: 'Specialist only: no route to a sensible guess',
  exactNumber: 'Turns on an exact obscure number, date or measurement',
  wording: 'Ambiguous, out of date, doubtful or gives its own answer away',
  repeat: 'The same fact is already asked in this topic',
  noPage: 'No page we could open and check proves the answer',
};
const formats = {choice: 'Multiple choice', boolean: 'True or false', estimate: 'Estimate', order: 'Put in order'};
const scopes = {bank: '', challenge: ' (Challenge edition)', family: ' (Family edition)', grid: ' (Grid Gambit only)'};

const retiredRows = [
  ...authoredRowsForAudit().filter(row => row.retired)
    .map(({scope, category, format, authoredLevel, retired, row}) => ({scope, category, format, authoredLevel, retired, prompt: row[0]})),
  ...gridOnlyRows.map(row => ({scope: 'grid', category: row.category, format: 'choice', authoredLevel: row.difficulty,
    retired: retiredReason(row.category, 'choice', row.prompt, 'grid'), prompt: row.prompt})).filter(row => row.retired),
];

export function retiredQuestionList(rows = retiredRows) {
  const total = Object.keys(reasons).map(reason => [reason, rows.filter(row => row.retired === reason).length]);
  const lines = [
    '# Questions taken out of the draw, 23 December 2026', '',
    `${rows.length.toLocaleString('en-GB')} questions no longer come up in any game. Nothing was deleted: each row is still in its source pack,`,
    'and taking its prompt out of `retired-questions-2026-12-23.js` puts it back.',
    'The rules are in [the question level guide](QUESTION_LEVEL_GUIDE_2026-12-23.md).',
    'The number in brackets is the level the question had before.', '',
    'This page is written by `node scripts/retired-question-list.mjs`. Do not edit it by hand.', '',
    '| Reason | Questions |', '|---|---:|',
    ...total.map(([reason, count]) => `| ${reasons[reason]} | ${count} |`), '',
  ];
  for (const [category, name] of categories.filter(([id]) => id !== 'mixed')) {
    const inTopic = rows.filter(row => row.category === category);
    if (!inTopic.length) continue;
    lines.push(`## ${name} (${inTopic.length})`, '');
    for (const [reason, label] of Object.entries(reasons)) {
      const listed = inTopic.filter(row => row.retired === reason);
      if (!listed.length) continue;
      lines.push(`**${label}**`, '');
      for (const [format, title] of Object.entries(formats)) {
        for (const row of listed.filter(entry => entry.format === format)) {
          lines.push(`- ${title} (${row.authoredLevel})${scopes[row.scope]}: ${row.prompt}`);
        }
      }
      lines.push('');
    }
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--print')) process.stdout.write(retiredQuestionList());
  else writeFileSync(new URL('../docs/QUESTIONS_RETIRED_2026-12-23.md', import.meta.url), retiredQuestionList());
}
