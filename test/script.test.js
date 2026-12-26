// The app's own zsh `etere` and this package agree on yes and no, in Italian
// and in English, and neither takes an unknown word for a "no".
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../Etere/Terminal/etere', import.meta.url));
const bin = fileURLToPath(new URL('../etere.js', import.meta.url));
const dir = mkdtempSync(path.join(os.tmpdir(), 'etere-zsh-'));
// Relative: the container's full path under a temporary folder is too long for a Unix socket.
const socket = './Library/Containers/com.andreapiani.etere/Data/etere.sock';
let last;

const bench = http.createServer((request, response) => {
  last = new URL(request.url, 'http://bench');
  const body = JSON.stringify(last.pathname === '/tools' ? { tools: [] } : { ok: true });
  response.writeHead(200, { 'Content-Length': Buffer.byteLength(body), Connection: 'close' }).end(body);
});

before(async () => {
  process.chdir(dir);
  mkdirSync(path.dirname(socket), { recursive: true });
  await new Promise((done) => bench.listen(socket, done));
});
after(() => {
  bench.close();
  rmSync(dir, { recursive: true, force: true });
});

const runs = {
  zsh: (args) => ['zsh', [script, ...args]],
  npm: (args) => [process.execPath, [bin, ...args]],
};

function etere(which, args) {
  last = undefined;
  const [program, argv] = runs[which](args);
  return new Promise((resolve) => {
    const child = spawn(program, argv, { cwd: dir, env: { ...process.env, HOME: '.', ETERE_SOCKET: socket, LANG: 'en_US.UTF-8' } });
    child.on('close', (code) => resolve({ code, query: last && Object.fromEntries(last.searchParams) }));
    child.stdin.end();
  });
}

// The app's script is not in the public repository: there only the package is tried.
if (!existsSync(script)) delete runs.zsh;

for (const which of Object.keys(runs)) {
  for (const command of ['heard', 'sentono']) {
    test(`${which}: ${command} takes yes and no in both languages`, async () => {
      for (const word of ['yes', 'y', 'true', 'on', '1', 'si', 'sì', 'sí', 'YES']) {
        assert.equal((await etere(which, [command, word])).query?.heard, '1', word);
      }
      for (const word of ['no', 'off', '0', 'false']) {
        assert.equal((await etere(which, [command, word])).query?.heard, '0', word);
      }
      const unknown = await etere(which, [command, 'forse']);
      assert.equal(unknown.code, 2);
      assert.equal(unknown.query, undefined);
    });
  }

  test(`${which}: an unknown word does not switch a unit`, async () => {
    for (const [word, on] of [['yes', true], ['acceso', true], ['off', false], ['no', false], ['spento', false]]) {
      const { query } = await etere(which, ['module', 'scope', word]);
      assert.equal(['1', 'true'].includes(query?.on), on, word);
    }
    const unknown = await etere(which, ['module', 'scope', 'maybe']);
    assert.equal(unknown.code, 2);
    assert.ok(!unknown.query?.on && !unknown.query?.module);
  });

  test(`${which}: a scan direction is up, down or a mistake`, async () => {
    assert.equal((await etere(which, ['scan', 'steps', 'down'])).code, 0);
    assert.equal((await etere(which, ['scan', 'passi', 'sideways'])).code, 2);
  });
}
