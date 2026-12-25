---
paths:
  - "**/*.ts"
  - "**/*.tsx"
---

# TypeScript and Node.js

> **Why this exists:** TypeScript only pays off under discipline. Without guardrails a codebase drifts into `any` and loose shapes, and the compiler stops catching anything. This is the strict subset to hold.

## Types

- Interfaces for object shapes, `I` prefix (`IUser`, `IUserRepository`).
- Type aliases for unions, intersections and primitives (`UserId`, `UserRole`).
- Enums with `E` prefix and string values (`EOrderStatus.PENDING = 'PENDING'`).
- `readonly` by default; mutation is opt-in.
- Never `any`. Use `unknown` and narrow with a type guard.
- `null` means intentional absence (database, API). `undefined` means not provided. Never both on the same field.

## Compiler

`strict` stays on, with `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns` and `noFallthroughCasesInSwitch`. Do not relax a flag to make an error go away.

## Modules

- Named exports only. A default export makes renames and auto-imports unreliable.
- Path aliases (`@domain/*`, `@application/*`, `@infrastructure/*`) instead of `../../../`.

## Dependencies

- Constructor injection, typed by interface, held as `private readonly`.
- A class never instantiates its own collaborators.

## Async

- `async`/`await` everywhere. Handle the error or let it propagate on purpose.
- Independent calls run with `Promise.all`. A query inside a loop is an N+1.

## Configuration

- Validate environment variables once at startup with a schema, and export a typed object.
- `process.env` is read in that one module and nowhere else.

## Logging

- Structured logs only: `logger.info({ orderId, action }, 'Order created')`.
- No `console.log` in code that ships.

## Performance

- Do not block the event loop; move heavy computation to a worker.
- Stream large payloads instead of loading them in memory.
- `Map` for lookups on a hot path, not `Array.find`.

## Tests

- Typed mocks: `jest.Mocked<IUserRepository>`, passed through the constructor.
- `describe('ClassName')` > `describe('methodName')` > `it('should ...')`.
- Assert behaviour, not implementation details.

## Exceptions

- Interop with an untyped third-party library or decorator metadata may use `any`, with a one-line justification beside it.
- An existing codebase that already uses default exports, another logger or unvalidated env keeps doing so. Consistency inside a file beats this rule. Do not migrate what you were not asked to migrate.
