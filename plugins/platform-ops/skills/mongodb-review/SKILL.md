---
name: mongodb-review
description: >-
  Reviews MongoDB usage in source code: queries, aggregation pipelines, index
  definitions and schema design, with findings ranked by severity and a way to
  confirm each one. Use when the user asks to analyse or optimise Mongo
  queries, review indexes, check a schema, or find slow or unbounded database
  access in code.
argument-hint: "[file, folder or collection to focus on]"
allowed-tools: Read, Grep, Glob
metadata:
  autonomy: read
---

# MongoDB review

Find database access that will hurt as data grows. Scope: $ARGUMENTS

This reads code, not a database. It cannot see collection sizes, cardinality or real query plans, and it says so instead of guessing.

## Steps

1. **Inventory.** Search for every access: `find`, `findOne`, `aggregate`, `update*`, `delete*`, `bulkWrite`, `countDocuments`, `distinct`, plus model and index definitions. List them by collection.
2. **Pair queries with indexes.** For each query shape (filter fields, sort, projection), find the index that would serve it. No index, or the wrong field order, is a candidate finding.
3. **Analyse** with the reference for the area:
   - filters, sorts, projections, writes: [references/queries.md](references/queries.md)
   - index design and reading `explain`: [references/indexes.md](references/indexes.md)
   - pipelines: [references/aggregations.md](references/aggregations.md)
   - document shape and growth: [references/schema.md](references/schema.md)
4. **Ask what the code cannot tell.** Approximate collection size, growth, and which paths are hot. If the user does not know, state the assumption beside each finding that depends on it.
5. **Rank and report.** Every finding carries the command that would confirm it.

## Severity

| Level | Meaning |
|---|---|
| P0 | Fails or degrades sharply as data grows, or can destroy data: unbounded query on a growing collection, query in a loop, `updateMany` or `deleteMany` with a broad filter, unbounded array, `$where` |
| P1 | Costly now on a hot path: missing projection, index with the wrong field order, `$lookup` on an unindexed field, `$group` before `$match`, in-memory sort |
| P2 | Worth fixing: no lean read on a read-only path, more than ten indexes on a collection, deep nesting, no TTL on temporal data |
| P3 | Optional: a covered-query or partial-index opportunity |

## Report

```
# MongoDB review: <scope>

Assumptions: <sizes and hot paths as given, or "not provided">

### [P0] <collection>: <problem>
`path/file.ts:88`
Why it matters: <what happens at scale>
Fix: <before → after, as code>
Confirm with: <the explain command, and the numbers to compare>

Summary: P0 <n> · P1 <n> · P2 <n> · P3 <n>
Top recommendation: <one line>
```

## Rules

- Propose an index only together with the query it serves and the cost it adds to writes. Every index is paid for on each insert and update.
- Do not state a collection size, a query time or a plan stage you did not observe. Write "depends on size; confirm with ..." instead.
- Do not suggest a schema migration as the first resort. Name the smaller fix first.
