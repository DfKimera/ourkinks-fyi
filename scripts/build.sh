#!/usr/bin/env bash
# Builds the front-end application and puts it in the Laravel application.
set -euo pipefail
cd "$(dirname "$0")/.."

cd frontend
# Deployment shells do not load NVM. "nvm use" reads the version from .nvmrc. CI installs Node itself.
nvm_script="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
if [ -z "${CI:-}" ] && [ -s "$nvm_script" ]; then
  # NVM does not support the strict shell options.
  set +eu
  source "$nvm_script" --no-use
  nvm use || exit 1
  set -eu
fi
npm ci --no-audit --no-fund
npm run build
cd ..

rm -rf backend/public/assets backend/resources/spa
mkdir -p backend/resources/spa
cp -R frontend/dist/. backend/public/
mv backend/public/index.html backend/resources/spa/index.html
