import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicEmail, publicInfo} from '../public-info.js';

test('public operator info exposes only validated public contact settings and runtime retention', () => {
  const info = publicInfo({env:{SUPPORT_EMAIL:' help+games@example.org ',PUBLIC_OPERATOR_NAME:'Example Games',ROOM_SEAL_KEY:'must-not-appear',OTHER_SECRET:'also-private'},roomIdleMinutes:120,recoveryEnabled:true});
  assert.deepEqual(info,{supportEmail:'help+games@example.org',privacyContactEmail:'help+games@example.org',operatorName:'Example Games',roomIdleMinutes:120,recoveryEnabled:true});
  assert.equal(JSON.stringify(info).includes('must-not-appear'),false);
});

test('missing or unsafe contact configuration never becomes a fake or injected contact link', () => {
  for(const value of [undefined,'','mailto:help@example.org','help@example.org?subject=anything','help@example.org\nBcc:other@example.org','a..b@example.org','help@-example.org','help@example..org','help@localhost']) assert.equal(publicEmail(value),null,String(value));
  assert.deepEqual(publicInfo({env:{PUBLIC_OPERATOR_NAME:'<script>bad</script>'},roomIdleMinutes:Infinity}),{supportEmail:null,privacyContactEmail:null,operatorName:null,roomIdleMinutes:null,recoveryEnabled:false});
});

test('a separate configured privacy address takes precedence without disclosing unrelated settings', () => {
  const info=publicInfo({env:{SUPPORT_EMAIL:'support@example.org',PRIVACY_CONTACT_EMAIL:'privacy@example.org'},roomIdleMinutes:240});
  assert.equal(info.privacyContactEmail,'privacy@example.org');
  assert.equal(info.recoveryEnabled,false);
});
