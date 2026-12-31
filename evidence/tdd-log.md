# TDD log

Written by `tools/tdd.sh`. Each red row ran before the bytes that make it pass.

| Colour | Step | Pass | Fail | File bytes | First failure |
| --- | --- | --- | --- | --- | --- |
| red | walking skeleton: valid module, verified, opaque frame | 0 | 3 | 0 | Error: ENOENT: no such file or directory, open '/home/claude/zero-beach/index.html' |
| green | walking skeleton: valid module, verified, opaque frame | 3 | 0 | 107 |  |
| red | sunset: sun path, dusk colours, stars | 3 | 3 | 107 | AssertionError [ERR_ASSERTION]: sun missing at 0: 0 px |
| green | sunset: sun path, dusk colours, stars | 6 | 0 | 251 |  |
