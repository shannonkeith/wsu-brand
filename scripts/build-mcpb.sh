#!/usr/bin/env bash
# Builds dist/wsu-brand.mcpb, a one-click Claude Desktop extension.
#
# The bundle carries its own production node_modules. sharp (used by
# analyze_image) ships native binaries per platform, so this installs the
# binaries for every platform listed below into one bundle that works on
# Apple silicon and Intel Macs and on Windows.
#
# Campaign drafts are never bundled: brand-data/ is not copied.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$ROOT/dist/stage"
PLATFORMS=("darwin:arm64" "darwin:x64" "win32:x64" "win32:arm64")

cd "$ROOT"
rm -rf "$ROOT/dist"
mkdir -p "$STAGE"

npm ci --silent
npm run build --silent

cp -R build manifest.json package.json package-lock.json LICENSE README.md "$STAGE/"

# Base install for the first platform, then add the other platforms' sharp binaries.
first="${PLATFORMS[0]}"
(cd "$STAGE" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund --silent \
  --os="${first%%:*}" --cpu="${first##*:}")
for p in "${PLATFORMS[@]:1}"; do
  tmp="$(mktemp -d)"
  cp package.json package-lock.json "$tmp/"
  (cd "$tmp" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund --silent \
    --os="${p%%:*}" --cpu="${p##*:}")
  for d in "$tmp"/node_modules/@img/sharp-*; do
    name="$(basename "$d")"
    [ -e "$STAGE/node_modules/@img/$name" ] || cp -R "$d" "$STAGE/node_modules/@img/"
  done
  rm -rf "$tmp"
done
# The WebAssembly fallback is not needed when every native binary is present.
rm -rf "$STAGE/node_modules/@img/sharp-wasm32"

npx --yes @anthropic-ai/mcpb@2 validate "$STAGE/manifest.json"
npx --yes @anthropic-ai/mcpb@2 pack "$STAGE" "$ROOT/dist/wsu-brand.mcpb"
echo "Built dist/wsu-brand.mcpb"
