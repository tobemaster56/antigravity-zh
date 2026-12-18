#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p dist
bun build --compile --target=bun-darwin-arm64 launch.mjs --outfile dist/antigravity-zh-macos-arm64
bun build --compile --target=bun-darwin-x64-baseline launch.mjs --outfile dist/antigravity-zh-macos-x64
bun build --compile --target=bun-windows-x64-baseline launch.mjs --outfile dist/antigravity-zh.exe
cp debug.bat dist/
cd dist
for binary in antigravity-zh-macos-*; do
  codesign --force --sign - "$binary"
  codesign --verify --strict "$binary"
done
shasum -a 256 antigravity-zh-macos-{arm64,x64} antigravity-zh.exe debug.bat > SHA256SUMS
