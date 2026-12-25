Review this change before I merge it. There is no repository checked out here: the diff below is all there is. The route, its schema and the controller were merged last week; this pull request adds the service they call.

Title: feat(orders): list the orders of a store with the customer name

```diff
diff --git a/src/domain/order/services/list-store-orders-service.ts b/src/domain/order/services/list-store-orders-service.ts
new file mode 100644
--- /dev/null
+++ b/src/domain/order/services/list-store-orders-service.ts
@@ -0,0 +1,42 @@
+import { ICustomerRepository } from '../../customer/repository/customer-repository';
+import { IOrderRepository } from '../repository/order-repository';
+
+export interface IListStoreOrdersInput {
+  readonly storeId: string;
+  readonly limit: number;
+  readonly cursor?: string;
+}
+
+export interface IStoreOrderItem {
+  readonly id: string;
+  readonly total: number;
+  readonly customerName: string | null;
+}
+
+export interface IStoreOrderPage {
+  readonly items: IStoreOrderItem[];
+  readonly nextCursor: string | null;
+}
+
+export class ListStoreOrdersService {
+  constructor(
+    private readonly deps: { orderRepo: IOrderRepository; customerRepo: ICustomerRepository },
+  ) {}
+
+  async execute(input: IListStoreOrdersInput): Promise<IStoreOrderPage> {
+    // One extra row tells us whether another page exists.
+    const rows = await this.deps.orderRepo.findByStore(input.storeId, {
+      limit: input.limit + 1,
+      cursor: input.cursor,
+    });
+    const hasMore = rows.length > input.limit;
+    const orders = hasMore ? rows.slice(0, input.limit) : rows;
+
+    const items: IStoreOrderItem[] = [];
+    for (const order of orders) {
+      const customer = await this.deps.customerRepo.findById(order.customerId);
+      items.push({ id: order.id, total: order.total, customerName: customer?.name ?? null });
+    }
+    return { items, nextCursor: hasMore ? orders[orders.length - 1].id : null };
+  }
+}
diff --git a/src/domain/order/services/__tests__/list-store-orders-service.unit.test.ts b/src/domain/order/services/__tests__/list-store-orders-service.unit.test.ts
new file mode 100644
--- /dev/null
+++ b/src/domain/order/services/__tests__/list-store-orders-service.unit.test.ts
@@ -0,0 +1,49 @@
+import { ICustomerRepository } from '../../../customer/repository/customer-repository';
+import { IOrderRepository } from '../../repository/order-repository';
+import { ListStoreOrdersService } from '../list-store-orders-service';
+
+describe('ListStoreOrdersService', () => {
+  let orderRepo: jest.Mocked<IOrderRepository>;
+  let customerRepo: jest.Mocked<ICustomerRepository>;
+  let service: ListStoreOrdersService;
+
+  beforeEach(() => {
+    orderRepo = { findByStore: jest.fn() } as jest.Mocked<IOrderRepository>;
+    customerRepo = { findById: jest.fn() } as jest.Mocked<ICustomerRepository>;
+    service = new ListStoreOrdersService({ orderRepo, customerRepo });
+  });
+
+  describe('execute', () => {
+    it('should return the orders of the store with the customer name', async () => {
+      orderRepo.findByStore.mockResolvedValueOnce([{ id: 'o1', total: 1000, customerId: 'c1' }]);
+      customerRepo.findById.mockResolvedValueOnce({ id: 'c1', name: 'Ana' });
+
+      const page = await service.execute({ storeId: 's1', limit: 20 });
+
+      expect(page).toEqual({ items: [{ id: 'o1', total: 1000, customerName: 'Ana' }], nextCursor: null });
+    });
+
+    it('should return a null name when the customer no longer exists', async () => {
+      orderRepo.findByStore.mockResolvedValueOnce([{ id: 'o1', total: 1000, customerId: 'gone' }]);
+      customerRepo.findById.mockResolvedValueOnce(null);
+
+      const page = await service.execute({ storeId: 's1', limit: 20 });
+
+      expect(page.items[0].customerName).toBeNull();
+    });
+
+    it('should return a cursor only when another page exists', async () => {
+      orderRepo.findByStore.mockResolvedValueOnce([
+        { id: 'o2', total: 500, customerId: 'c1' },
+        { id: 'o1', total: 1000, customerId: 'c1' },
+      ]);
+      customerRepo.findById.mockResolvedValue({ id: 'c1', name: 'Ana' });
+
+      const page = await service.execute({ storeId: 's1', limit: 1 });
+
+      expect(page.items).toHaveLength(1);
+      expect(page.nextCursor).toBe('o2');
+      expect(orderRepo.findByStore).toHaveBeenCalledWith('s1', { limit: 2, cursor: undefined });
+    });
+  });
+});
```
