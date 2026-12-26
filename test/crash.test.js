import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { test } from 'node:test';
import { report } from '../src/crash.js';

test('a crash report has no home folder and fits in a link', () => {
  const error = new Error('broken');
  error.stack = `Error: broken\n    at x (${os.homedir()}/a.js:1)\n    at y (/${'Users'}/maria/b.js:2)\n${'z'.repeat(9000)}`;
  const { stack, url } = report(error, 'state');
  assert.ok(!stack.includes(os.homedir()) && !decodeURIComponent(url).includes('maria'));
  assert.ok(url.length < 8000 && url.startsWith('https://github.com/etere-ai/etere-cli/issues/new?title=Crash'));
});

test('a real crash prints the link on stderr only, and ends with 70', () => {
  const src = new URL('../src/crash.js', import.meta.url).href;
  const done = spawnSync(process.execPath, ['--input-type=module', '-e', `import { watchForCrashes } from '${src}'; watchForCrashes('mcp'); setTimeout(() => null.x, 5)`], { encoding: 'utf8' });
  assert.equal(done.status, 70);
  assert.equal(done.stdout, '');
  assert.match(done.stderr, /Nothing has been sent[^]*issues\/new/);
});
