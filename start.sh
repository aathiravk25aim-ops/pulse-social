#!/usr/bin/env bash
# One-click launcher for macOS / Linux:  ./start.sh   (macOS: double-click start.command)
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Install the LTS version from https://nodejs.org then run this again."
  (command -v open >/dev/null && open https://nodejs.org/en/download) || (command -v xdg-open >/dev/null && xdg-open https://nodejs.org/en/download)
  exit 1
fi

if [ ! -f frontend/dist/index.html ]; then
  echo "Building the app for the first time..."
  (cd frontend && npm install --no-audit --no-fund && npm run build) || exit 1
fi

cd backend || exit 1
if [ ! -d node_modules ]; then
  echo "Installing server packages (first run only)..."
  npm install --no-audit --no-fund || exit 1
fi

AUTO_OPEN=1 node server.js
