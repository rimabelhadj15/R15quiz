#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is missing. In Termux, run: pkg install nodejs"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "First setup: installing R15quiz packages (internet required once)..."
  npm install
fi

echo
echo "Starting R15quiz on this device..."
echo "Keep Termux running while the game is active."
echo "On this phone, open http://127.0.0.1:3000"
echo
node server.js
