// Every tool of the app has a command of its own: none is left to `etere call`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { HELP } from '../src/commands.js';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('every tool is reached by a command', () => {
  const source = read('src/commands.js') + read('etere.js');
  const missing = JSON.parse(read('etere-tools.json')).tools.map((t) => t.name).filter((name) => !source.includes(`tool('${name}'`));
  assert.deepEqual(missing, []);
});

test('--help works after any command', () => {
  const bin = fileURLToPath(new URL('../etere.js', import.meta.url));
  for (const args of [['--help'], ['schedule', '--help'], ['tune', '-h']]) {
    assert.equal(execFileSync(process.execPath, [bin, ...args], { encoding: 'utf8' }).trim(), HELP.trim());
  }
});

// Only next to the app's source: the public repository does not carry its script.
const appScript = new URL('../../Etere/Terminal/etere', import.meta.url);
test('spots and satellites take the words of the app\'s own script', { skip: !existsSync(appScript) }, () => {
  const app = readFileSync(appScript, 'utf8');
  for (const pair of ['spot|spots', 'satelliti|satellites', 'propagazione|propagation', 'aerei|aircraft']) {
    assert.ok(app.includes(`${pair})`), pair);
    for (const name of pair.split('|')) assert.match(read('src/commands.js'), new RegExp(`case '${name}'|\\b${name}: '`));
  }
});
