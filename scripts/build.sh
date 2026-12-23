#!/usr/bin/env bash
# Builds the front-end application and puts it in the Laravel application.
set -euo pipefail
cd "$(dirname "$0")/.."

(cd frontend && npm ci --no-audit --no-fund && npm run build)

rm -rf backend/public/assets backend/resources/spa
mkdir -p backend/resources/spa
cp -R frontend/dist/. backend/public/
mv backend/public/index.html backend/resources/spa/index.html
