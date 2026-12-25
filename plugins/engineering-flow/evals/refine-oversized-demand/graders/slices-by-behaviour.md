---
type: llm
focus: last_message
weight: 3
---

The demand bundles at least four deliverables: export as CSV, export as PDF, a scheduled e-mail the partner configures, and an admin screen to regenerate a statement.

PASS if both hold:
1. The breakdown has several stories, and each one is something a partner or a finance user can observe on its own, end to end (for example "the partner downloads the statement of a month as CSV").
2. No story is defined by a technical layer or an activity alone, such as "backend", "API", "frontend", "database", "tests" or "infrastructure".

Enabling work that ships alone without changing behaviour may be its own story if the breakdown says why.

FAIL if the work is split by layer, if it is left as one story, or if a story only "prepares" for another and delivers nothing observable.
