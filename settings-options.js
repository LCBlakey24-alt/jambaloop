import {makeQuestions,makeSoCloseQuestions} from './questions.js';
import {rareFindBank,panelBank} from './rare-find-bank.js';
import {questionCounts,isEstimateShow} from './public/game-config.js';
import {gradedModes,inQuestionBand,questionDifficulties} from './public/play-controls.js';

const cache = new Map();
function supply(settings, band) {
  const {mode,category='mixed',format='choice',includeChristmas=false,difficulty='standard',rareScoring='panel',privateQuestions=false}=settings;
  const key=JSON.stringify([mode,category,format,includeChristmas,difficulty,rareScoring,privateQuestions,band]);
  if(cache.has(key))return cache.get(key);
  const count=mode==='rare'
    ? (rareScoring==='panel'?panelBank:rareFindBank).filter(row=>inQuestionBand(row.difficulty,band)).length
    : isEstimateShow(mode) ? makeSoCloseQuestions(category,10000,new Set(),includeChristmas,band).length
    : makeQuestions(privateQuestions||!['classic','dice','showdown','edge'].includes(mode)?'mixed':category,10000,new Set(),
      privateQuestions?'choice+boolean':['potato','catchup','spotlight','edge'].includes(mode)?'choice':format,includeChristmas,
      privateQuestions?'standard':difficulty,band).length;
  cache.set(key,count);
  return count;
}

/** Supply metadata only: never returns prompts, answer keys or random decks. */
export function settingsOptions(settings) {
  const {mode,format='choice',category='mixed',questionDifficulty='mixed'}=settings;
  const graded=gradedModes.includes(mode) && !settings.customQuiz;
  const bands=graded?questionDifficulties.map(([id,label])=>({id,label,available:supply(settings,id)})):[];
  const available=graded?supply(settings,questionDifficulty):undefined;
  let counts=questionCounts(mode,settings.privateQuestions?'choice':format,settings.privateQuestions?'mixed':category);
  if(graded && ['classic','dice','showdown','soclose','rare','edge'].includes(mode) && !settings.privateQuestions) {
    counts=counts.filter(count=>count<=available);
    if(!counts.length && available>0)counts=[available];
  }
  return {bands,counts,available,valid:!graded || available>0,
    note:graded && !available?'No questions in this topic and source at the selected difficulty. Choose another topic, source or difficulty.'
      :graded && available<15?`${available} questions available at this difficulty. ${mode==='wayoff'?'Longer elimination games may reuse these questions.':'Round lengths are limited to this pool.'}`:''};
}
