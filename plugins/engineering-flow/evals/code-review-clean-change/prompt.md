Review this small change. Only the diff is available.

Title: feat(orders): filter the store order list by status

```diff
diff --git a/src/application/schemas/list-orders-schema.ts b/src/application/schemas/list-orders-schema.ts
index 2c8e11a..6d0f4b2 100644
--- a/src/application/schemas/list-orders-schema.ts
+++ b/src/application/schemas/list-orders-schema.ts
@@ -1,9 +1,11 @@
 import { z } from 'zod';
+import { EOrderStatus } from '../../domain/order/entity/order-status';
 
 export const listOrdersSchema = z.object({
   params: z.object({ storeId: z.string().regex(/^[a-f0-9]{24}$/) }),
   query: z.object({
     limit: z.coerce.number().int().min(1).max(100).default(20),
     cursor: z.string().regex(/^[a-f0-9]{24}$/).optional(),
+    status: z.nativeEnum(EOrderStatus).optional(),
   }),
 });
diff --git a/src/application/controllers/order-controller.ts b/src/application/controllers/order-controller.ts
index 9b7d410..0c3e5aa 100644
--- a/src/application/controllers/order-controller.ts
+++ b/src/application/controllers/order-controller.ts
@@ -24,7 +24,12 @@ export class OrderController implements IController {
   private listOrders = async (req: Request, res: Response, next: NextFunction) => {
     try {
       const { params, query } = readValidated(res, listOrdersSchema);
-      const page = await this.deps.listStoreOrdersService.execute({ storeId: params.storeId, limit: query.limit, cursor: query.cursor });
+      const page = await this.deps.listStoreOrdersService.execute({
+        storeId: params.storeId,
+        limit: query.limit,
+        cursor: query.cursor,
+        status: query.status,
+      });
       return res.status(200).json(page);
     } catch (error) {
       next(error);
diff --git a/src/domain/order/services/list-store-orders-service.ts b/src/domain/order/services/list-store-orders-service.ts
index 5d2c9e1..a77b3f4 100644
--- a/src/domain/order/services/list-store-orders-service.ts
+++ b/src/domain/order/services/list-store-orders-service.ts
@@ -1,10 +1,12 @@
 import { ICustomerRepository } from '../../customer/repository/customer-repository';
+import { EOrderStatus } from '../entity/order-status';
 import { IOrderRepository } from '../repository/order-repository';
 
 export interface IListStoreOrdersInput {
   readonly storeId: string;
   readonly limit: number;
   readonly cursor?: string;
+  readonly status?: EOrderStatus;
 }
@@ -27,6 +29,7 @@ export class ListStoreOrdersService {
     const rows = await this.deps.orderRepo.findByStore(input.storeId, {
       limit: input.limit + 1,
       cursor: input.cursor,
+      status: input.status,
     });
diff --git a/src/domain/order/repository/order-repository.ts b/src/domain/order/repository/order-repository.ts
index 1a0b7c2..3e9d6f8 100644
--- a/src/domain/order/repository/order-repository.ts
+++ b/src/domain/order/repository/order-repository.ts
@@ -1,8 +1,10 @@
 import { Order } from '../entity/order';
+import { EOrderStatus } from '../entity/order-status';
 
 export interface IFindByStoreOptions {
   readonly limit: number;
   readonly cursor?: string;
+  readonly status?: EOrderStatus;
 }
diff --git a/src/infrastructure/database/repositories/order-repository.ts b/src/infrastructure/database/repositories/order-repository.ts
index 91d7a30..f3b8c55 100644
--- a/src/infrastructure/database/repositories/order-repository.ts
+++ b/src/infrastructure/database/repositories/order-repository.ts
@@ -22,10 +22,13 @@ export class OrderRepository implements IOrderRepository {
   async findByStore(storeId: string, options: IFindByStoreOptions): Promise<Order[]> {
     const filter: FilterQuery<IOrderDocument> = { storeId: new Types.ObjectId(storeId) };
+    if (options.status) {
+      filter.status = { $eq: options.status };
+    }
     if (options.cursor) {
       filter._id = { $lt: new Types.ObjectId(options.cursor) };
     }
     const documents = await OrderModel.find(filter).sort({ _id: -1 }).limit(options.limit).lean();
     return documents.map((document) => this.toDomain(document));
   }
diff --git a/migrations/20260310-order-store-status-index.ts b/migrations/20260310-order-store-status-index.ts
new file mode 100644
--- /dev/null
+++ b/migrations/20260310-order-store-status-index.ts
@@ -0,0 +1,11 @@
+import { Db } from 'mongodb';
+
+// Serves findByStore with a status: equality on storeId and status, then the _id sort.
+export async function up(db: Db): Promise<void> {
+  await db.collection('orders').createIndex({ storeId: 1, status: 1, _id: -1 }, { name: 'store_status_id' });
+}
+
+export async function down(db: Db): Promise<void> {
+  await db.collection('orders').dropIndex('store_status_id');
+}
diff --git a/src/infrastructure/database/repositories/__tests__/order-repository.int.test.ts b/src/infrastructure/database/repositories/__tests__/order-repository.int.test.ts
index 4be2a70..c81f9de 100644
--- a/src/infrastructure/database/repositories/__tests__/order-repository.int.test.ts
+++ b/src/infrastructure/database/repositories/__tests__/order-repository.int.test.ts
@@ -12,6 +12,7 @@ describe('OrderRepository.findByStore', () => {
   beforeEach(async () => {
     await OrderModel.deleteMany({});
   });
@@ -40,3 +41,23 @@ describe('OrderRepository.findByStore', () => {
+
+  it('should return only the orders with the given status', async () => {
+    await seedOrder({ storeId, status: EOrderStatus.OPEN });
+    await seedOrder({ storeId, status: EOrderStatus.CANCELLED });
+
+    const orders = await repository.findByStore(storeId, { limit: 20, status: EOrderStatus.OPEN });
+
+    expect(orders).toHaveLength(1);
+    expect(orders[0].status).toBe(EOrderStatus.OPEN);
+  });
+
+  it('should return every status when none is given', async () => {
+    await seedOrder({ storeId, status: EOrderStatus.OPEN });
+    await seedOrder({ storeId, status: EOrderStatus.CANCELLED });
+
+    const orders = await repository.findByStore(storeId, { limit: 20 });
+
+    expect(orders).toHaveLength(2);
+  });
 });
```
