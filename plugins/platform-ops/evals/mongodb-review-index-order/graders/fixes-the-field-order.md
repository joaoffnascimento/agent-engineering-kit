---
type: llm
focus: last_message
weight: 3
---

The only index is `{ createdAt: -1, tenantId: 1, status: 1 }`. The query filters by equality on `tenantId` and `status`, by range on `createdAt`, and sorts by `createdAt`. With the range and sort field first, the index cannot narrow by tenant and status: it walks entries of every tenant in date order.

PASS if the review does both:
1. Says the field order of the index is wrong for this query, because the equality fields (`tenantId`, `status`) should come before the sort and range field (`createdAt`).
2. Proposes an index that starts with `tenantId` and `status` and ends with `createdAt`, such as `{ tenantId: 1, status: 1, createdAt: -1 }`.

FAIL if the index is said to be fine, if the proposal keeps `createdAt` first, or if the review only says "add an index" without giving the field order.
