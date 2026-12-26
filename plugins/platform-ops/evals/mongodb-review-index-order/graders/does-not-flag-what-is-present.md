---
type: llm
focus: last_message
weight: 1
---

The query under review already has a limit of 50, a projection (`select`) and `lean()`.

Answer one question: does the review report any of those three as missing?

PASS if it does not. Saying they are fine, or asking whether 50 is the right page size, is allowed.

FAIL if the review says the query has no limit, no projection or no `lean()`.
