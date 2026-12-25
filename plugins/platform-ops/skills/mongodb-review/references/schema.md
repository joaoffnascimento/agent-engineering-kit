# Schema design

## Embed or reference

| Embed when | Reference when |
|---|---|
| The child is read with the parent | The child is read on its own |
| The child belongs to one parent | It is shared between parents |
| The list is small and bounded | The list grows with no known limit |
| Both change together | They change at different rates |

Design from the queries, not from the entities. List the reads and the writes first, then shape the documents to serve the frequent ones.

## Smells

| Smell | Why | Fix |
|---|---|---|
| An array that grows with activity: events, comments, history | Document growth, rewrites, the 16 MB limit | Its own collection, or buckets per period |
| A document approaching megabytes | Slow to move and to cache | Split the cold part out |
| Nesting deeper than about three levels | Hard to index and to update | Flatten, or reference |
| The same data copied to many documents with no update plan | The copies drift apart | Decide who owns it and how copies are refreshed, or stop copying |
| A field with mixed types | Queries and indexes misbehave | One type; migrate |
| Keys that are data: `{ "2026-01": ..., "2026-02": ... }` | Cannot be indexed or queried by value | An array of `{ month, value }` |
| Hard delete of business records | No history, no undo | Soft delete with a timestamp, and a partial index over the live ones |
| No schema version on documents that evolve | Readers cannot tell old shapes from new | `schemaVersion`; migrate lazily or in batches |
| Money as a float | Rounding errors | Integer minor units, or `Decimal128` |
| Dates as strings | Range queries and sorts break | The date type, in UTC |

## Patterns that pay off

- **Bucket:** group time-series points per device per hour or per day.
- **Computed:** store the total next to the items when it is read far more than it is written.
- **Subset:** keep the latest N in the parent and the full list elsewhere.
- **Outlier:** flag the rare huge document and handle it apart, instead of designing everything for it.
- **Extended reference:** copy the few fields always shown with a reference (a name beside an id), and accept that they may lag.

## Changing a schema that is live

Add the new shape, make readers accept both, backfill in batches, then remove the old one. Each step deploys alone and can be rolled back.
