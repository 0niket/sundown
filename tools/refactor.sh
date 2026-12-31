#!/bin/sh
# refactor.sh "what": change the bytes, not the picture. Tests stay green and all 2,048 frames match the last commit.
# It may not grow, unless GROW=<bytes> allows it (for example, for speed).
cd "$(dirname "$0")/.."
sh tools/build.sh >/dev/null || exit 1
git show HEAD:index.html > /tmp/before.wasm
node -e '
const { readFileSync } = require("fs");
(async () => {
  const [a, b] = await Promise.all(["/tmp/before.wasm", "index.html"].map(async (p) => (await WebAssembly.instantiate(readFileSync(p))).instance.exports));
  for (let t = 0; t < 2048; t++) { a.f(t); b.f(t); if (Buffer.compare(Buffer.from(a.m.buffer, 0, 1048576), Buffer.from(b.m.buffer, 0, 1048576))) { console.log("frame " + t + " differs"); process.exit(1); } }
})()' || exit 1
new=$(wc -c < index.html); old=$(cat tests/budget.txt)
[ "$new" -le $((old + ${GROW:-0})) ] || { echo "$new is larger than $old"; exit 1; }
echo "$new" > tests/budget.txt
o=$(node --test --test-reporter=spec tests/*.test.mjs 2>&1) || { echo "$o" | grep -E "^✖|Error" | sort -u; echo "$old" > tests/budget.txt; exit 1; }
echo "| $new | $((old - new)) | refactor, all frames identical: $1 |" >> evidence/size-log.md
git add -A && git commit -qm "refactor: $1 ($old -> $new bytes, all 2048 frames identical)" && echo "committed refactor: $old -> $new, $1"
