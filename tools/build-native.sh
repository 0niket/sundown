#!/bin/sh
# Check the native source with zero's two decoders, then copy its bytes into an executable.
set -e
cd "$(dirname "$0")/.."
Z=${ZERO:-zero}
$Z pack --file src/x86_64/sundown.hex --out sundown --executable
