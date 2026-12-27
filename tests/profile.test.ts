import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfileFields, parseProfile, profileDescription, publicProfile} from '../lib/profile-core';

function form(overrides: Record<string, string> = {}) {
  const fields = defaultProfileFields();
  const data = new FormData();
  for (const [key,value] of Object.entries(fields)) data.set(key, Array.isArray(value) ? value.join('\n') : String(value));
  for (const [key,value] of Object.entries(overrides)) data.set(key,value);
  return data;
}
test('profile edits update age and public identity without changing the owner account', () => {
  const fields = parseProfile(form({age:'16',name:'Islam Test Bouya',country:'Morocco',instagramUsername:'@new.handle'}));
  assert.equal(fields.age,16);
  const value = publicProfile(fields,'/api/profile/image/example');
  assert.equal(value.name,'Islam Test Bouya');
  assert.equal(value.instagram,'https://www.instagram.com/new.handle/');
  assert.equal(value.instagramUsername,'@new.handle');
  assert.match(profileDescription(value),/^16-year-old student in Morocco/);
  assert.equal(value.site,'https://bouya.xyz');
  assert.equal('revision' in value,false);
  assert.equal('pathname' in value,false);
});
test('profile input rejects invalid ages, injected links, malformed accounts, and excessive labels', () => {
  for (const age of ['0','-1','1.5','121','NaN','']) assert.throws(()=>parseProfile(form({age})));
  for (const spotify of ['javascript:alert(1)','https://example.com/user/person','https://open.spotify.com/playlist/test','https://user:secret@open.spotify.com/user/me']) assert.throws(()=>parseProfile(form({spotify})));
  assert.throws(()=>parseProfile(form({githubUsername:'https://github.com/user'})));
  assert.throws(()=>parseProfile(form({instagramUsername:'https://instagram.com/user'})));
  assert.throws(()=>parseProfile(form({name:'one\ntwo'})));
  assert.throws(()=>parseProfile(form({interests:Array.from({length:13},(_,i)=>`Interest ${i}`).join(',')})));
});
test('optional profile fields can be removed, and text stays plain text', () => {
  const fields=parseProfile(form({school:'',instagramUsername:'',discord:'',spotify:'',bio:'<script>plain text</script>',interests:'Coding, Coding, Skating'}));
  assert.deepEqual(fields.interests,['Coding','Skating']);
  assert.equal(fields.bio,'<script>plain text</script>');
  const value=publicProfile(fields);
  assert.equal(value.instagram,'');
  assert.equal(value.spotifyUserId,'');
});
