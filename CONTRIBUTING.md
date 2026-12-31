# Contributing

## The one rule

`src/wasm32/beach.hex` is written by hand. No compiler, assembler or script may produce instruction bytes. Tools may
only read, check, count and copy them. This is [zerolang's rule](https://github.com/vercel-labs/zerolang/blob/main/AGENTS.md).

## Set up

You need Node 22 or later, Chrome, and `zero` 0.21.0 on your path:

```sh
curl -fsSL https://zerolang.ai/install.sh | ZEROLANG_VERSION=0.21.0 sh
npm install
npm test
```

Set `ZERO` or `CHROME` if either lives somewhere unusual.

## One change, three small commits

To change the picture, change `tests/model.mjs` first. The tests then fail until the machine code matches it.

1. **Red.** Write a test that fails for the right reason: `sh tools/tdd.sh red "what should be true"`
2. **Green.** Write the bytes that make it pass: `sh tools/tdd.sh green "what should be true"`
3. **Refactor.** Make it smaller with every frame identical: `sh tools/refactor.sh "what changed"`

Each script runs the whole suite, refuses the wrong colour, logs the result in `evidence/`, and commits.

`tests/budget.txt` is the size limit. Refactors can only lower it. A feature may raise it, in its green commit.

## Before you push

- `npm test` passes and `index.html` is the packed `beach.hex` (a test checks this)
- If the picture changed, run `npm run evidence` and look at the screenshots
