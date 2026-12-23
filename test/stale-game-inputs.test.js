import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {test} from 'node:test';
import { quickWheel } from './wheel-helpers.js';

async function start(t, settings, environment = {}) {
  const server = spawn(process.execPath, ['server.js'], {
    env: {...process.env, ...quickWheel, PORT:'0', PUBLIC_URL:'', ...environment},
    stdio:['ignore','pipe','inherit'],
  });
  t.after(() => server.kill());
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  const request = async (path, key, body, status = 200) => {
    const response = await fetch(origin + '/api/rooms' + path, {
      method:body === undefined ? 'GET' : 'POST',
      headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
      body:body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? undefined : await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  };
  const {code, host} = await request('', undefined, settings, 201);
  const path = '/' + code;
  const players = [];
  for (const name of ['Ada','Bo']) players.push((await request(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => request(path, key);
  const post = (action, key, body, status = 204) => request(path + '/' + action, key, body, status);
  const advance = async () => {
    const {game,index,phase} = await state();
    await post('advance', host, {game,index,phase});
  };
  return {host, players, state, post, advance};
}

async function until(read, matches, timeout = 15000) {
  const ends = Date.now() + timeout;
  let state;
  do {
    state = await read();
    if (matches(state)) return state;
    await delay(50);
  } while (Date.now() < ends);
  assert.fail('Timed out waiting for game state; last phase: ' + state?.phase);
}

test('delayed league answers and powers cannot cross into the next race', {timeout:30000}, async t => {
  const room = await start(t, {mode:'quizrace',category:'mixed',count:5,seconds:0,raceLeague:true}, {RACE_LENGTH_SCALE:'.05'});
  const [driver] = room.players;
  await room.advance();
  const first = await until(() => room.state(driver), s => Boolean(s.race?.own?.question));
  const oldAnswer = {game:first.game,raceRound:0,questionId:first.race.own.question.id,option:0};
  const oldPower = {game:first.game,raceRound:0,kind:'boost'};
  // Pre-update clients can still play an ordinary race or the league's first race.
  await room.post('race-power',driver,{game:first.game,kind:'shield'});
  await until(() => room.state(driver), s => s.phase === 'race-standings');
  await room.advance();
  const next = await until(() => room.state(driver), s => Boolean(s.race?.own?.question));
  assert.equal(next.game,first.game);
  assert.equal(next.race.own.question.id,oldAnswer.questionId,'question numbers restart for each race');
  assert.equal(next.league.round,1);
  await room.post('race-answer',driver,oldAnswer,409);
  await room.post('race-power',driver,oldPower,409);
  const {raceRound, ...unversioned} = oldAnswer;
  await room.post('race-answer',driver,unversioned,409);
  await room.post('race-power',driver,{game:first.game,kind:'boost'},409);
  const unchanged = await room.state(driver);
  assert.equal(unchanged.race.own.question.id,next.race.own.question.id);
  assert.equal(unchanged.race.own.boosts,next.race.own.boosts);
  assert.equal(Boolean(unchanged.race.own.armed),false);
  await room.post('race-power',driver,{...oldPower,raceRound:next.league.round});
  await room.post('race-answer',driver,{...oldAnswer,raceRound:next.league.round});
  const answered = await room.state(driver);
  assert.equal(answered.race.own.question,undefined);
  assert.ok(answered.race.own.feedback);
});

for (const format of ['choice','estimate']) {
  test('Board Race replacement rejects the previous ' + format + ' card and draft', {timeout:20000}, async t => {
    const room = await start(t, {mode:'board',category:'mixed',count:12,seconds:0,format,playStyle:'teams',teamCount:2}, {BOARD_START_POWERS:'2'});
    const [firstPlayer, secondPlayer] = room.players;
    await room.advance();
    const ready = await room.state();
    await room.post('roll',room.host,{game:ready.game,index:ready.index});
    const first = await until(() => room.state(), s => s.phase === 'question');
    const oldAnswer = {game:first.game,index:first.index,questionVersion:first.questionVersion ?? 0,option:format === 'estimate' ? 91 : 0};
    const oldDraft = {...oldAnswer,value:91};
    if (format === 'estimate') {
      await room.post('draft',firstPlayer,oldDraft);
      assert.equal((await room.state()).liveGuesses.rows[0].value,91);
    }
    // An answer that was valid for the old question is also cleared by the power.
    await room.post('answer',firstPlayer,oldAnswer);
    await room.post('board-power',secondPlayer,{game:first.game,power:'skip'});
    const replacement = await room.state();
    assert.equal((await room.state(firstPlayer)).selection,undefined);
    if (format === 'estimate') {
      await room.post('draft',firstPlayer,{...oldDraft,value:97});
      assert.deepEqual((await room.state()).liveGuesses.rows,[],'an old slider update cannot appear on the new question');
    }
    await room.post('answer',firstPlayer,oldAnswer,409);
    assert.equal(replacement.questionVersion,oldAnswer.questionVersion + 1);
    const latest = {...oldAnswer,questionVersion:replacement.questionVersion};
    if (format === 'estimate') {
      await room.post('draft',firstPlayer,{...latest,value:103});
      assert.equal((await room.state()).liveGuesses.rows[0].value,103);
    }
    await room.post('answer',firstPlayer,latest);
    assert.equal((await room.state(firstPlayer)).selection,oldAnswer.option);
    // The same square may be replaced twice; a single changed/unchanged flag is insufficient.
    await room.post('board-power',secondPlayer,{game:first.game,power:'skip'});
    await room.post('answer',firstPlayer,latest,409);
    const secondReplacement = await room.state();
    assert.equal(secondReplacement.questionVersion,replacement.questionVersion + 1);
    await room.post('answer',firstPlayer,{...latest,questionVersion:secondReplacement.questionVersion});
  });
}
