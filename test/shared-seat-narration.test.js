import {duoRecordings} from '../public/duo-recordings.js';
// The owners' original small-table performances stay intact. Never read the "twelve players"
// line to a crowd of thirty, or talk about someone else's secret card on a shared phone.
import assert from 'node:assert/strict';
import test from 'node:test';
import {DEBATE_TWICE_UP_TO, debatePlan} from '../debate.js';
import {gameGuides, guideForRoom, guideScenes, panelGuide} from '../public/guide-show.js';
import {duoIntros, sharedIntros, spoken} from '../public/duo-intros.js';
import {previewVoice} from '../public/voice-controls.js';
import {playableTake} from '../public/outdated-recordings.js';

test('Symbol Dash is introduced by one presenter from the current script, and no recording of the question race plays', () => {
  assert.deepEqual(duoIntros.quizrace.map(([host]) => host), ['max','max','max']);
  assert.ok(duoRecordings.quizrace?.length, 'original introduction remains archived');
  assert.equal(playableTake('quizrace'), undefined, 'the introduction that names the question race cannot play');
  const preview = previewVoice('quizrace', 'Symbol Dash');
  assert.match(preview, /Welcome to Symbol Dash!.*First across the line wins!/s);
  assert.doesNotMatch(preview, /up to twelve drivers|quiz race|right answer/i);
  assert.ok(duoRecordings['guide-quizrace']?.length, 'original guide remains archived');
  assert.equal(playableTake('guide-quizrace'), undefined, 'outdated Symbol Dash guide cannot play');
});

for (const [mode, limit, changes] of [
  ['bank', 12, [/six crews/i, /each time you decide/i, /opening Joker/]],
  ['relicriot', 12, [/twelve crews/i, /anyone in your crew/i, /first lap/i, /storm/i]],
  ['colourcircuit', 8, [/eight crews/i, /seven cards each/i, /one crewmate plays/i, /do not stack/i]],
  ['slamdeck', 8, [/eight stables/i, /vote privately/i, /captain/i, /matching defence/i, /charge your Signature/i]],
]) {
  test(mode + ': the shared guide opens only above the solo cutoff and is safe to show without audio', () => {
    const solo = guideForRoom({mode, playerCount:limit});
    assert.equal(solo.script, gameGuides[mode]);
    assert.equal(solo.recordingKey, 'guide-' + mode);
    for (const playerCount of [limit + 1, 30]) {
      const group = guideForRoom({mode, playerCount});
      assert.equal(group.illustrated, true);
      assert.notEqual(group.recordingKey, solo.recordingKey);
      assert.equal(playableTake(group.recordingKey), undefined);
      assert.deepEqual(group.script.slice(0, sharedIntros[mode].length), sharedIntros[mode]);
      const script = group.script.map(([, line, scene]) => {
        assert.ok(guideScenes.includes(scene), scene);
        assert.ok(spoken(line).length <= 140, line);
        return spoken(line);
      }).join(' ');
      for (const change of changes) assert.match(script, change);
      if (mode === 'slamdeck') assert.doesNotMatch(script, /bell question|vote on a stat/i);
      assert.doesNotMatch(script, /two to twelve players|nobody else can see it/i);
    }
  });
}

test('the separate UK-panel and room Rare Find scripts keep their original playback keys', () => {
  assert.deepEqual(guideForRoom({mode:'rare', playerCount:30, rareScoring:'panel'}), {script:panelGuide, recordingKey:'guide-panel'});
  assert.deepEqual(guideForRoom({mode:'rare', playerCount:30}), {script:gameGuides.rare, recordingKey:'guide-rare'});
});

test('the TV selects the right source on room entry and cancels shared-seat speech on game change', async t => {
  const audio = [], lines = [];
  globalThis.Audio = class {
    constructor(url) { this.src = url; }
    play() { audio.push(this.src); return Promise.resolve(); }
    pause() {} removeAttribute() {} load() {}
  };
  globalThis.document = {hidden:false, addEventListener() {}, querySelector() { return null; },
    createElement:() => ({dataset:{}, setAttribute() {}, append() {}, remove() {}}), body:{append() {}}};
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = {getVoices:() => [], speak:u => lines.push(u.text), cancel() {}};
  globalThis.window = {speechSynthesis, SpeechSynthesisUtterance, addEventListener() {}};
  const {toggleNarration, narrationPlaying, endOutlivedNarration, stopNarration} = await import('../public/narrator.js');
  t.after(() => {
    stopNarration();
    for (const key of ['Audio','document','window','speechSynthesis','SpeechSynthesisUtterance']) delete globalThis[key];
  });
  toggleNarration('classic', 30);
  toggleNarration('relicriot', 12);
  stopNarration();
  toggleNarration('relicriot', 13);
  assert.deepEqual(audio, ['/audio/duo/classic.mp3', '/audio/duo/relicriot.mp3']);
  assert.match(lines[0], /Twelve crews/);
  stopNarration();
  // Symbol Dash has no recording of its own yet, so the device voice reads the current words.
  lines.length = 0;
  toggleNarration('quizrace', 4);
  assert.deepEqual(audio, ['/audio/duo/classic.mp3', '/audio/duo/relicriot.mp3']);
  assert.match(lines[0], /Symbol Dash/);
  stopNarration();
  toggleNarration('relicriot', 13);
  assert.equal(narrationPlaying(), 'relicriot');
  assert.ok(endOutlivedNarration({intro:{mode:'relicriot'}, next:{phase:'lobby', mode:'bank'}}));
  assert.equal(narrationPlaying(), undefined);
});

test('Floor Time switches to a single scoring turn above the connected-speaker limit', () => {
  for (const connected of [DEBATE_TWICE_UP_TO, DEBATE_TWICE_UP_TO + 1, 30]) {
    const guide = guideForRoom({mode:'debate', playerCount:30, connected});
    const text = guide.script.map(([,line]) => line).join(' ');
    if (debatePlan(connected).order.length === connected) {
      assert.match(text, /everyone speaks twice/i);
      assert.equal(guide.recordingKey, 'guide-debate');
      assert.ok(duoRecordings[guide.recordingKey]?.length, 'original small-table guide remains archived');
      assert.equal(playableTake(guide.recordingKey), undefined, 'generic guide is withheld until its crowd rule is updated');
    } else {
      assert.match(text, /one scoring turn.*guest/i);
      assert.doesNotMatch(text, /everyone speaks twice/i);
      assert.equal(guide.illustrated, true);
      assert.equal(playableTake(guide.recordingKey), undefined);
    }
  }
});

test('the record of which guides match their game stays right (no guide plays since 23 December 2026)', async () => {
  const {hasNarratedGuide} = await import('../public/film-list.js');
  assert.equal(hasNarratedGuide('bank', false, 12), true);
  assert.equal(hasNarratedGuide('bank', false, 13), false);
  assert.equal(hasNarratedGuide('debate', false, 30, 12), false);
  assert.equal(hasNarratedGuide('quizrace', false, 30), false);
  assert.equal(hasNarratedGuide('debate', false, 30, 13), false);
  assert.equal(hasNarratedGuide('strike'), false);
});

test('the saved Classic wrestling guide does not teach the new Move Match rules', () => {
  const guide = guideForRoom({mode:'slamdeck', playerCount:12, slamFormat:'classic'});
  assert.equal(guide.recordingKey,'guide-slamdeck-classic');
  assert.match(guide.script.map(([, line]) => line).join(' '),/bell question/);
});
