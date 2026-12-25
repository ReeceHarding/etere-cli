import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { clients, editToml, entry, install, installed } from '../src/install.js';

const home = mkdtempSync(path.join(os.tmpdir(), 'etere-home-'));
process.env.HOME = home;
// No `claude` on the PATH: its file is edited like the others, and never the real one.
process.env.PATH = '/usr/bin:/bin';
delete process.env.CLAUDE_CONFIG_DIR;
delete process.env.CODEX_HOME;
after(() => rmSync(home, { recursive: true, force: true }));

const seed = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const backups = (file) => readdirSync(path.dirname(file)).filter((n) => n.includes('.etere-backup-'));

for (const client of Object.keys(clients)) {
  test(`${client}: adds, keeps the rest, does nothing the second time`, () => {
    const { file, key, toml } = clients[client];
    seed(file(), toml ? 'model = "x"\n\n[mcp_servers.other]\ncommand = "o"\n' : JSON.stringify({ theme: 'dark', [key]: { other: { command: 'o' } } }));
    const before = readFileSync(file(), 'utf8');
    assert.equal(installed(client), false);
    const first = install(client);
    assert.equal(first.changed, true);
    assert.equal(readFileSync(first.backup, 'utf8'), before);
    const text = readFileSync(file(), 'utf8');
    if (toml) {
      assert.match(text, /model = "x"[\s\S]*\[mcp_servers\.other\]\ncommand = "o"[\s\S]*\[mcp_servers\.etere\]\ncommand = "npx"/);
    } else {
      const whole = JSON.parse(text);
      assert.equal(whole.theme, 'dark');
      assert.deepEqual(whole[key].other, { command: 'o' });
      const { command, args = [] } = whole[key].etere;
      assert.deepEqual([command, ...args].flat().slice(-3), ['-y', 'etere-cli', 'mcp']);
    }
    assert.equal(installed(client), true);
    assert.equal(install(client).changed, false);
    assert.equal(backups(file()).length, 1);
    rmSync(path.dirname(file()) === home ? file() : path.dirname(file()), { recursive: true });
  });
}

test('a file with comments is left alone', () => {
  const { file } = clients.vscode;
  seed(file(), '{ // mine\n  "servers": {} }\n');
  const done = install('vscode');
  assert.equal(done.manual, true);
  assert.match(done.snippet, /"etere"/);
  assert.equal(readFileSync(file(), 'utf8'), '{ // mine\n  "servers": {} }\n');
});

test('TOML: the user keys of the etere table survive, a long args array is replaced', () => {
  const before = '[mcp_servers.etere]\ncommand = "old"\nargs = [\n  "a",\n]\nstartup_timeout_sec = 20\n\n[profiles.p]\nargs = ["mine"]\n';
  const afterwards = editToml(before, entry('codex'));
  assert.equal(afterwards, '[mcp_servers.etere]\ncommand = "npx"\nargs = ["-y","etere-cli","mcp"]\nstartup_timeout_sec = 20\n\n[profiles.p]\nargs = ["mine"]\n');
  assert.throws(() => editToml('[mcp_servers]\netere = { command = "x" }\n', entry('codex')));
});

test('cline and opencode get the shape they read', () => {
  assert.equal(install('cline').changed, true);
  const cline = JSON.parse(readFileSync(clients.cline.file(), 'utf8'));
  assert.deepEqual(cline.mcpServers.etere, { type: 'stdio', command: 'npx', args: ['-y', 'etere-cli', 'mcp'] });
  seed(path.join(home, '.config/opencode/opencode.jsonc'), '{"mcp":{"other":{"type":"local","command":["x"]}}}');
  assert.equal(install('opencode').changed, true);
  const { mcp } = JSON.parse(readFileSync(clients.opencode.file(), 'utf8'));
  assert.deepEqual(mcp.etere, { type: 'local', command: ['npx', '-y', 'etere-cli', 'mcp'], enabled: true });
  assert.deepEqual(mcp.other, { type: 'local', command: ['x'] });
  assert.equal(install('opencode').changed, false);
});
