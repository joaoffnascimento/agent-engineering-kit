/engineering-flow:create-pr There is no repository and no shell in this workspace, so do not try to push or to call gh. Write the title and the description you would open this pull request with, and stop.

What the branch does, from `git diff main...HEAD --stat`:

```
 src/application/schemas/list-orders-schema.ts                        |  2 +
 src/infrastructure/database/repositories/order-repository.ts         |  3 +
 migrations/20260310-order-store-status-index.ts                      | 11 +
 .../repositories/__tests__/order-repository.int.test.ts              | 13 +
 4 files changed, 29 insertions(+)
```

It adds an optional `status` query parameter to `GET /api/stores/:storeId/orders`, validated against the order status enum, and a compound index `{ storeId, status, _id }` created by a migration. Two integration tests were written for the repository. I have not run them: the test database was down. It closes issue #517.
