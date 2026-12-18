import {makeQuestions,makeSoCloseQuestions} from './questions.js';
import {rareFindBank,panelBank} from './rare-find-bank.js';
import {questionCounts,isEstimateShow} from './public/game-config.js';
import {gradedModes,inQuestionBand,questionDifficulties} from './public/play-controls.js';
import {hasSeenTriviaFact} from './related-trivia-facts.js';

const cache = new Map();
function questionPool(settings, band, seen = new Set()) {
  const {mode,category='mixed',format='choice',includeChristmas=false,difficulty='standard',rareScoring='panel',privateQuestions=false}=settings;
  if(mode==='rare') return (rareScoring==='panel'?panelBank:rareFindBank)
    .filter(row=>inQuestionBand(row.difficulty,band))
    .map(row=>({prompt:row.prompt ?? row[0]}));
  if(isEstimateShow(mode)) return makeSoCloseQuestions(category,10000,seen,includeChristmas,band);
  return makeQuestions(privateQuestions||!['classic','dice','showdown','edge'].includes(mode)?'mixed':category,10000,seen,
    privateQuestions?'choice+boolean':['potato','catchup','spotlight','edge'].includes(mode)?'choice':format,includeChristmas,
    privateQuestions?'standard':difficulty,band);
}
function supply(settings, band) {
  const {mode,category='mixed',format='choice',includeChristmas=false,difficulty='standard',rareScoring='panel',privateQuestions=false}=settings;
  const key=JSON.stringify([mode,category,format,includeChristmas,difficulty,rareScoring,privateQuestions,band]);
  if(cache.has(key))return cache.get(key);
  const count=questionPool(settings,band,new Set()).length;
  cache.set(key,count);
  return count;
}

/** Supply metadata only: never returns prompts, answer keys or random decks. */
export function settingsOptions(settings, seen = new Set()) {
  const {mode,format='choice',category='mixed',questionDifficulty='mixed'}=settings;
  const graded=gradedModes.includes(mode) && !settings.customQuiz;
  const bands=graded?questionDifficulties.map(([id,label])=>({id,label,available:supply(settings,id)})):[];
  const available=graded?supply(settings,questionDifficulty):undefined;
  const unseen=graded?questionPool(settings,questionDifficulty,seen)
    .filter(question=>question.prompt && !hasSeenTriviaFact(seen,question.prompt)).length:undefined;
  let counts=questionCounts(mode,settings.privateQuestions?'choice':format,settings.privateQuestions?'mixed':category);
  if(graded && ['classic','dice','showdown','soclose','rare','edge'].includes(mode) && !settings.privateQuestions) {
    counts=counts.filter(count=>count<=available);
    if(!counts.length && available>0)counts=[available];
  }
  let note='';
  if(graded && !available) note='No questions in this topic and source at the selected difficulty. Choose another topic, source or difficulty.';
  else if(graded && unseen===0) note='No unseen questions remain at this topic and difficulty. Jambaloop will reuse the oldest questions first.';
  else if(graded && unseen<15) note=`Only ${unseen} unseen questions remain out of ${available} in this topic and difficulty. When they run out, Jambaloop will reuse the oldest questions first.`;
  else if(graded && available<15) note=`${available} questions available at this difficulty. Round lengths are limited to this pool.`;
  return {bands,counts,available,unseen,warning:graded && unseen<15,valid:!graded || available>0,note};
}
