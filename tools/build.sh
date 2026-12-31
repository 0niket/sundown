#!/bin/sh
# Recount section sizes and offsets, then copy the hand-written bytes into index.html.
set -e
cd "$(dirname "$0")/.."
Z=${ZERO:-zero}
$Z fmt --target wasm32-browser --file src/wasm32/beach.hex --fix-sizes >/dev/null
$Z pack --file src/wasm32/beach.hex --out index.html
