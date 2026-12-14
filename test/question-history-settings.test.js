import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsOptions} from '../settings-options.js';
import {makeQuestions} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';

test('setup reports the number of unseen questions in the selected topic and level',()=>{
  const settings={mode:'classic',category:'animals',format:'choice',difficulty:'standard',
    questionDifficulty:'easy',rareScoring:'panel',includeChristmas:false,privateQuestions:false};
  const all=makeQuestions('animals',10000,new Set(),'choice',false,'standard','easy');
  assert.ok(all.length>15,'fixture has enough eligible questions');
  const seen=new Set(all.slice(0,-4).map(question=>questionHistoryId(question.prompt)));
  const result=settingsOptions(settings,seen);
  assert.equal(result.available,all.length);
  assert.equal(result.unseen,4);
  assert.equal(result.warning,true);
  assert.match(result.note,/4 unseen questions remain/);
  assert.equal(result.valid,true,'A low unseen count warns but does not block the game');
});

test('setup reports a fresh pool after the browser history is cleared',()=>{
  const settings={mode:'classic',category:'animals',format:'choice',difficulty:'standard',
    questionDifficulty:'easy',rareScoring:'panel',includeChristmas:false,privateQuestions:false};
  const all=makeQuestions('animals',10000,new Set(),'choice',false,'standard','easy');
  const result=settingsOptions(settings,new Set());
  assert.equal(result.unseen,all.length);
  assert.equal(result.warning,false);
  assert.equal(result.note,'');
});
