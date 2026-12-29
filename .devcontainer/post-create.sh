#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

# Load the image-provided nvm installation in non-interactive post-create shells.
if ! command -v nvm >/dev/null 2>&1; then
  for candidate in "${NVM_DIR:-$HOME/.nvm}/nvm.sh" "/usr/local/share/nvm/nvm.sh"; do
    if [[ -s "$candidate" ]]; then
      # shellcheck disable=SC1090
      source "$candidate"
      break
    fi
  done
fi
if ! command -v nvm >/dev/null 2>&1; then
  echo "Codespaces image did not provide nvm; cannot honor .nvmrc." >&2
  exit 1
fi

NODE_VERSION="$(tr -d '\r\n' < .nvmrc)"
if [[ ! "$NODE_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid exact Node version in .nvmrc: $NODE_VERSION" >&2
  exit 1
fi
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"
test "$(node --version)" = "v$NODE_VERSION"

npm ci

# The browser workflow is the sole Playwright-version authority.
PLAYWRIGHT_VERSION="$(awk '/^[[:space:]]*PLAYWRIGHT_VERSION:/ { print $2; exit }' .github/workflows/browser-performance.yml)"
if [[ ! "$PLAYWRIGHT_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Could not resolve a pinned PLAYWRIGHT_VERSION from browser-performance.yml." >&2
  exit 1
fi
npm install --no-save --no-package-lock "playwright@$PLAYWRIGHT_VERSION"
sudo ./node_modules/.bin/playwright install-deps chromium
./node_modules/.bin/playwright install chromium

npm run gen:registry
node scripts/browser/verify_browser_harness.js
