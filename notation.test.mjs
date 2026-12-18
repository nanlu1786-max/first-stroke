import test from 'node:test';
import assert from 'node:assert/strict';
import './engine.js';
import './deck.js';
import './notation.js';
const {normalize,run}=Notation;
const sample={model:'first-complete-v1',domains:{focus:['timeline','library']},bindings:[
  {keys:'Shift+Ctrl+G',command:'group',when:{focus:'timeline'}}],
  request:{command:'grid',when:{focus:'timeline'},candidates:['Ctrl+Shift+G','Ctrl+G G']}};
test('adapter preserves the original Cue Room experiment',()=>{
  assert.deepEqual(run(Deck).result,Stroke.audit(Deck));
});
test('source spelling cannot hide an overlap when this profile is selected',()=>{
  const copy=structuredClone(sample);
  assert.equal(Stroke.audit(sample).recommended,'Ctrl+Shift+G');
  const a=run(sample);
  assert.equal(a.result.recommended,'Ctrl+G G');
  assert.equal(a.result.results[0].witness.row.after,'ambiguous');
  assert.deepEqual(copy,sample);
  copy.bindings[0].when.focus='library';
  assert.equal(run(copy).result.recommended,'Ctrl+Shift+G');
});
test('all 64 nonempty ordered subsets of four modifiers represent 16 distinct sets',()=>{
  const mods=['Ctrl','Alt','Shift','Meta'];
  const all=[];
  function walk(xs,rest){
    all.push(xs);
    for(const m of rest) walk([...xs,m],rest.filter(v=>v!==m));
  }
  walk([],mods);
  assert.equal(all.length,65); // 64 nonempty, plus the bare key
  const keys=all.map(xs=>normalize([...xs,'g'].join('+')));
  assert.equal(new Set(keys).size,16);
  for (const [i,l] of all.entries()) for (const [j,r] of all.entries())
    assert.equal(keys[i]===keys[j],l.length===r.length && l.every(m=>r.includes(m)));
});
test('slash, multi-step input, whitespace and preference order',()=>{
  assert.equal(normalize(' control+/    Ctrl+m '),'Ctrl+Slash Ctrl+M');
  const c=structuredClone(sample);
  c.request.candidates=['Ctrl+/','Ctrl+Slash','G'];
  c.bindings[0].keys='Control+Slash T';
  const r=run(c);
  assert.equal(r.result.recommended,'G');
  assert.equal(r.result.results[0].witness.row.step,1);
  assert.equal(r.result.results.length,2);
  assert.equal(r.supplied.length,3);
});
test('reject unsupported notation or a newly exposed conflict in the old map',()=>{
  for(const bad of ['Ctrl+ctrl+F','Option+g','Alt++k','Cmd+q','Ctrl+','F13','Ctrl+Shift','']) assert.throws(()=>normalize(bad));
  const c=structuredClone(sample);
  c.bindings.push({keys:'Control+Shift+G',command:'other',when:{}});
  assert.throws(()=>run(c),/Fix the existing keymap/);
});
test('raw bounds apply before folding aliases and Unicode lookalikes are not keys',()=>{
  for(const k of ['K','Ｃtrl+G','A B C D E F G','A'.repeat(161)]) assert.throws(()=>normalize(k));
  assert.equal(normalize('meta+SHIFT+Control+Alt+f12'), 'Ctrl+Alt+Shift+Meta+F12');
  const c=structuredClone(sample);
  c.request.candidates=Array(65).fill('control+g');
  assert.throws(()=>run(c),/64 candidates/);
});
