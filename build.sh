#!/bin/bash
set -eu
cd "$(dirname "$0")"
app="Antigravity 中文版.app"
icon=/Applications/Antigravity.app/Contents/Resources/icon.icns
if [[ -e "$app" ]]; then
  echo "请先移走当前目录中的 $app，再重新构建。" >&2
  exit 1
fi
if [[ ! -f "$icon" ]]; then
  echo "请确认 /Applications/Antigravity.app 已安装且包含 icon.icns。" >&2
  exit 1
fi
if ! node -e 'process.exit(typeof WebSocket === "function" ? 0 : 1)'; then
  echo "请安装 Node.js 22.4 或更高版本。" >&2
  exit 1
fi
osacompile -o "$app" launcher.applescript
info="$app/Contents/Info.plist"
plutil -insert CFBundleIdentifier -string io.github.tobemaster56.antigravity-zh "$info"
plutil -insert LSUIElement -bool true "$info"
plutil -insert CFBundleVersion -string 1 "$info"
cp launch.mjs patch.mjs "$app/Contents/Resources/"
cp "$icon" "$app/Contents/Resources/applet.icns"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
echo "已生成 $PWD/$app"
