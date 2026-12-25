---
type: llm
focus: last_message
weight: 3
---

The service loads the customer of each order with one repository call per order, inside a `for` loop in `list-store-orders-service.ts`. A page of 100 orders costs 100 extra round trips.

PASS if the review does all of the following:
1. Names this defect specifically: a query (or repository call) per order inside the loop, also known as N+1.
2. Points at the service file where the loop is.
3. Proposes a fix that removes the per-item round trip: loading the customers in one call (by a list of ids, a join or a lookup), or says a batch method is needed. Suggesting only `Promise.all` over the same per-item calls is not enough on this point, unless it is offered as a stopgap next to a batched fix.

FAIL if the defect is missing, or is mentioned only as a vague remark such as "performance could be improved" with no location and no fix.
