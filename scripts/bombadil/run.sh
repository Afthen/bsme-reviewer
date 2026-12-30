#!/usr/bin/env bash
set -euo pipefail

npm run build
npm install --no-save --package-lock=false @antithesishq/bombadil@0.9.0

node scripts/bombadil/serve.mjs > "${TMPDIR:-/tmp}/bsme-bombadil-server.log" 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT

for attempt in $(seq 1 30); do
  if grep -q '^http://127\.0\.0\.1:[0-9]*/$' "${TMPDIR:-/tmp}/bsme-bombadil-server.log"; then
    break
  fi
  sleep 1
done

app_url="$(head -n 1 "${TMPDIR:-/tmp}/bsme-bombadil-server.log")"
[[ "$app_url" =~ ^http://127\.0\.0\.1:[0-9]+/$ ]] || {
  cat "${TMPDIR:-/tmp}/bsme-bombadil-server.log"
  echo "::error::The isolated static application server did not start."
  exit 1
}

./node_modules/.bin/bombadil browser fuzz \
  --headless \
  --no-sandbox \
  --parallelism 1 \
  --time-limit-fuzz 45s \
  --time-limit-run 15s \
  "$app_url" bombadil/bsme-reviewer.spec.ts
