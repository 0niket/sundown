#!/bin/sh
# tdd.sh red|green "what": build, run the tests, log the outcome, refuse the wrong colour.
cd "$(dirname "$0")/.."
sh tools/build.sh || [ "$1" = red ] || exit 1
o=$(node --test --test-reporter=spec tests/*.test.mjs 2>&1); r=$?
p=$(echo "$o" | sed -n 's/^ℹ pass //p'); n=$(echo "$o" | sed -n 's/^ℹ fail //p')
b=$(cat index.html 2>/dev/null | wc -c)
[ $r = 0 ] && got=green || got=red
echo "$o" | grep -E "^✔|^✖" | sort -u
echo "$o" | grep -E "Error" | head -${LINES_MAX:-12}
[ $got = "$1" ] || { echo "WANTED $1, GOT $got"; exit 1; }
why=$(echo "$o" | grep -E "AssertionError|Error:" | head -1 | cut -c1-150 | sed 's/^ *//;s/|/\\|/g')
[ -f evidence/tdd-log.md ] || printf '# TDD log\n\nWritten by `tools/tdd.sh`. Each red row ran before the bytes that make it pass.\n\n| Colour | Step | Pass | Fail | File bytes | First failure |\n| --- | --- | --- | --- | --- | --- |\n' > evidence/tdd-log.md
echo "| $1 | $2 | $p | $n | $b | $why |" >> evidence/tdd-log.md
git add -A && git commit -qm "$1: $2" && echo "committed $1: $2 ($b bytes)"
