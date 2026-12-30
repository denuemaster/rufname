#!/bin/zsh -l
# Doppelklick startet Rufname auf dem Mac.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then source "$HOME/.nvm/nvm.sh"; fi
if ! command -v node >/dev/null; then
  echo "Node.js fehlt. Installiere es von https://nodejs.org und starte dann noch einmal."
  read -k 1 "?Taste drücken zum Schließen"
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Erster Start: Pakete werden geladen ..."
  npm ci --no-fund --no-audit || { read -k 1 "?Das ging schief. Taste drücken zum Schließen"; exit 1; }
fi
exec node server.js --open "$@"
