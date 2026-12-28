#!/usr/bin/env bash
set -eu
node build.mjs
mkdir -p dist/server dist/.openai
cp worker/index.js dist/server/index.js
echo '{}' >dist/.openai/hosting.json
