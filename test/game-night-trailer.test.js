import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {siteGuideView} from '../public/site-guide.js';
import {modes} from '../public/game-config.js';
import {shots, fps, length} from '../scripts/game-night-trailer/footage.mjs';

const media = ext => readFileSync(new URL('../public/videos/game-night-trailer.'+ext,import.meta.url));

test('How to play is written steps for the site and for a game: no trailer and no video', () => {
  const guide = siteGuideView(), game = siteGuideView({title:'Classic Quiz',steps:['Choose an answer.']});
  for (const html of [guide, game]) {
    assert.doesNotMatch(html,/trailer|<video|<track|\/videos\/|subtitles|watch (the )?(guide|film|video)/i);
    assert.match(html,/<ol class="site-guide-steps">/);
    assert.match(html,/<button type="button" class="button primary" data-action="close" autofocus>Got it<\/button>/,'a remote lands on the way out');
  }
  assert.match(guide,/six-digit room code/);
  assert.match(game,/How to play Classic Quiz/);
  assert.match(game,/<li>Choose an answer\.<\/li>/);
  assert.doesNotMatch(game,/six-digit room code|<footer>/);
});

test('the trailer is a streamable MP4 with a complete poster and a continuous montage', () => {
  const video=media('mp4');
  assert.equal(video.toString('ascii',4,8),'ftyp');
  assert.ok(video.indexOf('moov')>0 && video.indexOf('moov')<video.indexOf('mdat'));
  assert.ok(video.includes('avc1') && video.includes('mp4a'));
  const header=video.indexOf('mvhd')+4;
  assert.equal(video[header],0);
  assert.ok(Math.abs(video.readUInt32BE(header+16)/video.readUInt32BE(header+12)-length/fps)<.05);
  const jpg=media('jpg');
  assert.equal(jpg.readUInt16BE(),0xffd8);
  assert.equal(jpg.readUInt16BE(jpg.length-2),0xffd9);
  let cursor=270;
  for(const [first,end] of shots){
    assert.equal(first,cursor);
    assert.ok(end>first);
    cursor=end;
  }
  assert.equal(cursor,686);
  // The poster and the closing wall advertise the shelf, including standalone Marble Race.
  assert.equal(modes.length+1,35,'Update the trailer count when changing the catalogue');
});

test('English cues are ordered, end within the movie and include all three voices',()=>{
  const [header,...cues]=media('vtt').toString().trim().split(/\r?\n\r?\n/);
  assert.equal(header,'WEBVTT');
  const seconds=s=>s.split(':').reduce((n,p)=>n*60+Number(p),0);
  let cursor=0;
  for (const cue of cues){
    const [range,...text]=cue.split(/\r?\n/);
    const [start,end]=range.split(' --> ').map(seconds);
    assert.ok(start>=cursor && start<end && end<=length/fps,range);
    assert.ok(text.join('').trim());
    cursor=end;
  }
  for (const host of ['Max','Poppy','Vince']) assert.ok(cues.some(cue=>cue.includes(host+':')));
});
