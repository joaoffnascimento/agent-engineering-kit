# Tests

## What is missing

- Changed behaviour with no test that would fail without the change.
- A fixed bug with no regression test.
- Only the happy path: nothing for invalid input, a missing permission, not found, or a dependency that fails.

## What is misleading

- A test that asserts the mock was called, and nothing about the result.
- A test that re-implements the logic it tests, so both are wrong together.
- A test that still passes when the code under test is deleted. Check what the assertion really depends on.
- A snapshot of a large object: it approves anything.
- Shared mutable state between tests. Tests that depend on order. Real time or randomness with no control.

## Integration tests

- Go through the public interface (HTTP, the consumer entry point) against a real or in-memory database, not against mocks of the repository.
- The name says the route, the condition and the expected status: `GET /orders/:id returns 404 when the order belongs to another store`.
- Each test creates its own data and cleans up. No reliance on leftovers.
- A mock set for one test is scoped to that test, so it cannot leak into the next.

## Do not ask for

- Tests of private methods, getters or framework behaviour.
- A coverage number as a goal. Ask for the missing case by name instead.

## When the change has no tests at all

Say which behaviour is unprotected and what the smallest useful test would be. "Add tests" is not a finding anyone can act on.
