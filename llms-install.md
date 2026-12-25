# Installing the Etere.AI MCP server (for AI agents)

This server controls Etere.AI, a radio receiver app, on the same Mac. It needs no API key, no account and no build step.

1. Check the platform: macOS only, with Node.js 18 or later (`node --version`).
2. For Cline, run `npx -y etere-cli mcp install cline`. It adds this entry to `cline_mcp_settings.json`, after a backup, and
   changes nothing else:

   ```json
   { "mcpServers": { "etere": { "type": "stdio", "command": "npx", "args": ["-y", "etere-cli", "mcp"] } } }
   ```

   Other assistants: replace `cline` with `claude-code`, `claude-desktop`, `codex`, `gemini`, `cursor`, `vscode` or `opencode`.
3. Run `npx -y etere-cli doctor`. Every line should start with `ok`.
4. What only the user can do, if `doctor` asks for it: install Etere.AI 3.0 or later from https://etereai.com, open it, and
   switch on Settings > Terminal.

The server starts and lists its tools even when the app is closed; the tools then answer with what is missing.
To try it, call `get_state`: it only reads the radio.
