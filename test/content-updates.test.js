import test from 'node:test';
import assert from 'node:assert/strict';
import {modes} from '../public/game-config.js';
import {contentUpdatedOn,contentUpdatedLabel,contentUpdates} from '../public/content-updates.js';
import {asksFacts,factsCheckedOn} from '../public/content-date.js';

test('update labels distinguish factual-bank changes, creative editions and the whole-bank review',()=>{
  assert.equal(contentUpdatedLabel({mode:'classic'}),'Question bank updated 30 November 2026');
  assert.equal(contentUpdatedLabel({mode:'debate'}),'Debates updated 20 December 2026');
  assert.equal(contentUpdatedLabel({mode:'debate',afterDark:true}),'Debates updated 12 December 2026');
  assert.equal(contentUpdatedLabel({mode:'tracks'}),'Cards updated 1 December 2026');
  assert.equal(contentUpdatedLabel({mode:'tracks',afterDark:true}),'Cards updated 12 December 2026');
  assert.equal(contentUpdatedLabel({mode:'dontlook',afterDark:true}),'Clues updated 12 December 2026','the first After Hours Don’t Look! list');
  assert.equal(contentUpdatedLabel({mode:'brain'}),'Puzzles updated 30 November 2026');
  assert.equal(contentUpdatedOn({mode:'bluff'}),'2026-12-06','the eighth Bluff batch');
  assert.equal(contentUpdatedOn({mode:'bluff',afterDark:true}),'2026-12-12','the 12 December After Hours round');
  assert.equal(asksFacts('debate'),false);
  assert.equal(factsCheckedOn,'2026-11-27','a partial content release cannot advance the whole-bank review');
  const registered=new Set(modes.map(([id])=>id));
  for(const edition of Object.values(contentUpdates))for(const [mode,date] of Object.entries(edition)){
    assert.ok(registered.has(mode),mode);
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
  }
});

test('unchanged packs, custom quizzes and games without a changed bank do not inherit an update claim',()=>{
  for(const state of [
    {mode:'classic',quizTitle:'Our own quiz'},
    {mode:'quizrace'}, {mode:'quizrace',raceStyle:'symbols'},
    {mode:'rare',rareScoring:'panel'}, {mode:'rare'},
    {mode:'classic',difficulty:'family'}, {mode:'quizrace',difficulty:'challenge'},
    {mode:'classic',format:'boolean'}, {mode:'board',format:'boolean'},
    {mode:'bank'}, {mode:'relicriot'}, {mode:'colourcircuit'}, {mode:'bloodmoon'}, {mode:'shade'},
    {mode:'classic',afterDark:true}, {mode:'unknown'},
  ]){
    assert.equal(contentUpdatedOn(state),undefined,JSON.stringify(state));
    assert.equal(contentUpdatedLabel(state),'',JSON.stringify(state));
  }
  assert.equal(contentUpdatedOn({mode:'rare',rareScoring:'room'}),'2026-11-30');
  assert.equal(contentUpdatedOn({mode:'punchline',afterDark:true}),'2026-12-12');
  assert.equal(contentUpdatedOn({mode:'classic',format:'choice+boolean'}),'2026-11-30');
  assert.equal(contentUpdatedOn({mode:'spotlight',format:'boolean'}),'2026-11-30','Spotlight uses the expanded choice bank regardless of the unused format setting');
});
