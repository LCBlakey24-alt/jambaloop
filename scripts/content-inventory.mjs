// Reproducible counts from the actual assembled banks and selectors.
// Text uniqueness is not a semantic/editorial duplicate review.
import {familyPunchlinePrompts,familyBlankPrompts,familyReplyCards} from '../social-games.js';
import {familyBluffPrompts} from '../party-games.js';
import {samePagePrompts} from '../same-page.js';
import {topAnswersPrompts} from '../top-answers.js';
import {familyForkGoodCards,familyForkBadCards} from '../fork-game.js';
import {afterHoursPunchlines,afterHoursBlanks,afterHoursCards,afterHoursBluffs,afterHoursSamePage,afterHoursDebates} from '../after-hours.js';
import {afterDarkGood,afterDarkBad} from '../fork-after-dark.js';
import {debateScenarios} from '../debate-scenarios.js';
import {lookDecks} from '../dont-look-words.js';
import {afterHoursLookDecks} from '../dont-look-after-hours.js';
import {sketchPrompts} from '../sketch-prompts.js';
import {brainPuzzleBank} from '../brain-ladder.js';
import {comparisons} from '../more-less-bank.js';
import {rareFindBank,panelBank} from '../rare-find-bank.js';
import {makeQuestions,makeSoCloseQuestions,questionLevelAudit} from '../questions.js';
import {categories,modes} from '../public/game-config.js';
import {inQuestionBand} from '../public/play-controls.js';

const textKey=value=>String(value).normalize('NFKC').toLocaleLowerCase('en-GB')
  .replace(/[\p{P}\p{S}]/gu,' ').replace(/\s+/g,' ').trim();
const promptText=row=>typeof row==='string'?row:Array.isArray(row)?row[0]:row.prompt??row.answer??row.premise;
const unique=rows=>new Set(rows.map(row=>textKey(promptText(row)))).size;
const count=rows=>({rows:rows.length,uniqueText:unique(rows)});
const bands=['easy','medium','hard'];
const formats=['choice','boolean','estimate','order','mixed'];
const questions=(category,format,band='mixed')=>makeQuestions(category,100000,new Set(),format,false,'standard',band);
const byBand=rows=>Object.fromEntries(bands.map(band=>[band,rows.filter(row=>inQuestionBand(row.difficulty,band)).length]));
const debates=rows=>({...count(rows),matchups:rows.reduce((total,row)=>total+row.choices.length*(row.choices.length-1)/2,0)});
const sharedTrivia=Object.fromEntries(formats.map(format=>[format,{
  allLevels:questions('mixed',format).length,
  ...Object.fromEntries(bands.map(band=>[band,questions('mixed',format,band).length])),
}]));
const thinTrivia=[];
for(const [category,name] of categories){
  if(category==='mixed')continue;
  for(const format of formats.filter(format=>format!=='mixed'))for(const band of bands){
    const available=questions(category,format,band).length;
    if(available<=3)thinTrivia.push({category,name,format,band,available});
  }
}

const report={
  generatedAt:new Date().toISOString(),
  countingRules:[
    'Family and After Hours are separate selectable editions.',
    'Prompt/card text is normalised for case, punctuation and spacing; similar ideas still require editorial review.',
    'Shared trivia counts use current fact-identity deduplication; do not sum formats or bands to claim a unique total.',
    'Mixed Bag here excludes Christmas and specialist packs; category coverage lists all named topics.',
    'Reply cards and scenario pairings are separate from independently written prompts.',
    'Calculated puzzle instances and animal/action combinations are reported separately from authored ideas.',
    'Private quizzes and player answers are excluded from bundled-content totals.',
  ],
  creative:{
    punchline:{family:count(familyPunchlinePrompts),afterHours:count(afterHoursPunchlines)},
    cards:{family:{prompts:count(familyBlankPrompts),replyCards:count(familyReplyCards)},afterHours:{prompts:count(afterHoursBlanks),replyCards:count(afterHoursCards)}},
    samepage:{family:count(samePagePrompts),afterHours:count(afterHoursSamePage)},
    bluff:{family:count(familyBluffPrompts),afterHours:count(afterHoursBluffs)},
    topanswers:{family:count(topAnswersPrompts)},
    tracks:{family:{good:count(familyForkGoodCards),bad:count(familyForkBadCards)},afterHours:{good:count(afterDarkGood),bad:count(afterDarkBad)}},
    debate:{family:debates(debateScenarios),afterHours:debates(afterHoursDebates)},
    dontlook:{family:count(Object.values(lookDecks).flat()),decks:Object.fromEntries(Object.entries(lookDecks).map(([name,rows])=>[name,count(rows)])),afterHours:count(Object.values(afterHoursLookDecks).flat())},
    sketch:{total:count(sketchPrompts),standalone:count(sketchPrompts.filter(row=>!row.id.startsWith('scene-'))),combinations:count(sketchPrompts.filter(row=>row.id.startsWith('scene-'))),
      byDifficulty:Object.fromEntries(['easy','standard','challenge'].map(band=>[band,count(sketchPrompts.filter(row=>row.difficulty===band))]))},
    brain:{calculatedInstances:brainPuzzleBank.flat().length,
      templates:new Set(brainPuzzleBank.flat().map(row=>row.family??`original-level-${row.level}`)).size,
      byLevel:brainPuzzleBank.map((rows,index)=>({level:index+1,instances:rows.length}))},
  },
  factual:{sharedTrivia,
    soCloseAndWayOff:{allLevels:makeSoCloseQuestions('mixed',100000,new Set(),false).length,
      ...Object.fromEntries(bands.map(band=>[band,makeSoCloseQuestions('mixed',100000,new Set(),false,band).length]))},
    moreless:{comparisons:comparisons.length,byBand:byBand(comparisons)},
    rare:{room:{...count(rareFindBank),byBand:byBand(rareFindBank)},panel:{...count(panelBank),byBand:byBand(panelBank)}},
    emptyTriviaCombinations:thinTrivia.filter(row=>row.available===0),
    thinTriviaCombinations:thinTrivia,
    authoredGradeErrors:questionLevelAudit(),
  },
  catalogue:modes.map(([id,name])=>({id,name})).concat({id:'marble',name:'Marble Race'}),
  gameplayWithoutQuestionQuota:['bank','offer','relicriot','colourcircuit','shade','bloodmoon','marble'],
};
console.log(JSON.stringify(report,null,2));
