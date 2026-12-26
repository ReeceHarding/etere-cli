// When this program breaks: nothing is sent. It prints a link that opens an issue already written, and one reads it before posting.
import os from 'node:os';
import { version } from './version.js';

const ISSUES = 'https://github.com/etere-ai/etere-cli/issues/new';

export function report(error, command = '') {
  const stack = String(error?.stack ?? error).replaceAll(os.homedir(), '~').replace(/\/Users\/[^/\s]+/g, '~').slice(0, 3000);
  const title = `Crash: ${stack.split('\n')[0].slice(0, 100)}`;
  const body = `etere-cli ${version}, node ${process.version}, macOS ${os.release()} ${process.arch}\nCommand: ${command || 'none'}\n\n\`\`\`\n${stack}\n\`\`\`\n\nWhat were you doing?\n`;
  return { stack, url: `${ISSUES}?${new URLSearchParams({ title, body })}` };
}

export function watchForCrashes(command) {
  // `etere watch | head` closes the pipe on us: that is not a fault.
  process.stdout.on('error', (error) => { if (error.code === 'EPIPE') process.exit(0); throw error; });
  process.on('uncaughtException', (error) => {
    const { stack, url } = report(error, command);
    console.error(`etere: this is our fault, not yours.\n${stack}\n\nNothing has been sent. To tell us, open this link, read it and post it:\n${url}`);
    process.exit(70);
  });
}
