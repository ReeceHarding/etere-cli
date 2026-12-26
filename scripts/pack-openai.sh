#!/bin/sh
# Builds dist/etere-openai.zip for platform.openai.com/plugins. OpenAI takes local MCP servers from
# approved partners only, so the skill carries the command line and runs that.
set -eu
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -R openai/. "$stage/"
mkdir -p "$stage/assets" "$stage/skills/shortwave/scripts" dist
cp assets/logo.png "$stage/assets/"
cp LICENSE "$stage/"
cp -R etere.js src etere-tools.json package.json "$stage/skills/shortwave/scripts/"
rm -f dist/etere-openai.zip
(cd "$stage" && zip -qrX "$OLDPWD/dist/etere-openai.zip" . -x '.*')
