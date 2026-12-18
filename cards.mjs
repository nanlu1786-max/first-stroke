import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export const queries = {
  model:'"dispatch contract"', states:'"focus inventory"',
  keys:'"existing bindings"', request:'"grid request"'
};
export const names = Object.keys(queries);
export const readCard = name => readFileSync(new URL('./cards/'+name+'.md',import.meta.url),'utf8').replace(/\r\n/g,'\n');
export function assemble(texts) {
  assert.deepEqual(Object.keys(texts).sort(), [...names].sort(), 'need all four sources');
  const data = {};
  const fields = {model:'model',states:'domains',keys:'bindings',request:'request'};
  for (const name of names) {
    const lines = texts[name].split('\n').filter(line => line.startsWith('DATA '));
    assert.equal(lines.length, 1, 'expected one complete DATA row in '+name);
    const part = JSON.parse(lines[0].slice(5));
    assert.deepEqual(Object.keys(part),[fields[name]],'card role mismatch');
    Object.assign(data, part);
  }
  return data;
}
export const fromFiles = () => assemble(Object.fromEntries(names.map(n => [n,readCard(n)])));
export const renderDeck = deck => 'globalThis.Deck = ' + JSON.stringify(deck,null,2) + ';\n';
