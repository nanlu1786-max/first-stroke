import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn, spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync, rmSync, realpathSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import './engine.js';
import {names, queries, assemble, readCard, renderDeck} from './cards.mjs';
import {checkBinding} from './evidence.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(realpathSync(tmpdir()),'first-stroke-'));
const env = { HOME:work, USERPROFILE:work, GROK_HOME:work, TEMP:work, TMP:work,
  ...(process.env.SystemRoot ? {SystemRoot:process.env.SystemRoot} : {}) };
const tool = (name,bin) => join(root,'node_modules','@knolo',name,'bin',bin+'.mjs');
const box = tool('box','knolo-box'), cli = tool('cli','knolo'), mcp = tool('mcp','knolo-mcp');
const read = file => JSON.parse(readFileSync(file,'utf8'));
const write = (file,obj) => writeFileSync(file,JSON.stringify(obj,null,2)+'\n');
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
function run(script, args, negative=false) {
  const p=spawnSync(process.execPath,[script,...args],{cwd:work,env,windowsHide:true,encoding:'utf8',timeout:15000});
  if (p.error) throw p.error;
  if (negative) {
    assert.ok(p.status>0 && /hash|digest|mismatch|pin|sha256|invalid/i.test(p.stderr+p.stdout),'wrong image must fail verification');
    return;
  }
  assert.equal(p.status,0,p.stderr+p.stdout);
  return p.stdout.trim();
}
async function probe(config) {
  const child=spawn(process.execPath,[mcp,'--config',config],{cwd:work,env,windowsHide:true,stdio:['pipe','pipe','inherit']});
  const ended=once(child,'close');
  const timer=setTimeout(()=>child.kill(),15000);
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  let id=0;
  const send = data=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n');
  async function request(method,params){
    send({id:++id,method,params});
    for (;;) {
      const line=await lines.next();
      assert(!line.done,'MCP ended before reply');
      const r=JSON.parse(line.value);
      if (r.id!==id) continue;
      assert(!r.error && !r.result.isError,JSON.stringify(r.error||r.result.content));
      return r.result;
    }
  }
  try {
    await request('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'first-stroke',version:'1.0.0'}});
    send({method:'notifications/initialized'});
    const ids=[], texts={};
    const alternative = {model:'partial match waits', states:'independent flags', keys:'marker enables', request:'preference order'};
    async function search(query) {
      const out=await request('tools/call',{name:'knolo_search',arguments:{query,imageIds:['files'],limit:2}});
      return (out.structuredContent??JSON.parse(out.content[0].text)).hits;
    }
    for(const name of names){
      const hits=await search(queries[name]);
      assert.equal(hits.length,1);
      const [hit]=hits;
      const alt=await search(alternative[name]);
      assert.deepEqual(alt.map(h=>h.objectId),[hit.objectId],'alternate search for '+name);
      const head='source: files/'+name+'.md\n';
      assert(hit.excerpt.startsWith(head),'unexpected source '+name);
      texts[name]=hit.excerpt.slice(head.length).replace(/^locator: lines 1-\d+\n\n/, '').trim();
      assert.equal(texts[name],readCard(name).trim(),'partial or stale source: '+name);
      assert.match(hit.receiptId,/^qr_[a-f0-9]{24}$/);
      ids.push([name,hit.receiptId,hit.objectId]);
    }
    assert.equal((await search('timeline')).length,2,'generic query should not identify a unique rule');
    console.log('Alternate searches agree on all four objects. Broad search is ambiguous.');
    return {ids, texts};
  } finally {
    child.stdin.end();
    await ended;
    clearTimeout(timer);
  }
}

async function replay() {
  const output=join(work,'out'), pack=join(output,'files.v5');
  const config=join(work,'box.json'), mount=join(output,'knolo-mcp.json');
  if (process.argv.slice(2).some(arg=>arg!=='--record')) throw Error('Use node replay.mjs [--record]');
  const scopes={};
  for (const k of ['files','memory','transcripts','skills']) {
    const dir=join(work,k);
    mkdirSync(dir);
    scopes[k]={roots:[dir]};
  }
  for (const name of names) {
    const card=name+'.md';
    const data=readFileSync(join(root,'cards',card),'utf8').replace(/\r\n/g,'\n');
    writeFileSync(join(work,'files',card),data);
  }
  write(config,{output,grokHome:work,agents:['box'],scopes});
  run(box,['build','--config',config]);
  const mounts=read(mount).mounts;
  assert.deepEqual(mounts.map(m=>m.id),['files']);
  const {sha256,stateRoot}=mounts[0];
  assert.equal(sha256,hash(pack));
  const pin={sha256,stateRoot};
  console.log(pin);
  const proof=join(root,'proof'), save=process.argv.includes('--record');
  if(save) assert(!existsSync(proof),'refusing to overwrite existing proof');
  else {
    const old=read(join(proof,'pin.json'));
    const copy=join(proof,'files.v5');
    assert.equal(hash(copy),old.sha256);
    for (const name of names){
      const receipt=join(proof,name+'.json');
      for (const op of ['verify','cite']) {
        const result=run(cli,['receipt',op,receipt,'--pack',copy]);
        assert.equal(result,readFileSync(join(proof,name+'.'+op+'.txt'),'utf8').trim());
      }
    }
    assert.deepEqual(old,pin,'rebuilt image pin drift');
    console.log('All four saved receipts and their citations replayed');
  }
  const {ids,texts}=await probe(mount);
  const result=Stroke.audit(assemble(texts));
  const seen=new Set();
  assert.equal(renderDeck(assemble(texts)),readFileSync(join(root,'deck.js'),'utf8').replace(/\r\n/g,'\n'),'viewer input drift');
  assert.deepEqual(result.results.map(r=>r.failed),[3,2,2,0]);
  assert.equal(result.recommended,'G G');
  console.log('Decision from MCP excerpts: '+result.recommended+' over '+result.count+' contexts.');

  const broken=join(work,'broken.v5'), bytes=readFileSync(pack);
  bytes[bytes.length-1]^=1;
  writeFileSync(broken,bytes);
  const files=[pack];
  for (const [name,id,objectId] of ids) {
    const bundle=join(work,name+'.json');
    run(cli,['receipt','export',id,'--config',mount,'--out',bundle]);
    const fresh=read(bundle).receipt;
    checkBinding(name,read(bundle),objectId,pin);
    assert(!seen.has(objectId),'one object cannot cover two card roles');
    seen.add(objectId);
    if(!save) {
      const savedBundle=read(join(proof,name+'.json'));
      checkBinding(name,savedBundle,objectId,pin);
      const saved=savedBundle.receipt;
      assert.deepEqual(fresh.returned,saved.returned);
      assert.equal(fresh.query,saved.query);
      assert.equal(fresh.queryResult.resultRoot,saved.queryResult.resultRoot);
    }
    files.push(bundle);
    for (const op of ['verify','cite']) {
      const result=run(cli,['receipt',op,bundle,'--pack',pack]);
      if (op==='verify') assert.equal(JSON.parse(result).ok,true);
      else assert.equal(JSON.parse(result).pack.stateRoot,stateRoot);
      const log=join(work,name+'.'+op+'.txt');
      writeFileSync(log,result+'\n');
      files.push(log);
    }
    run(cli,['receipt','verify',bundle,'--pack',broken],true);
    console.log(name+': query, export, verify and cite OK. Altered image rejected.');
  }
  if (save) {
    for(const f of files) {
      const s=readFileSync(f).toString('utf8');
      assert(!/(\b[A-Z]:[\\/]|\/(?:Users|home|tmp)\/|first-stroke-|[\w.-]+@[\w.-]+\.[a-z]+)/i.test(s),'nonportable evidence: '+f);
    }
    mkdirSync(proof);
    write(join(proof,'pin.json'),pin);
    for(const f of files) copyFileSync(f,join(proof,basename(f)));
  }
}
try { await replay(); } finally {
  if(dirname(work)===realpathSync(tmpdir()) && /^first-stroke-[a-z0-9]{6}$/i.test(basename(work))) rmSync(work,{recursive:true,force:true});
}
