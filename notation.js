// Optional notation adapter. Keep the published dispatch semantics intact.
(() => {
  const order=['Ctrl','Alt','Shift','Meta'];
  const mods=new Map([['control','Ctrl'],['ctrl','Ctrl'],['alt','Alt'],['shift','Shift'],['meta','Meta']]);
  const primary=new Map([['/','Slash'],['slash','Slash'],['space','Space'],['enter','Enter'],['tab','Tab'],['escape','Escape']]);
  function normalize(input) {
    if(typeof input!=='string'||!input.trim()||input.length>160) throw Error('Use 1–6 valid strokes per shortcut, up to 160 characters.');
    const steps=input.trim().split(/\s+/);
    if(steps.length>6) throw Error('Use 1–6 valid strokes per shortcut, up to 160 characters.');
    return steps.map(part=>{
      if(!/^[A-Za-z0-9+/]+$/.test(part)) throw Error('Unsupported key notation in '+part);
      const fields=part.toLowerCase().split('+');
      const raw=fields.pop();
      const key=primary.get(raw)??(/^(?:[a-z0-9]|f(?:[1-9]|1[0-2]))$/.test(raw)?raw.toUpperCase():null);
      if (!key) throw Error('Unsupported main key or combination in '+part);
      const seen=new Set();
      for (const name of fields) {
        const mod=mods.get(name);
        if(!mod||seen.has(mod)) throw Error('Unknown or repeated modifier in '+part);
        seen.add(mod);
      }
      return [...order.filter(x=>seen.has(x)),key].join('+');
    }).join(' ');
  }
  function run(input) {
    const data=structuredClone(input);
    if(!Array.isArray(data?.bindings)||!Array.isArray(data?.request?.candidates)) throw Error('Provide bindings and request.candidates arrays.');
    if(data.bindings.length>256||data.request.candidates.length>64) throw Error('Use at most 256 bindings and 64 candidates.');
    for(const b of data.bindings) {
      if(!b||typeof b!=='object') throw Error('Expected a binding with keys, command and when.');
      b.keys=normalize(b.keys);
    }
    const supplied=data.request.candidates.map(raw=>({raw,keys:normalize(raw)}));
    data.request.candidates=[...new Set(supplied.map(x=>x.keys))];
    let result;
    try { result=Stroke.audit(data); }
    catch(e) {
      if(e.message.startsWith('baseline')) throw Error('Fix the existing keymap first. '+e.message);
      throw e;
    }
    return {result,supplied,deck:data};
  }
  globalThis.Notation=Object.freeze({normalize,run});
})();
