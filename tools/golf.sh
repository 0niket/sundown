#!/bin/sh
# golf.sh "what": one size step. Must pass every test and be smaller than the last budget, which then becomes the new one.
cd "$(dirname "$0")/.."
sh tools/build.sh >/dev/null || { zero fmt --target wasm32-browser --file src/wasm32/beach.hex --fix-sizes; exit 1; }
new=$(wc -c < index.html); old=$(cat tests/budget.txt)
[ "$new" -lt "$old" ] || { echo "$new is not smaller than $old"; exit 1; }
echo "$new" > tests/budget.txt
o=$(node --test --test-reporter=spec tests/*.test.mjs 2>&1) || { echo "$o" | grep -E "^✖|Error" | sort -u; echo "$old" > tests/budget.txt; exit 1; }
[ -f evidence/size-log.md ] || printf '# Size log\n\nWritten by `tools/golf.sh`. Every row passed the whole test suite.\n\n| Bytes | Saved | Step |\n| --- | --- | --- |\n| %s | | whole story, one file, before trimming |\n' "$old" > evidence/size-log.md
echo "| $new | $((old - new)) | $1 |" >> evidence/size-log.md
git add -A && git commit -qm "golf: $1 ($old -> $new bytes)" && echo "committed: $old -> $new, $1"
git remote get-url origin >/dev/null 2>&1 && git push -q origin HEAD 2>&1 | tail -1
true
