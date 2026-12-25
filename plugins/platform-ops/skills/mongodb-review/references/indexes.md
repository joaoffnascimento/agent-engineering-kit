# Indexes

## Field order: equality, sort, range

In a compound index, put the fields tested for equality first, then the sort fields, then the range fields.

```js
// find({ storeId, status: 'OPEN', createdAt: { $gte: from } }).sort({ priority: -1 })
{ storeId: 1, status: 1, priority: -1, createdAt: 1 }   // equality, equality, sort, range
```

A range before the sort forces an in-memory sort. Among the equality fields, lead with the one other queries also filter by, so the prefix is shared.

## One index, several queries

An index serves any query that uses a prefix of its fields. `{ a, b, c }` serves `a` and `a, b`. It does not serve `b` or `c` alone. Before adding an index, look for an existing one to extend.

## Kinds worth knowing

- **Partial:** indexes only the documents that match a condition. Use it when queries always target a subset, such as `status: 'OPEN'`. The query must include the condition.
- **TTL:** expires documents after a time. For sessions, tokens, temporary logs.
- **Unique:** the only reliable way to enforce uniqueness.
- **Covered query:** the filter and the projection are all in the index, so no document is read. Worth it on a hot read path.
- **Wildcard:** for truly dynamic keys. Not a substitute for knowing your queries.

## Cost

Every index is updated on every write that touches its fields, and takes memory. Signs of too many: more than about ten on one collection, indexes that differ only in the last field, an index on a field that is updated on every heartbeat.

## Reading explain

```js
db.orders.find(filter).sort(sort).explain('executionStats')
```

| Field | Good | Bad |
|---|---|---|
| Stage in `winningPlan` | `IXSCAN`, then `FETCH` | `COLLSCAN` |
| `totalKeysExamined` ÷ `nReturned` | Close to 1 | Far above 1: the index is not selective for this query |
| `totalDocsExamined` ÷ `nReturned` | Close to 1; 0 for a covered query | Above about 10 |
| A `SORT` stage | Absent | Present: sorting in memory |
| `executionTimeMillis` | | Read it last. It varies with cache and load |

Run it with realistic values against data of production size. A plan on an empty development database proves nothing.

## Unused indexes

`db.collection.aggregate([{ $indexStats: {} }])` shows operations per index since the last restart. Zero over a representative period makes an index a candidate for removal. Hide it first, drop it later.

## Building

On a large collection, build through a migration and watch replication lag. Never at application start-up.
