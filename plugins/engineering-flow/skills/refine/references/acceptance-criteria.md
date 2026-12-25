# Acceptance criteria

## Format

Behaviour: Given / When / Then, one scenario per rule.

```
Given a partner with a captured payment of 100.00
When they request a refund of 120.00
Then the request is rejected with "amount exceeds captured value"
And no refund is created
```

Infrastructure, migrations and chores: a checklist of verifiable facts.

```
- [ ] The index exists in production and the slow-query log shows the query using it.
- [ ] The rollback was rehearsed in staging.
```

## Each story covers

- The main path.
- Each business rule it implements, with the boundary values: exactly at the limit, one above, one below.
- Invalid input, and what the user sees.
- Permission: who can, who cannot, and what the second one gets.
- Not found, already done, and done twice (idempotency).
- What happens when a dependency fails or times out.
- For lists: empty, one page, more than one page, the maximum.
- What is observable afterwards: the record, the event, the log line or the metric.

## Quality bar

- Concrete values, not adjectives. "Responds in under 300 ms at p95 with 50 requests per second", not "is fast".
- One behaviour per scenario. A scenario with three Whens is three scenarios.
- Written in the words of the domain, with no implementation detail. A criterion survives a rewrite of the code.
- Testable by someone who did not write the story.

## Smells

- "Works as expected", "handles errors gracefully": nothing to test.
- A criterion that describes a screen pixel by pixel: that is a design, not a behaviour.
- Criteria that only restate the title of the story.
