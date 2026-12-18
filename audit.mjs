import {readFileSync} from 'node:fs';
import './engine.js';
import './notation.js';
import {fromFiles} from './cards.mjs';

try {
  const args = process.argv.slice(2);
  const normalize = args[0] === '--normalize';
  if (normalize) args.shift();
  if (args.length > 1) throw Error('Usage: node audit.mjs [--normalize] [keymap.json]');
  const deck = args.length ? JSON.parse(readFileSync(args[0],'utf8')) : fromFiles();
  const {count, recommended, results} = normalize ? Notation.run(deck).result : Stroke.audit(deck);
  console.log(JSON.stringify({count, recommended, results:results.map(({contexts, ...r}) => r)}, null, 2));
  if (!recommended) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
