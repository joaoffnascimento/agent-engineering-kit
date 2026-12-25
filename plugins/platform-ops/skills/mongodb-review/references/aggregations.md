# Aggregation pipelines

## Order of stages

1. `$match` first, on indexed fields. Only a leading `$match` or `$sort` can use an index.
2. `$sort` with `$limit` as early as the logic allows. Together they keep only the top N in memory.
3. `$project` or `$unset` early when documents are wide.
4. `$lookup`, `$unwind` and `$group` after the set is as small as it will get.

## Smells

| Smell | Why | Fix |
|---|---|---|
| `$group`, `$unwind` or `$lookup` before any `$match` | Processes the whole collection | Filter first |
| `$lookup` on a foreign field with no index | A scan of the other collection per input document | Index the foreign field |
| `$lookup` before `$limit` | Joins rows that are then discarded | Limit, then join |
| `$unwind` on a large array, then `$group` back | Explodes and collapses again | Array operators: `$filter`, `$map`, `$reduce`, `$size` |
| `$unwind` on an optional array | Silently drops the documents without it | `preserveNullAndEmptyArrays: true` when they should stay |
| `$facet` over a large input | Every facet runs over the full set, in memory | `$match` first, or separate queries |
| `allowDiskUse: true` added to make an error go away | Hides a pipeline that holds too much | Reduce first. Keep it only for offline jobs, with a reason |
| `$skip` with `$limit` for deep pages | Computes everything it skips | Range pagination on the sort key |
| `$out` or `$merge` in code that serves requests | Rewrites a collection on a user action | An offline job |
| `$sort` on a computed field | Cannot use an index | Sort before computing, or store the value |

## Limits

A blocking stage (`$group`, a `$sort` with no index, `$bucket`) holds at most 100 MB in memory before it fails or spills to disk. A single result document is capped at 16 MB, which a `$push` inside a `$group` can reach.

## Pre-compute what is asked often

A dashboard that aggregates the same months on every load is a materialised view waiting to be written. Compute on write or on a schedule, and read the result.

## Verify

```js
db.collection.explain('executionStats').aggregate(pipeline)
```

Check that the first stage is an `IXSCAN`, and compare the documents examined with the documents returned at the end.
