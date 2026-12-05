import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldShowBrandIntro, showBrandIntro} from '../public/brand-intro.js';

test('the Jambaloop opening runs once on a fresh home visit and can be deliberately replayed', () => {
  assert.equal(shouldShowBrandIntro(),true);
  assert.equal(shouldShowBrandIntro({seen:true}),false);
  assert.equal(shouldShowBrandIntro({seen:true,search:'?intro=1'}),true);
  assert.equal(shouldShowBrandIntro({search:'?tv'}),true);
});

test('joining, returning to a room and device setup always bypass the Jambaloop opening', () => {
  for (const options of [
    {search:'?join=123456'}, {search:'?room=123456'}, {search:'?device'},
    {hasSession:true}, {screenCheck:true}, {hasSession:true,search:'?intro=1'},
    {search:'?join=123456&intro=1'}, {search:'?guide=welcome&intro=1'},
  ]) assert.equal(shouldShowBrandIntro(options),false,JSON.stringify(options));
});


test('a WebView without a functioning modal goes straight to the site', () => {
  for (const showModal of [undefined, () => { throw new Error('Dialog unavailable'); }]) {
    let attached = false;
    let seen = false;
    const panel = {
      showModal, setAttribute() {}, addEventListener() {},
      querySelector() { return {addEventListener() {}}; },
      remove() { attached = false; },
    };
    const win = {
      location:{search:''},
      sessionStorage:{getItem() { return null; }, setItem() { seen = true; }},
      document:{
        querySelector() { return null; }, createElement() { return panel; },
        body:{append() { attached = true; }},
      },
    };
    assert.equal(showBrandIntro({win}), undefined);
    assert.equal(attached, false, 'no orphaned overlay');
    assert.equal(seen, false, 'an unsuccessful attempt does not consume the opening');
  }
});
