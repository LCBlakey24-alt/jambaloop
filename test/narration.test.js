import assert from 'node:assert/strict';
import test from 'node:test';
import { modes } from '../public/game-config.js';
import { narration, narratorAsset, recordedIntros } from '../public/narration-scripts.js';
import { duoIntros, spoken, hosts } from '../public/duo-scripts.js';
import { playableTake as duoRecording } from '../public/outdated-recordings.js';
import { existsSync } from 'node:fs';
import { launcherPreview } from '../public/home-launcher.js';
import { previewVoice } from '../public/voice-controls.js';

// The voices are off (voices.js, 23 December 2026), so these check the recordings' own record and the Listen panel that
// comes back with them. test/voices-off.test.js checks that nothing is offered or played meanwhile.

test('every game mode offers an original spoken introduction, and its Listen panel tells the truth about it', () => {
  const ids = modes.map(([id]) => id);
  assert.ok(ids.length >= 13,'Every launched Jambaloop mode must have an intro');
  assert.deepEqual(Object.keys(narration).sort(), [...ids].sort());
  for(const [id, name] of modes) {
    assert.ok(narration[id].length > 80 && narration[id].length < 400, 'Intro length invalid for ' + id);
    const html=previewVoice(id,name);
    assert.match(html,new RegExp('data-action="narrator-toggle" data-mode="'+id+'"'));
    assert.match(html,/data-narrator-label>Listen to intro</);
    assert.match(html,/Read spoken introduction/);
    // The transcript always matches what is spoken: the two-host exchange once recorded.
    if (duoRecording(id)) for (const [, text] of duoIntros[id]) assert.ok(html.includes(spoken(text)),name+' transcript line missing');
    else assert.ok(html.includes(narration[id]),name+' transcript missing');
    assert.match(launcherPreview(id),new RegExp('data-action="party" data-mode="'+id+'"'),'Hosting a party on this game must remain one tap away');
  }
});

test('only committed recordings would be advertised as recorded and credited', () => {
  assert.deepEqual([...recordedIntros].sort(), ['classic'], 'the race introduction names the withdrawn question race');
  for (const [id, name] of modes) {
    const html=previewVoice(id,name);
    assert.equal(narratorAsset(id), recordedIntros.has(id) ? '/audio/narrator/'+id+'.mp3' : null);
    if (duoRecording(id)) {
      assert.ok(existsSync(new URL('../public/audio/duo/'+id+'.mp3', import.meta.url)));
      const credited = html.match(/data-narrator-status role="status">([^<]+)/)?.[1] ?? '';
      for (const [speaker] of duoIntros[id]) assert.ok(credited.includes(hosts[speaker].name), 'Missing preview credit for ' + speaker + ' in ' + id);
      assert.match(html,/Voice generated with ElevenLabs/);
    } else if (recordedIntros.has(id)) {
      assert.match(html,/Voice generated with ElevenLabs/);
      assert.match(html,/Recorded announcer/);
    } else {
      assert.doesNotMatch(html,/Voice generated with ElevenLabs/);
      assert.match(html,/Device read-aloud/);
    }
  }
});
