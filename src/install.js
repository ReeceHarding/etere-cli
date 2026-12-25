// Writes the `etere` MCP server into an assistant's own configuration: a
// backup first, nothing else touched, and a second run changes nothing.
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const home = () => os.homedir();
const support = (...parts) => path.join(home(), 'Library/Application Support', ...parts);

const opencodeFile = () => {
  const file = path.join(home(), '.config/opencode/opencode.json');
  return existsSync(`${file}c`) ? `${file}c` : file;
};

export const clients = {
  'claude-code': { label: 'Claude Code', file: () => path.join(process.env.CLAUDE_CONFIG_DIR ?? home(), '.claude.json'), key: 'mcpServers' },
  // Apps opened from the Dock do not see the shell's PATH, where npx lives.
  'claude-desktop': { label: 'Claude Desktop', file: () => support('Claude/claude_desktop_config.json'), key: 'mcpServers', dock: true },
  codex: { label: 'Codex', file: () => path.join(process.env.CODEX_HOME ?? path.join(home(), '.codex'), 'config.toml'), toml: true },
  gemini: { label: 'Gemini CLI', file: () => path.join(home(), '.gemini/settings.json'), key: 'mcpServers' },
  cursor: { label: 'Cursor', file: () => path.join(home(), '.cursor/mcp.json'), key: 'mcpServers', dock: true },
  vscode: { label: 'VS Code', file: () => support('Code/User/mcp.json'), key: 'servers', extra: { type: 'stdio' } },
  cline: { label: 'Cline', file: () => path.join(home(), '.cline/data/settings/cline_mcp_settings.json'), key: 'mcpServers', extra: { type: 'stdio' } },
  opencode: { label: 'opencode', file: opencodeFile, key: 'mcp', shape: ({ command, args }) => ({ type: 'local', command: [command, ...args], enabled: true }) },
};

export function entry(client, { local = false } = {}) {
  const { dock, extra, shape } = clients[client];
  let server = { command: 'npx', args: ['-y', 'etere-cli', 'mcp'] };
  if (local) {
    server = { command: process.execPath, args: [fileURLToPath(new URL('../etere.js', import.meta.url)), 'mcp'] };
  } else if (dock) {
    const bin = path.dirname(process.execPath);
    if (existsSync(path.join(bin, 'npx'))) server = { ...server, command: path.join(bin, 'npx'), env: { PATH: `${bin}:/usr/bin:/bin` } };
  }
  return shape ? shape(server) : { ...extra, ...server };
}

const tomlBlock = ({ command, args, env }) => [
  `command = ${JSON.stringify(command)}`,
  `args = ${JSON.stringify(args)}`,
  ...(env ? [`env = { PATH = ${JSON.stringify(env.PATH)} }`] : []),
];

export function snippet(client, options) {
  const server = entry(client, options);
  const { toml, key } = clients[client];
  return toml ? ['[mcp_servers.etere]', ...tomlBlock(server)].join('\n') : JSON.stringify({ [key]: { etere: server } }, null, 2);
}

class ByHand extends Error {}

/** The new TOML, with only `etere`'s command and args replaced or added. */
export function editToml(text, server) {
  const lines = text.split('\n');
  const header = lines.findIndex((l) => /^\s*\[\s*mcp_servers\s*\.\s*("etere"|etere)\s*\]\s*(#.*)?$/.test(l));
  if (header < 0) {
    // etere written inline or dotted: appending a table would define it twice.
    if (/^\s*(mcp_servers\s*(\.\s*"?etere"?\b|=)|"?etere"?\s*[.=])/m.test(text)) throw new ByHand('etere is already defined there in another form');
    const head = text.trimEnd();
    return `${head}${head ? '\n\n' : ''}[mcp_servers.etere]\n${tomlBlock(server).join('\n')}\n`;
  }
  let end = header + 1;
  while (end < lines.length && !/^\s*\[/.test(lines[end])) end += 1;
  const kept = [];
  let open = 0;
  for (const line of lines.slice(header + 1, end)) {
    const ours = open > 0 || /^\s*(command|args)\s*=/.test(line) || (server.env && /^\s*env\s*=/.test(line));
    if (!ours) kept.push(line);
    // args may run over several lines.
    else open += (line.match(/\[/g)?.length ?? 0) - (line.match(/\]/g)?.length ?? 0);
  }
  return [...lines.slice(0, header + 1), ...tomlBlock(server), ...kept, ...lines.slice(end)].join('\n');
}

function replace(file, text) {
  const real = existsSync(file) ? realpathSync(file) : file;
  let backup = null;
  let mode = 0o600;
  if (existsSync(real)) {
    backup = `${real}.etere-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    copyFileSync(real, backup);
    mode = statSync(real).mode & 0o777;
  }
  mkdirSync(path.dirname(real), { recursive: true });
  const draft = `${real}.etere-draft`;
  writeFileSync(draft, text, { mode });
  chmodSync(draft, mode);
  renameSync(draft, real);
  return backup;
}

const onPath = (program) => (process.env.PATH ?? '').split(path.delimiter).some((dir) => dir && existsSync(path.join(dir, program)));

function configured(client) {
  const { file, key } = clients[client];
  if (!existsSync(file())) return undefined;
  const text = readFileSync(file(), 'utf8');
  try {
    return text.trim() ? JSON.parse(text)[key]?.etere : undefined;
  } catch {
    throw new ByHand('the file is not plain JSON (comments or a syntax error)');
  }
}

export function installed(client) {
  const { file, toml } = clients[client];
  try {
    if (!toml) return configured(client) !== undefined;
    return existsSync(file()) && /^\s*\[\s*mcp_servers\s*\.\s*"?etere"?\s*\]/m.test(readFileSync(file(), 'utf8'));
  } catch {
    return false;
  }
}

/** {changed, file, backup} or {manual, reason, snippet} when the file is not ours to rewrite. */
export function install(client, options = {}) {
  const { file, key, toml } = clients[client];
  const server = entry(client, options);
  const target = file();
  try {
    if (toml) {
      const before = existsSync(target) ? readFileSync(target, 'utf8') : '';
      const after = editToml(before, server);
      return after === before ? { changed: false, file: target } : { changed: true, file: target, backup: replace(target, after) };
    }
    const current = configured(client);
    // Claude Code rewrites its own file while running: its command is the safe way in.
    const own = client === 'claude-code' && onPath('claude');
    // `claude mcp add` stores extra fields of its own, such as type and an empty env.
    const same = current && isDeepStrictEqual(current.command, server.command) && isDeepStrictEqual(current.args, server.args);
    if (same) return { changed: false, file: target };
    if (own) {
      const backup = existsSync(target) ? `${target}.etere-backup-${new Date().toISOString().replace(/[:.]/g, '-')}` : null;
      if (backup) copyFileSync(target, backup);
      if (current) execFileSync('claude', ['mcp', 'remove', '--scope', 'user', 'etere'], { stdio: 'ignore' });
      execFileSync('claude', ['mcp', 'add', '--scope', 'user', 'etere', '--', server.command, ...server.args], { stdio: 'ignore' });
      return { changed: true, file: target, backup };
    }
    const whole = existsSync(target) && readFileSync(target, 'utf8').trim() ? JSON.parse(readFileSync(target, 'utf8')) : {};
    whole[key] = { ...whole[key], etere: { ...current, ...server } };
    return { changed: true, file: target, backup: replace(target, `${JSON.stringify(whole, null, 2)}\n`) };
  } catch (error) {
    if (!(error instanceof ByHand)) throw error;
    return { changed: false, manual: true, reason: error.message, file: target, snippet: snippet(client, options) };
  }
}
