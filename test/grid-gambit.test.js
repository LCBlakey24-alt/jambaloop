import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceGridGambit, publicGridGambit, startGridGambit, submitGridGambit} from '../grid-gambit.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {reconnectWindow} from '../room-presence.js';
import {gridQuestionCatalogue} from '../grid-gambit-bank.js';

const publish = () => {};

function makeRoom(count = 3) {
  const players = new Map(Array.from({length:count}, (_, i) => [
    'seat-key-' + i, {id:'p' + i, name:'Player ' + i, avatar:i, score:0, wins:0},
  ]));
  const room = {
    code:'GAMBIT', host:'host-key', game:1, mode:'gridgambit', count:36, index:0,
    players, seen:new Set(), lastSeen:new Map([...players.keys()].map(key => [key, Date.now()])),
  };
  startGridGambit(room, publish);
  return room;
}

const state = (room, key = room.host) => publicGridGambit(room, key);
const action = (room, key, data) => submitGridGambit(room, key, {
  game:room.game, index:room.index, turn:room.party.turn, ...data,
}, publish)[0];
const nextTile = room => state(room).board.flatMap(column => column.tiles).find(tile => !tile.used);
const serverQuestion = (room, tile) => room.party.columns
  .find(column => tile.id.startsWith(column.category + ':')).questions[tile.level - 1];

test('six topic columns expose only stakes; picks and private answers bind to the active player, game, turn and tile', () => {
  const room = makeRoom();
  const active = room.party.active;
  const other = [...room.players.keys()].find(key => key !== active);
  const board = state(room).board;
  assert.equal(board.length,6);
  assert.equal(new Set(board.map(column => column.category)).size,6);
  const tiles = board.flatMap(column => column.tiles);
  assert.equal(new Set(tiles.map(tile => tile.id)).size,36);
  assert.ok(board.every(column => column.tiles.every((tile,i) => tile.level === i+1 && tile.points === 100*(i+1) && !tile.used)));
  const tile = board[1].tiles[4];
  const question = serverQuestion(room,tile);
  const futurePrompt = room.party.columns[0].questions[0].prompt;
  for (const key of [room.host, active, other]) {
    const json = JSON.stringify(state(room,key));
    assert.ok(!json.includes(question.prompt) && !json.includes(futurePrompt));
    for (const secret of [...room.players.keys(),room.host]) assert.ok(!json.includes(secret));
  }
  const pick = {action:'pick',tile:tile.id};
  assert.equal(action(room,other,pick),403);
  assert.equal(action(room,room.host,pick),403);
  assert.equal(action(room,active,{...pick,tile:100}),400);
  assert.equal(action(room,active,{...pick,game:0}),409);
  assert.equal(action(room,active,{...pick,turn:0}),409);
  assert.equal(action(room,active,{...pick,index:1}),409);
  assert.equal(action(room,active,pick),204);
  assert.equal(action(room,active,pick),409);
  assert.deepEqual([...room.seen],[question.historyId]);
  assert.equal(room.phase,'grid-question');
  // Since 19 December 2026 the onlookers get the question too, to play along; never the key or anyone's choice.
  for (const key of [room.host,active,other]) {
    const view = state(room,key);
    assert.deepEqual(view.question,{prompt:question.prompt,options:question.options,historyId:question.historyId});
    assert.equal(view.result,undefined);
    assert.equal(JSON.stringify(view).includes(futurePrompt),false);
    assert.equal(Object.hasOwn(view.question,'correct'),false);
  }
  const answer = {action:'answer',tile:tile.id,option:question.correct};
  assert.equal(action(room,room.host,answer),403);
  assert.equal(action(room,other,answer),403);
  assert.equal(action(room,active,{...answer,turn:room.party.turn-1}),409);
  assert.equal(action(room,active,{...answer,tile:tiles[0].id}),409);
  for (const option of [-1,4,'1',1.5,null]) assert.equal(action(room,active,{...answer,option}),400);
  assert.equal(action(room,active,answer),204);
  assert.equal(action(room,active,answer),409);
  assert.equal(room.phase,'grid-reveal');
  assert.equal(state(room).remaining,35);
  assert.equal(room.players.get(active).score,500);
  assert.deepEqual(state(room,other).result,{correct:question.correct,choice:question.correct,points:500,skipped:false,guessers:0,guessedRight:0});
  assert.equal(state(room).board[1].tiles[4].used,true);
  advanceGridGambit(room,publish);
  assert.notEqual(room.party.active,active);
  assert.equal(action(room,room.party.active,pick),409,'spent tiles cannot be replayed');
});

test('a sourced tile shares its exact reference only at the reveal, and an editorial tile never invents one', () => {
  const sourced = gridQuestionCatalogue.find(row => row.source);
  const editorial = gridQuestionCatalogue.find(row => !row.source);
  for (const row of [sourced, editorial]) {
    const room = makeRoom();
    const column = room.party.columns.find(item => item.category === row.category) ?? room.party.columns[0];
    column.category = row.category;
    column.questions[row.difficulty - 1] = {
      prompt:row.prompt, options:[...row.distractors, row.answer], correct:3, historyId:row.historyId, source:row.source,
    };
    const tile = state(room).board.find(item => item.category === row.category).tiles[row.difficulty - 1];
    const active = room.party.active;
    const other = [...room.players.keys()].find(key => key !== active);
    assert.equal(action(room,active,{action:'pick',tile:tile.id}),204);
    assert.equal(Object.hasOwn(state(room).question,'source'),false);
    assert.equal(Object.hasOwn(state(room,active).question,'source'),false);
    assert.equal(Object.hasOwn(state(room,other).question,'source'),false);
    assert.equal(action(room,active,{action:'answer',tile:tile.id,option:3}),204);
    for (const key of [room.host,active,other]) {
      const question = state(room,key).question;
      assert.equal(Object.hasOwn(question,'source'),Boolean(row.source));
      assert.equal(question.source,row.source);
    }
  }
});

test('36 resolved cells finish a fair 12-player game with misses, tied scores and separate rematch history', () => {
  const room = makeRoom(12);
  const turns = [];
  const expected = new Map([...room.players.keys()].map(key => [key,0]));
  const participants = [...room.players.keys()];
  for (let i=0;i<36;i++) {
    assert.equal(room.index,i);
    assert.equal(room.party.turn,i+1);
    const key = room.party.active;
    turns.push(key);
    const tile = nextTile(room);
    const question = serverQuestion(room,tile);
    assert.equal(action(room,key,{action:'pick',tile:tile.id}),204);
    const correct = i % 3 === 0;
    const option = correct ? question.correct : (question.correct+1)%4;
    assert.equal(action(room,key,{action:'answer',tile:tile.id,option}),204);
    expected.set(key,expected.get(key)+(correct ? tile.points : 0));
    assert.equal(state(room).result.points,correct ? tile.points : 0);
    advanceGridGambit(room,publish);
  }
  assert.equal(room.phase,'finished');
  assert.equal(state(room).remaining,0);
  assert.deepEqual(turns.slice(0,12),turns.slice(12,24));
  assert.deepEqual(turns.slice(0,12),turns.slice(24));
  assert.equal(new Set(turns).size,12);
  assert.ok(participants.every(key => room.players.get(key).score === expected.get(key)));
  assert.equal(room.seen.size,36);
  const before = [...room.seen];
  startGridGambit(room,publish);
  assert.equal(state(room).remaining,36);
  assert.deepEqual([...room.seen],before,'only a tile actually shown enters history');
});

test('only the TV can skip without confirmation after grace, a missed pick costs no tile and an opened question forfeits once', () => {
  const room = makeRoom();
  const first = room.party.active;
  const others = [...room.players.keys()].filter(key => key!==first);
  const skip = {action:'skip'};
  assert.equal(state(room).canSkip,false);
  assert.equal(action(room,room.host,skip),409);
  room.lastSeen.set(first,Date.now()-reconnectWindow-10);
  assert.equal(state(room).canSkip,true);
  assert.equal(state(room,others[0]).canSkip,false);
  assert.equal(action(room,others[0],skip),403);
  assert.equal(action(room,room.host,skip),204);
  assert.equal(state(room).remaining,36);
  assert.equal(room.index,0);
  assert.equal(room.party.turn,2);
  const key = room.party.active;
  assert.notEqual(key,first);
  assert.equal(action(room,room.host,{...skip,turn:1}),409);
  const tile = nextTile(room);
  assert.equal(action(room,key,{action:'pick',tile:tile.id}),204);
  const passed = {action:'skip',tile:tile.id};
  room.lastSeen.set(key,Date.now()-reconnectWindow-10);
  assert.equal(state(room).canSkip,true);
  room.lastSeen.set(key,Date.now());
  assert.equal(action(room,room.host,passed),409,'a returning player keeps the selected tile');
  room.lastSeen.set(key,Date.now()-reconnectWindow-10);
  assert.equal(action(room,room.host,skip),409,'stale pre-pick skip cannot clear an open tile');
  assert.equal(action(room,room.host,passed),204);
  assert.equal(action(room,room.host,passed),409);
  assert.equal(state(room).remaining,35);
  assert.deepEqual(state(room).result,{correct:serverQuestion(room,tile).correct,choice:null,points:0,skipped:true,guessers:0,guessedRight:0});
  assert.equal(room.players.get(key).score,0);
  for (const member of room.players.keys()) room.lastSeen.set(member,Date.now()-reconnectWindow-10);
  advanceGridGambit(room,publish);
  assert.equal(state(room).canSkip,false);
  assert.equal(action(room,room.host,skip),409);
  assert.equal(room.index,1);
});

test('a connected turn requires an explicit TV confirmation and the matching tile', () => {
  const room = makeRoom(2);
  const original = room.party.active;
  const pass = {action:'skip',confirm:true};
  assert.equal(state(room).canPass,true);
  assert.equal(state(room,original).canPass,false);
  assert.equal(action(room,original,pass),403);
  assert.equal(action(room,room.host,{...pass,confirm:'true'}),409);
  assert.equal(action(room,room.host,pass),204);
  assert.notEqual(room.party.active,original);
  assert.equal(state(room).remaining,36);
  const active = room.party.active;
  const tile = nextTile(room);
  assert.equal(action(room,active,{action:'pick',tile:tile.id}),204);
  assert.equal(action(room,room.host,pass),409);
  assert.equal(action(room,room.host,{...pass,tile:tile.id}),204);
  assert.equal(state(room).result.points,0);
  assert.equal(state(room).result.skipped,true);
  assert.equal(state(room).remaining,35);
  assert.equal(state(room).canPass,false);
});

test('a sealed room resumes the exact active seat, selected question, hidden key and scored tile', () => {
  const room = makeRoom();
  const tile = nextTile(room);
  const active = room.party.active;
  const question = serverQuestion(room,tile);
  assert.equal(action(room,active,{action:'pick',tile:tile.id}),204);
  const key = sealingKey('grid-gambit-engine-test-secret');
  const saved = keepRoom(key,room);
  assert.deepEqual(saved.skipped,[]);
  const restored = openKept(key,saved.room,saved.faces).room;
  assert.deepEqual(state(restored,active),state(room,active));
  const other = [...room.players.keys()].find(player => player!==active);
  assert.deepEqual(state(restored,other),state(room,other));
  // A play-along guess survives the handover and is still counted once.
  assert.equal(action(restored,other,{action:'along',tile:tile.id,option:question.correct}),204);
  const answer = {action:'answer',tile:tile.id,option:question.correct};
  assert.equal(action(restored,active,answer),204);
  const scored = keepRoom(key,restored);
  const again = openKept(key,scored.room,scored.faces).room;
  assert.equal(action(again,active,answer),409);
  assert.equal(again.players.get(active).score,tile.points);
  assert.equal(state(again).remaining,35);
  assert.deepEqual([state(again).result.guessers,state(again).result.guessedRight],[1,1]);
  assert.deepEqual(state(again,other).playAlong,{guessed:1,right:1});
});

// Big groups (19 December 2026): up to 30 players, one pick each per lap, and everyone else plays along privately.
test('thirty players: one pick each, private play-along guesses that score nothing and leak nowhere', async () => {
  const {maximumPlayers, capacityError} = await import('../public/game-config.js');
  assert.equal(maximumPlayers('gridgambit'),30);
  assert.match(capacityError('gridgambit','individual',31),/Grid Gambit supports up to 30 players; this room has 31/);
  const room = makeRoom(30);
  assert.equal(room.count,30,'36 tiles make one whole lap of 30');
  const keys = [...room.players.keys()];
  const picked = [];
  let lastRight = 0;
  for (let turn = 0; turn < 30; turn++) {
    const active = room.party.active;
    picked.push(active);
    const tile = nextTile(room);
    const question = serverQuestion(room,tile);
    // Before the pick there is nothing to play along with.
    assert.equal(action(room,keys.find(key => key !== active),{action:'along',tile:tile.id,option:0}),409);
    assert.equal(action(room,active,{action:'pick',tile:tile.id}),204);
    const onlookers = keys.filter(key => key !== active);
    const wrong = (question.correct + 1) % question.options.length;
    onlookers.forEach((key,i) => assert.equal(action(room,key,{action:'along',tile:tile.id,option:i % 3 ? question.correct : wrong}),204));
    assert.equal(action(room,onlookers[0],{action:'along',tile:tile.id,option:question.correct}),204,'a repeat is ignored');
    assert.equal(action(room,active,{action:'along',tile:tile.id,option:0}),409,'the player on turn answers instead');
    assert.equal(action(room,room.host,{action:'along',tile:tile.id,option:0}),403);
    // Privacy: the TV and other phones see only how many are playing along, never a guess.
    const tv = state(room);
    assert.equal(tv.playingAlong,29);
    assert.equal(tv.yourGuess,undefined);
    assert.equal(state(room,onlookers[1]).yourGuess.option,question.correct);
    assert.equal(state(room,onlookers[1]).yourGuess.right,undefined,'no verdict before the reveal');
    assert.equal(state(room,onlookers[0]).canGuess,false);
    assert.equal(state(room,active).yourGuess,undefined);
    const before = room.players.get(onlookers[1]).score;
    assert.equal(action(room,active,{action:'answer',tile:tile.id,option:question.correct}),204);
    assert.equal(room.players.get(onlookers[1]).score,before,'play along scores nothing');
    lastRight = onlookers.filter((_,i) => i % 3).length;
    assert.deepEqual([state(room).result.guessers,state(room).result.guessedRight],[29,lastRight]);
    assert.equal(state(room,onlookers[0]).yourGuess.right,false);
    advanceGridGambit(room,publish);
    if (room.phase !== 'finished') assert.equal(state(room,onlookers[1]).yourGuess,undefined,'a new turn starts clean');
  }
  assert.equal(room.phase,'finished');
  assert.equal(new Set(picked).size,30,'everyone picked exactly once');
  const tallies = keys.map(key => state(room,key).playAlong?.guessed ?? 0);
  assert.deepEqual([...new Set(tallies)],[29],'everyone played along on every other turn');
});
