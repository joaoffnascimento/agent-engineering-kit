# Data access

## Queries

- Built from validated values only. A filter object taken straight from the request lets a caller inject operators.
- A query on a table or collection that grows has an index that serves it, a projection and a limit. "It is small today" is not a reason.
- A query inside a loop is an N+1. Batch it, or join.
- Read-only queries through an ODM use the lean, plain-object path.

## Indexes

- Compound index order: equality fields, then sort fields, then range fields.
- A new index on a large table is built in a migration, not at application start.
- An index that no query in the change uses needs an explanation.

## Writes

- Partial update instead of replacing the whole record: a replace erases fields written concurrently.
- Bulk update and bulk delete filters: read them twice. An empty or broad filter is a blocker.
- An invariant that spans several records needs a transaction, or a design that tolerates partial failure. The change should say which.
- Uniqueness is enforced by an index, not by "check, then insert".
- Read, modify in memory, save: a lost update under concurrency. Use atomic operators or a version check.

## Aggregations and joins

- Filter first, on indexed fields. Limit before joining. Project to cut the payload.
- A join reads a field that is indexed on the other side.

## Migrations

- Backward compatible with the version now running: add, deploy, backfill, then remove.
- Backfills run in batches, can be resumed, and hold no long lock.
- The change states how to roll back.

## Transactions and money

- An external call (HTTP, a message) inside a database transaction holds locks for as long as the network takes, and cannot be rolled back.
- Amounts are checked against the stored value at write time, not against a value read earlier.

## What a diff cannot tell you

Table size, cardinality and real query plans are not in the code. When a finding depends on them, say so and name the check: the query plan with execution statistics, comparing rows examined with rows returned.
