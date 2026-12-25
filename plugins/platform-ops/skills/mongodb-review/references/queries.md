# Queries and writes

## Reads

| Smell | Why | Fix |
|---|---|---|
| No filter, or no limit, on a collection that grows | Loads everything, sooner or later | Filter, paginate, cap the page size |
| Query inside a loop | N round trips | One query with `$in`, or a `$lookup` |
| No projection | Ships whole documents to use two fields | Project what is used |
| `skip` for deep pagination | Scans and discards what it skips | A range on an indexed field: `_id` or the sort key |
| `$regex` with no `^` anchor, or case-insensitive | Cannot use an index efficiently | An anchored prefix, a normalised field, or a text index |
| `$ne`, `$nin` or `$exists: false` as the main filter | Low selectivity: reads most of the index | Model the positive case: a status field, a partial index |
| `$or` across fields with no index per branch | One unindexed branch turns the whole query into a scan | Index each branch, or restructure |
| `countDocuments` on a large filter for a total in a UI | A full count on every page | Estimate, cap, or drop the total |
| `$where`, or server-side JavaScript | Runs code per document, uses no index | A normal operator, or an aggregation |
| ODM read on a read-only path without the lean option | Hydrates full documents | Lean, plain objects |

## Writes

| Smell | Why | Fix |
|---|---|---|
| Replacing the document to change one field | Erases concurrent writes | `$set` on the fields |
| Read, modify in memory, save | A lost update under concurrency | Atomic operators (`$inc`, `$push`, `findOneAndUpdate`), or optimistic versioning |
| `updateMany` or `deleteMany` with a filter built from input | One empty value updates everything | Validate. Require at least one selective field. Log the matched count |
| "Check, then insert" for uniqueness | A race | A unique index; handle the duplicate-key error |
| Many single writes in a loop | N round trips | `bulkWrite`, unordered when order does not matter |
| A critical write with the default write concern | Acknowledged before it is durable on a majority | `majority` where a loss is unacceptable |

## Input

A filter object built straight from the request body lets a caller send operators, such as `{"$gt": ""}` in place of a password. Cast each value to its expected type, or build the filter field by field with explicit operators.

## Multi-tenant data

The tenant key is part of every query and leads every index. A query without it is a blocker, not a performance note.
