import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import './engine.js';
import './deck.js';
import {fromFiles, names, assemble, readCard} from './cards.mjs';
import {checkBinding} from './evidence.mjs';

const read = name => JSON.parse(readFileSync(new URL('./proof/'+name+'.json',import.meta.url),'utf8'));
const {audit} = Stroke;
const cue = fromFiles();
const proposals = audit(cue);
const trial = (i, test) => proposals.results[i].contexts.find(c => test(c.state));
const inTimeline = s => s.focus === 'timeline' && s.marker && s.selection;

test('offline viewer and source cards describe the same problem', () => {
  assert.deepEqual(Deck,cue);
  assert.equal(proposals.count,12);
  assert.deepEqual(proposals.results.map(r=>[r.keys,r.total,r.failed]),
    [['G',4,3],['Shift+G',4,2],['G M',4,2],['G G',4,0]]);
  assert.equal(proposals.recommended,'G G');
  assert.equal(proposals.results[3].witness,null);
});
test('a new shorter binding fires before both old jumps', () => {
  const old = trial(0,inTimeline).rows.filter(row=>!row.ok);
  assert.deepEqual(old.map(r=>[r.keys,r.before,r.after,r.step]),[
    ['G M','go-marker','toggle-grid',1], ['G S','go-selection','toggle-grid',1]
  ]);
  assert.equal(trial(0,s=>s.focus==='timeline' && !s.marker && !s.selection).ok,true);
});
test('extra strokes after an existing command cannot rescue a new binding', () => {
  const c=structuredClone(cue);
  c.request.candidates=['Space G','G M G'];
  const report=audit(c);
  assert.equal(report.recommended,null);
  assert.deepEqual(report.results.map(r=>r.failed),[4,2]);
  assert.equal(report.results[0].witness.row.after,'play-pause');
});
test('equal strings only conflict where both shortcuts are active', () => {
  assert.equal(trial(2,inTimeline).rows.find(r=>r.keys==='G M').after,'ambiguous');
  assert.equal(trial(1,inTimeline).rows.find(r=>r.keys==='Shift+G').step,1);
  for (const proposal of proposals.results) {
    for (const ctx of proposal.contexts.filter(c=>!c.target)) {
      assert(ctx.ok);
      assert(ctx.rows.every(r=>r.before===r.after));
      if(ctx.state.focus==='library') assert.equal(ctx.rows[0].after,'library-start');
      else assert.equal(ctx.rows.length,0);
    }
  }
});
test('preference order breaks ties, old binding order does not', () => {
  const c=structuredClone(cue);
  c.bindings.reverse();
  assert.deepEqual(audit(c).results.map(r=>r.failed),[3,2,2,0]);
  c.request.candidates=['G','G T','G G'];
  assert.equal(audit(c).recommended,'G T');
});
test('unsupported semantics, stale conditions, dirty maps and oversized input stop the check', () => {
  for (const change of [
    c=>c.model='timeout', c=>c.request.when.foucs='library', c=>c.request.when.focus='mixer',
    c=>c.request.candidates=['G  G'], c=>c.request.candidates=['G','G'],
    c=>c.bindings.push({...c.bindings[0]}),
    c=>c.bindings.push({keys:'G',command:'old',when:{focus:'timeline'}}),
    c=>c.bindings.push({keys:'Space M',command:'play-pause',when:{focus:'timeline'}}),
    c=>c.request.command='play-pause', c=>c.request.priority=1,
    c=>c.domains.focus=Array(40).fill('a'), c=>c.domains.selection=[false,0],
  ]) {
    const c=structuredClone(cue);
    change(c);
    assert.throws(()=>audit(c));
  }
});
test('independent prefix criterion vs execution on 1,764 guarded pairs', () => {
  // A valid baseline is an antichain in each state. One added sequence must be
  // incomparable with every coactive old sequence. This oracle uses no trie.
  const words=['A','B'];
  for (let n=2;n<=3;n++) for (const w of words.filter(s=>s.length===n-1)) words.push(w+'A',w+'B');
  const keys=w=>[...w].join(' ');
  const guards=[{}, {on:true}, {on:false}];
  let cases=0;
  for(const w of words) for(const left of guards) for(const right of guards) {
    const model={model:cue.model,domains:{on:[true,false]},
      bindings:[{keys:keys(w),command:'a',when:left}],
      request:{command:'b',when:right,candidates:words.map(keys)}};
    const rows=audit(model).results;
    for(const [i,v] of words.entries()) {
      const overlap=[true,false].filter(b=>(left.on??b)===b && (right.on??b)===b).length;
      const failures=(w.startsWith(v)||v.startsWith(w)) ? overlap : 0;
      assert.equal(rows[i].failed, failures);
      assert.equal(rows[i].safe, failures===0);
      cases++;
    }
  }
  assert.equal(cases,1764);
});
test('missing, crossed and partial sources do not silently become a decision', () => {
  const cards=Object.fromEntries(names.map(n=>[n,readCard(n)]));
  assert.throws(()=>assemble({...cards,keys:cards.model}));
  assert.throws(()=>assemble({...cards,request:cards.request.split('DATA ')[0]}));
  delete cards.keys;
  assert.throws(()=>assemble(cards));
});
test('a valid receipt for another role or object cannot stand in for the requested one', () => {
  const pin=read('pin');
  for (const role of names) {
    const bundle=read(role);
    const id=bundle.receipt.returned[0].objectId;
    checkBinding(role,bundle,id,pin);
    for (const wrong of names.filter(n=>n!==role)) {
      assert.throws(()=>checkBinding(role,read(wrong),id,pin), /wrong card query/);
      assert.throws(()=>checkBinding(role,bundle,read(wrong).receipt.returned[0].objectId,pin),/wrong object/);
    }
  }
});
test('CLI distinguishes a valid solution, no solution and malformed input', () => {
  const cli=fileURLToPath(new URL('./audit.mjs',import.meta.url));
  const at=name=>fileURLToPath(new URL(name,import.meta.url));
  for(const [args,code] of [[[],0],[[at('./examples/blocked.json')],1],[[at('./package.json')],2]]) {
    const p=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',windowsHide:true,timeout:5000});
    assert.equal(p.status,code,p.stderr);
    if(code<2) assert.equal(JSON.parse(p.stdout).recommended,code ? null : 'G G');
  }
});
