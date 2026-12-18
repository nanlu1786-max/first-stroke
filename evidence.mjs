import assert from 'node:assert/strict';
import {queries} from './cards.mjs';

// The CLI checks the bundle. This separately binds it to the intended live search.
export function checkBinding(role, bundle, expectedObjectId, pin) {
  const {receipt:r,pack} = bundle;
  assert.equal(pack.byteSha256,pin.sha256);
  assert.equal(pack.stateRoot,pin.stateRoot);
  assert.equal(r.imageId,'files');
  assert.equal(r.query,queries[role],'wrong card query');
  assert.equal(r.hitCount,1);
  assert.equal(r.returned.length,1);
  assert.equal(r.returned[0].objectId,expectedObjectId,'wrong object');
  assert.equal(r.returned[0].start,0);
}
