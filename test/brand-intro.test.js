import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldShowBrandIntro} from '../public/brand-intro.js';

test('the publisher intro runs once on a fresh home visit and can be deliberately replayed', () => {
  assert.equal(shouldShowBrandIntro(),true);
  assert.equal(shouldShowBrandIntro({seen:true}),false);
  assert.equal(shouldShowBrandIntro({seen:true,search:'?intro=1'}),true);
  assert.equal(shouldShowBrandIntro({search:'?tv'}),true);
});

test('joining, returning to a room and device setup always bypass the publisher intro', () => {
  for (const options of [
    {search:'?join=123456'}, {search:'?room=123456'}, {search:'?device'},
    {hasSession:true}, {screenCheck:true}, {hasSession:true,search:'?intro=1'},
    {search:'?join=123456&intro=1'},
  ]) assert.equal(shouldShowBrandIntro(options),false,JSON.stringify(options));
});
