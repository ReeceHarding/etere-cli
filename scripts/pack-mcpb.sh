#!/bin/sh
# Builds dist/etere.mcpb, the one-click extension for Claude Desktop.
# The package has no dependencies, so the bundle is just its files.
set -eu
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -R etere.js src etere-tools.json package.json README.md LICENSE "$stage/"
cp mcpb/manifest.json "$stage/manifest.json"
mkdir -p dist
npx -y @anthropic-ai/mcpb@2 pack "$stage" "$PWD/dist/etere.mcpb"
