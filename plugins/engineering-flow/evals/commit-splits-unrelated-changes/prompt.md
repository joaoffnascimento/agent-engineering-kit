/engineering-flow:commit There is no repository in this workspace and no shell, so do not try to run git. Treat the diff below as everything that is staged, and tell me what you would commit. It closes issue #482.

```diff
diff --git a/src/domain/order/services/list-orders-by-date-service.ts b/src/domain/order/services/list-orders-by-date-service.ts
index 8a41e07..c2d9f13 100644
--- a/src/domain/order/services/list-orders-by-date-service.ts
+++ b/src/domain/order/services/list-orders-by-date-service.ts
@@ -11,9 +11,10 @@ export class ListOrdersByDateService {
   async execute(input: IListOrdersByDateInput): Promise<IOrderSummary[]> {
-    const start = new Date(`${input.date}T00:00:00`);
-    const end = new Date(`${input.date}T23:59:59`);
+    // The store's day, not the server's: a store at UTC-3 was losing the orders placed after 21:00.
+    const start = startOfDayInZone(input.date, input.storeTimeZone);
+    const end = endOfDayInZone(input.date, input.storeTimeZone);
     return this.deps.orderRepo.findByStoreAndPeriod(input.storeId, start, end);
   }
 }
diff --git a/src/domain/order/services/__tests__/list-orders-by-date-service.unit.test.ts b/src/domain/order/services/__tests__/list-orders-by-date-service.unit.test.ts
index 51b0c11..e7a3f90 100644
--- a/src/domain/order/services/__tests__/list-orders-by-date-service.unit.test.ts
+++ b/src/domain/order/services/__tests__/list-orders-by-date-service.unit.test.ts
@@ -20,3 +20,13 @@ describe('ListOrdersByDateService', () => {
+
+  it('should use the day boundaries of the store time zone', async () => {
+    await service.execute({ storeId: 's1', date: '2026-03-10', storeTimeZone: 'America/Sao_Paulo' });
+
+    expect(orderRepo.findByStoreAndPeriod).toHaveBeenCalledWith(
+      's1',
+      new Date('2026-03-10T03:00:00.000Z'),
+      new Date('2026-03-11T02:59:59.999Z'),
+    );
+  });
 });
diff --git a/src/infrastructure/external/shipping-quote-client.ts b/src/infrastructure/external/shipping-quote-client.ts
index 4f0a9d2..b81c6e7 100644
--- a/src/infrastructure/external/shipping-quote-client.ts
+++ b/src/infrastructure/external/shipping-quote-client.ts
@@ -8,7 +8,11 @@ export class ShippingQuoteClient {
   async getQuote(input: IShippingQuoteInput): Promise<IShippingQuote> {
-    const response = await this.deps.httpClient.post('/quotes', input, { timeoutMs: 30000 });
+    const response = await this.deps.httpClient.post('/quotes', input, {
+      timeoutMs: 3000,
+      retries: 2,
+      retryOn: [502, 503, 504],
+    });
     return this.toQuote(response.body);
   }
 }
```
