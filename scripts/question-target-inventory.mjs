// Audit the standard trivia bank against the 300-per-topic / 50-per-level target.
// This counts distinct facts across all four formats; a fact appearing in several
// formats or reviewed rewordings counts once toward the topic total.
// Family and Challenge editions are reported separately and never inflate the
// standard topic target. Mixed Bag is a derived draw, not a separate topic.
import { categories } from '../public/game-config.js';
import { formatRowsForAudit, choiceRowsForAudit, questionLevelAudit } from '../questions.js';
import { triviaFactId } from '../related-trivia-facts.js';
import { gridQuestionCatalogue } from '../grid-gambit-bank.js';
import { boardExpert } from '../board-questions.js';
import { currentLevel, retiredReason } from '../question-levels.js';
import { pathToFileURL } from 'node:url';

export const QUESTION_TARGET = 300;
export const LEVEL_TARGET = 50;
export const LEVELS = Object.freeze([1, 2, 3, 4, 5, 6]);
export const FORMATS = Object.freeze(['choice', 'boolean', 'estimate', 'order']);

const normalisePrompt = value => String(value).normalize('NFKC').toLocaleLowerCase('en-GB')
  .replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();

function makeTopicRows() {
  const rows = [];
  for (const entry of formatRowsForAudit()) {
    rows.push({
      category: entry.category,
      format: entry.format,
      level: Number.isInteger(entry.level) ? entry.level : null,
      prompt: entry.row[0],
      factId: triviaFactId(entry.row[0]),
      source: 'shared-bank',
    });
  }
  // Board Expert can serve all four formats in Board Race. Include only
  // facts that are genuinely new to the shared bank; repeated facts keep the
  // shared bank's existing difficulty instead of becoming artificial conflicts.
  const known = new Set(rows.map(row => `${row.category}:${row.factId}`));
  for (const [category, formats] of Object.entries(boardExpert)) {
    for (const [format, row] of Object.entries(formats)) {
      const factId = triviaFactId(row[0]);
      const key = `${category}:${factId}`;
      if (known.has(key) || retiredReason(category, format, row[0])) continue;
      known.add(key);
      rows.push({
        category,
        format,
        level: currentLevel(category, format, row[0], 6),
        prompt: row[0],
        factId,
        source: 'board-expert',
      });
    }
  }
  // Grid Gambit has a dedicated six-level catalogue. Count any genuinely new
  // facts it contributes to the standard topic pool, deduplicating everything
  // already present in the shared quiz bank or Board Expert.
  for (const entry of gridQuestionCatalogue) {
    const factId = triviaFactId(entry.prompt);
    const key = `${entry.category}:${factId}`;
    if (known.has(key)) continue;
    known.add(key);
    rows.push({
      category: entry.category,
      format: 'choice',
      level: Number.isInteger(entry.difficulty) ? entry.difficulty : null,
      prompt: entry.prompt,
      factId,
      source: 'grid-gambit',
    });
  }
  return rows;
}

function makeEditionSummary() {
  const editions = new Map();
  for (const entry of choiceRowsForAudit()) {
    if (entry.from !== 'edition') continue;
    const name = entry.edition ?? 'unspecified';
    if (!editions.has(name)) editions.set(name, new Map());
    editions.get(name).set(`${entry.category}:${triviaFactId(entry.row[0])}`, entry);
  }
  return Object.fromEntries([...editions].map(([name, rows]) => [name, {
    distinctFacts: rows.size,
    byTopic: Object.fromEntries([...rows.values()].reduce((map, row) => {
      map.set(row.category, (map.get(row.category) ?? 0) + 1);
      return map;
    }, new Map())),
  }]));
}

export function buildQuestionTargetInventory() {
  const selectable = categories.filter(([id]) => id !== 'mixed');
  const topicIds = new Set(selectable.map(([id]) => id));
  const rows = makeTopicRows().filter(row => topicIds.has(row.category));
  const topics = selectable.map(([id, name, , , , , specialist]) => {
    const topicRows = rows.filter(row => row.category === id);
    const facts = new Map();
    const formatFacts = new Map();
    const duplicatePrompts = new Map();

    for (const row of topicRows) {
      const key = row.factId;
      const existing = facts.get(key);
      if (!existing) facts.set(key, {level: row.level, levels: new Set([row.level]), formats: new Set([row.format]), prompts: new Set([row.prompt]), sources: new Set([row.source])});
      else {
        existing.formats.add(row.format);
        existing.prompts.add(row.prompt);
        existing.levels.add(row.level);
        existing.sources.add(row.source);
        if (existing.levels.size > 1) existing.levelConflict = true;
      }
      const formatKey = `${row.format}:${key}`;
      if (!formatFacts.has(formatKey)) formatFacts.set(formatKey, {format: row.format, factId: key, level: row.level});
      const promptKey = normalisePrompt(row.prompt);
      const sameText = duplicatePrompts.get(promptKey) ?? new Set();
      sameText.add(key);
      duplicatePrompts.set(promptKey, sameText);
    }

    const byLevel = Object.fromEntries(LEVELS.map(level => [level, 0]));
    let ungraded = 0;
    let levelConflicts = 0;
    const levelConflictDetails = [];
    for (const [factId, fact] of facts) {
      if (fact.levelConflict) {
        levelConflicts++;
        levelConflictDetails.push({
          factId,
          prompt: [...fact.prompts][0],
          levels: [...fact.levels].sort((a, b) => (a ?? 0) - (b ?? 0)),
          formats: [...fact.formats],
          sources: [...fact.sources],
        });
        // A fact with contradictory level assignments is not safely countable
        // toward any one level until the editorial conflict is resolved.
        ungraded++;
      } else if (!Number.isInteger(fact.level) || fact.level < 1 || fact.level > 6) ungraded++;
      else byLevel[fact.level]++;
    }
    const byFormat = Object.fromEntries(FORMATS.map(format => [format, 0]));
    const byFormatAndLevel = Object.fromEntries(FORMATS.map(format => [format,
      Object.fromEntries(LEVELS.map(level => [level, 0]))]));
    for (const row of formatFacts.values()) {
      byFormat[row.format]++;
      if (Number.isInteger(row.level) && byFormatAndLevel[row.format][row.level] !== undefined) {
        byFormatAndLevel[row.format][row.level]++;
      }
    }
    const total = facts.size;
    const exactPromptCollisions = [...duplicatePrompts.values()].filter(ids => ids.size > 1).length;
    return {
      id, name, specialist: Boolean(specialist),
      total, target: QUESTION_TARGET, remaining: Math.max(0, QUESTION_TARGET - total),
      overTarget: Math.max(0, total - QUESTION_TARGET),
      byLevel,
      levelRemaining: Object.fromEntries(LEVELS.map(level => [level, Math.max(0, LEVEL_TARGET - byLevel[level])])),
      byFormat, byFormatAndLevel,
      ungraded, levelConflicts, levelConflictDetails, exactPromptCollisions,
      meetsTopicTarget: total >= QUESTION_TARGET && ungraded === 0 && levelConflicts === 0,
      meetsAllLevelTargets: LEVELS.every(level => byLevel[level] >= LEVEL_TARGET),
    };
  });

  const totals = topics.reduce((out, topic) => {
    out.distinctTopicFacts += topic.total;
    out.remaining += topic.remaining;
    out.ungraded += topic.ungraded;
    out.levelConflicts += topic.levelConflicts;
    for (const level of LEVELS) out.byLevel[level] += topic.byLevel[level];
    for (const format of FORMATS) out.byFormat[format] += topic.byFormat[format];
    return out;
  }, {
    distinctTopicFacts: 0, remaining: 0, ungraded: 0, levelConflicts: 0,
    byLevel: Object.fromEntries(LEVELS.map(level => [level, 0])),
    byFormat: Object.fromEntries(FORMATS.map(format => [format, 0])),
  });

  return {
    generatedAt: new Date().toISOString(),
    rules: {
      targetTopics: topics.length,
      expectedTopics: 26,
      everydayTopics: topics.filter(topic => !topic.specialist).length,
      specialistTopics: topics.filter(topic => topic.specialist).length,
      targetPerTopic: QUESTION_TARGET,
      targetPerLevel: LEVEL_TARGET,
      levels: [...LEVELS],
      formats: [...FORMATS],
      formatsShareOneTopicTotal: true,
      distinctFactsDeduplicatedAcrossFormats: true,
      mixedBagIsDerivedAndExcludedFromTarget: true,
      familyAndChallengeAreSeparateEditions: true,
      note: 'Exact prompt collisions are flagged for review; semantic duplicates require editorial review.',
    },
    totals,
    topics,
    separateEditions: makeEditionSummary(),
    gradeAuditErrors: questionLevelAudit(),
    summary: {
      topicsAtTarget: topics.filter(topic => topic.total >= QUESTION_TARGET).length,
      topicsWithAllSixLevelsAtTarget: topics.filter(topic => topic.meetsAllLevelTargets).length,
      topicsFullyReady: topics.filter(topic => topic.meetsTopicTarget && topic.meetsAllLevelTargets).length,
      topicsWithUngradedFacts: topics.filter(topic => topic.ungraded > 0).length,
      topicsWithLevelConflicts: topics.filter(topic => topic.levelConflicts > 0).length,
      exactPromptCollisionCount: topics.reduce((sum, topic) => sum + topic.exactPromptCollisions, 0),
    },
  };
}

function renderMarkdown(report) {
  const lines = [
    '# Jambaloop question-target inventory',
    '',
    `Generated: ${report.generatedAt}`,
    '',
    `Target: ${report.rules.targetPerTopic} distinct facts per topic; ${report.rules.targetPerLevel} per level; four formats share the same total.`,
    '',
    `Coverage: ${report.summary.topicsAtTarget}/${report.rules.targetTopics} topics at 300; ${report.summary.topicsWithAllSixLevelsAtTarget}/${report.rules.targetTopics} topics have at least 50 at every level.`,
    '',
    '| Topic | Total | L1 | L2 | L3 | L4 | L5 | L6 | Remaining | Ungraded |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...report.topics.map(topic => `| ${topic.name} | ${topic.total} | ${LEVELS.map(level => topic.byLevel[level]).join(' | ')} | ${topic.remaining} | ${topic.ungraded} |`),
    '',
    '## Priority gaps',
    '',
    ...[...report.topics].filter(topic => topic.remaining > 0 || Object.values(topic.levelRemaining).some(value => value > 0))
      .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name))
      .map(topic => `- ${topic.name}: ${topic.remaining} facts to reach 300; level gaps ${LEVELS.map(level => `L${level} ${topic.levelRemaining[level]}`).join(', ')}.`),
    '',
    '## Format coverage (format counts overlap when the same fact is available in multiple formats)',
    '',
    '| Topic | Multiple choice | True/false | Estimates | Ordering |',
    '|---|---:|---:|---:|---:|',
    ...report.topics.map(topic => `| ${topic.name} | ${topic.byFormat.choice} | ${topic.byFormat.boolean} | ${topic.byFormat.estimate} | ${topic.byFormat.order} |`),
    '',
    '## Gap to 50 at each level',
    '',
    '| Topic | L1 | L2 | L3 | L4 | L5 | L6 | Gap to 300 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...report.topics.map(topic => `| ${topic.name} | ${LEVELS.map(level => topic.levelRemaining[level]).join(' | ')} | ${topic.remaining} |`),
    '',
    '## Formats at each level (distinct facts available in that format; L1–L6)',
    '',
    '| Topic | Multiple choice | True/false | Estimates | Ordering |',
    '|---|---|---|---|---|',
    ...report.topics.map(topic => `| ${topic.name} | ${FORMATS.map(format => LEVELS.map(level => topic.byFormatAndLevel[format][level]).join('/')).join(' | ')} |`),
    '',
    '## Data-quality warnings',
    '',
    `- Ungraded distinct facts: ${report.totals.ungraded}`,
    `- Level conflicts: ${report.totals.levelConflicts}`,
    ...report.topics.flatMap(topic => topic.levelConflictDetails.map(conflict =>
      `- ${topic.name}: "${conflict.prompt}" has conflicting levels ${conflict.levels.join(' / ')} (formats: ${conflict.formats.join(', ')}; sources: ${conflict.sources.join(', ')}).`)),
    `- Exact-prompt collisions across different fact IDs: ${report.summary.exactPromptCollisionCount}`,
    `- Grade audit errors: ${report.gradeAuditErrors.length}`,
    '',
    '## Separate editions',
    '',
    '`Family` and `Challenge` edition counts are shown separately and are not included in the 26-topic standard target.',
    '',
    '```json',
    JSON.stringify(report.separateEditions, null, 2),
    '```',
    '',
  ];
  return lines.join('\n');
}

const args = new Set(process.argv.slice(2));
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = buildQuestionTargetInventory();
  if (args.has('--json')) console.log(JSON.stringify(report, null, 2));
  else console.log(renderMarkdown(report));
}
