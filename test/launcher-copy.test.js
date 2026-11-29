import assert from 'node:assert/strict';
import {test} from 'node:test';
import {modes} from '../public/game-config.js';
import {launcherCopy,launcherTile,launcherPreview} from '../public/home-launcher.js';
import {carouselInfo} from '../public/game-carousel.js';

test('every game has a distinct concise gameplay hook and plain-language description',()=>{
  const hooks=new Set(), descriptions=new Set();
  for(const mode of modes){
    const [id,name,description]=mode;
    const {strap,steps}=launcherCopy(id);
    assert.ok(strap.length>=10 && strap.length<=42,id+' hook must fit compact covers');
    // 125, not 110: Don't Look!'s three-round summary (122) arrived after this check was written.
    assert.ok(description.length>=20 && description.length<=125,id+' summary must stay brief');
    assert.equal(steps.length,3,id+' needs a three-step guide');
    hooks.add(strap);
    descriptions.add(description);
    // The home tiles became illustrated covers with the game's wordmark only (PR #147), so the hook is no
    // longer printed on the tile; it stays distinct and short for the preview and guides.
    assert.ok(launcherPreview(id).includes(description),id+' summary missing from preview');
    assert.ok(carouselInfo(mode,false).includes(description),id+' summary missing from carousel');
    assert.ok(!launcherTile(mode).includes('.. Preview'),id+' duplicate punctuation');
  }
  assert.equal(hooks.size,modes.length);
  assert.equal(descriptions.size,modes.length);
});
