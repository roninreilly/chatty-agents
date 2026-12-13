#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -d node_modules ]]; then
  npm ci --ignore-scripts
fi
export CHATTY_OPEN=1
exec node src/local.js
