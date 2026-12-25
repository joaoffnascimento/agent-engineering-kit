# Node.js and TypeScript

Check these when the change touches service code. Report only what the diff introduces or makes worse. Where the project has its own rule, the project's rule wins.

## Structure

- Controllers handle HTTP and nothing else. Business rules live in services or the domain. Data access lives in repositories.
- Dependencies arrive through the constructor, typed by interface. `new` inside a class (other than for a DTO or an error) hides a dependency from tests.
- Input is validated at the boundary (body, query, params) with a schema, before any use.

## Types

- A new `any`, a non-null assertion (`!`) or a cast (`as X`) each needs a reason. Most hide a real case the code does not handle.
- `catch (e) {}` and `catch { return null }` are findings, unless a comment says why the error is expected.

## Async

- `await` inside a loop over independent items: N round trips where one batch or `Promise.all` would do.
- A promise that is neither awaited nor returned: an unhandled rejection, and a caller that reports success too early.
- `Promise.all` over an unbounded list: no backpressure.

## HTTP

- A new public endpoint has authentication, authorisation on the resource (not only on the route), a rate limit, and pagination with a maximum.
- Routes are plural nouns in kebab-case, with no verb in the path. Ids go in the path, filters in the query.
- Error responses do not leak stack traces, queries or internal identifiers.

## Configuration and logs

- `process.env` is read in one configuration module and nowhere else.
- Logs are structured and carry a correlation id. No `console.log`. No secrets, tokens or personal data in a log line.
- The correlation id is propagated to outgoing HTTP calls and to messages.

## Money, time, identifiers

- Money as integers in the minor unit, or a decimal type. Never floating point.
- Dates stored in UTC. The time zone is applied at the edge.
- Database ids are converted to strings at the repository boundary.

## Performance, only when it is real

- Synchronous CPU work or a synchronous file call on a request path blocks every other request.
- A large payload loaded whole into memory where a stream would do.
- `Array.find` inside a loop over a large list: use a `Map`.
