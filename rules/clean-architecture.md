---
paths:
  - "**/src/**/*.ts"
---

# Clean architecture

> **Why this exists:** without layer boundaries, business rules leak into controllers and repositories. The code becomes hard to test and welded to its framework. This keeps the domain free of both.

## Layers

Three layers, dependencies pointing inward: **Infrastructure → Application → Domain**. An inner layer never imports from an outer one. The domain imports no framework.

## Domain

- **Entities** carry behaviour, not only data. Private constructor plus a static `create()` that enforces invariants.
- **Value objects** are immutable and compared by value (`Email`, `Money`). Use one when the concept has validation or behaviour.
- **Repository interfaces** are declared here and implemented in infrastructure.

## Application

- One use case per class, one public `execute()`.
- A use case orchestrates: check preconditions, call the domain, persist, publish, return. It holds no business rule.
- DTOs cross the boundary. Entities do not.

```typescript
class CreateOrderService {
  constructor(private readonly deps: { orderRepo: IOrderRepository; storeRepo: IStoreRepository }) {}

  async execute(input: ICreateOrderInput): Promise<Order> {
    const store = await this.deps.storeRepo.findById(input.storeId);
    if (!store) {
      throw new NotFoundError('Store not found');
    }
    const order = Order.create(input, store); // the rule lives in the entity
    await this.deps.orderRepo.save(order);
    return order;
  }
}
```

## Infrastructure

- Implements the interfaces the inner layers declare.
- Maps between persistence and domain (`toDomain()`, `toPersistence()`). A repository returns domain objects, never driver documents.
- Framework and driver code lives here and only here.

## Patterns, and when they earn their place

- **Repository:** always, for data access.
- **Factory (`static create()`):** when creation validates or assembles.
- **Strategy:** when algorithms are interchangeable (payment method, notification channel, pricing rule).
- **Specification:** when a business rule is composed and reused.

## Smells

- **Anemic model:** entities are bags of getters and all logic sits in services.
- **God class:** one class, many reasons to change.
- **Shotgun surgery:** one change, many files.
- **Primitive obsession:** a `string` standing in for an email or an amount.

## Exceptions

- Plain CRUD with no business rule does not need three layers. Controller → repository is fine.
- Do not wrap simple ids or flags in value objects.
- In a codebase that follows another structure, follow that structure. Do not refactor toward this one unless asked.
