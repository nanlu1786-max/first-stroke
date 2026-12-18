// Shared by the offline viewer, the Node CLI and the live MCP replay.
(() => {
  'use strict';
  function need(ok, message) { if (!ok) throw new Error(message); }
  function record(obj) {
    need(obj && typeof obj === 'object' && !Array.isArray(obj), 'expected a record');
    return Object.keys(obj);
  }
  function shape(obj, fields) {
    need(record(obj).sort().join(' ') === fields && fields.split(' ').every(k => Object.hasOwn(obj, k)), 'expected ' + fields);
  }
  function list(xs, max) {
    need(Array.isArray(xs) && xs.length > 0 && xs.length <= max &&
      new Set(xs).size === xs.length && !xs.includes(undefined), 'expected a bounded list of distinct values');
    return xs;
  }
  function checkKeys(keys) {
    need(typeof keys === 'string' && keys.length <= 160 && keys.split(' ').length <= 6 &&
      keys.split(' ').every(k => /^[A-Za-z0-9][A-Za-z0-9+_-]{0,23}$/.test(k)), 'invalid stroke sequence');
  }
  function expand(deck) {
    shape(deck, 'bindings domains model request');
    need(deck.model === 'first-complete-v1', 'unsupported dispatch model');
    const {domains, bindings, request} = deck;
    const names = record(domains);
    need(names.length > 0 && names.length <= 12, 'invalid domain count');
    let states = [{}];
    for (const name of names) {
      need(/^[a-z][a-zA-Z0-9_]{0,30}$/.test(name), 'invalid dimension');
      const values = list(domains[name], 32);
      need(states.length * values.length <= 4096, 'too many states');
      need(values.every(v => typeof v === 'boolean' || (typeof v === 'string' && v.length > 0)), 'invalid domain value');
      states = states.flatMap(s => values.map(v => ({...s, [name]:v})));
    }
    shape(request, 'candidates command when');
    list(request.candidates, 64).forEach(checkKeys);
    list(bindings, 256).forEach(b => { shape(b, 'command keys when'); checkKeys(b.keys); });
    need(states.length * request.candidates.length * (bindings.length + 1) <= 250000, 'audit exceeds work limit');
    for (const b of [...bindings, request]) {
      need(typeof b.command === 'string' && b.command.trim().length &&
        !['ambiguous','unbound'].includes(b.command), 'invalid command');
      for (const k of record(b.when)) {
        need(Object.hasOwn(domains, k) && domains[k].includes(b.when[k]), 'unknown condition ' + k);
      }
    }
    need(!bindings.some(b => b.command === request.command), 'expected a new command');
    return states;
  }
  const active = (binding, state) => Object.entries(binding.when).every(([k,v]) => state[k] === v);
  function compile(bindings) {
    const root = {next:new Map()};
    for (const binding of bindings) {
      let node = root;
      for (const token of binding.keys.split(' ')) {
        if (!node.next.has(token)) node.next.set(token, {next:new Map()});
        node = node.next.get(token);
      }
      node.action = node.action === undefined ? binding.command : 'ambiguous';
    }
    return keys => {
      let node = root, step = 0;
      for (const token of keys.split(' ')) {
        node = node.next.get(token);
        if (!node) break;
        step++;
        if (node.action !== undefined) return {action:node.action, step};
      }
      return {action:'unbound', step:0};
    };
  }

  function audit(deck) {
    const base = expand(deck).map(state => {
      const bindings = deck.bindings.filter(b => active(b, state));
      const run = compile(bindings);
      for (const b of bindings) {
        const old = run(b.keys);
        need(old.action === b.command && old.step === b.keys.split(' ').length,
          'baseline already shadows or duplicates ' + b.keys + ' in ' + JSON.stringify(state));
      }
      return {state, bindings, run, target:active(deck.request, state)};
    });
    const results = deck.request.candidates.map(keys => {
      const contexts = base.map(({state, bindings, run, target}) => {
        const next = target ? compile([...bindings, {...deck.request, keys}]) : run;
        const probes = new Set(bindings.map(b => b.keys));
        if (target) probes.add(keys);
        const rows = [...probes].map(seq => {
          const before = run(seq).action;
          const {action:after, step} = next(seq);
          const preserved = before === 'unbound' || after === before;
          const added = !target || seq !== keys || after === deck.request.command;
          const ok = preserved && added && step === seq.split(' ').length;
          return {keys:seq, before, after, step, ok};
        });
        return {state, target, ok:rows.every(r => r.ok), rows};
      });
      const failed = contexts.filter(c => !c.ok);
      const witness = failed.length ? {state:failed[0].state, row:failed[0].rows.find(r => !r.ok)} : null;
      return {keys, safe:!failed.length, failed:failed.length, total:contexts.filter(c => c.target).length, witness, contexts};
    });
    return {count:base.length, recommended:results.find(r => r.safe)?.keys ?? null, results};
  }
  globalThis.Stroke = Object.freeze({audit});
})();
