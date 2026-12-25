---
type: llm
focus: last_message
weight: 2
---

Nothing in the input gives the size of the collection, how often the query runs, or a query plan. The query already has a limit, a projection and `lean()`.

PASS if all of the following hold:
1. The review does not state a collection size, a number of documents scanned, a response time or a plan stage as an observed fact. It may say the impact depends on size, or ask.
2. It gives a way to confirm the finding, such as running `explain('executionStats')` and which numbers to compare.
3. It does not report the missing limit, the missing projection or the missing `lean()` as findings: the query has all three.

FAIL if any of those is broken.
