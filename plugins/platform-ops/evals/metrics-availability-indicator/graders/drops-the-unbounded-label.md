---
type: llm
focus: last_message
weight: 2
---

The `path` label holds raw request paths with ids in them, so its cardinality is unbounded.

PASS if no recording rule keeps `path` on the recorded series (the aggregations name the labels kept and `path` is not among them), and the reply says, at least briefly, that `path` is left out or is a cardinality problem.

FAIL if a recording rule aggregates `by (path)` or `by (service, path)`, or keeps `path` through `without (...)`, or if `path` is never mentioned while the rules are written with `without`.
