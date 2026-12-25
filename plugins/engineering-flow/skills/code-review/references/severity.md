# Severity

| Level | Meaning | Examples |
|---|---|---|
| **Blocker** | Would cause a wrong result, a security hole, data loss or a broken contract. Fix before merge. | Query built from raw input. Unbounded query on a table that grows. Money in floating point. Missing authorisation check on a resource. Migration that locks a large table. Secret in code. |
| **Major** | Will hurt soon. Fix in this change unless there is a stated reason not to. | Swallowed error. Changed behaviour with no test. N+1 on a hot path. Consumer that is not idempotent. |
| **Minor** | An improvement with a clear benefit. | Duplication, a misleading name, an obsolete comment. |
| **Nit** | Taste. Optional. | Import order, wording. Batch them in one line, or leave them out. |

## Calibrating

- Severity follows impact times likelihood, not how strongly you feel about it.
- Raise one level when the code touches money, authentication, personal data or a public API.
- Lower one level when the path is behind a flag that is off, or is test-only code.
- The same defect in ten places is one finding with ten locations.
- A defect that was already there, and that the change did not make worse, goes under "Should fix" labelled pre-existing. It never blocks this change.

## Verdict

| Verdict | When |
|---|---|
| Blocked | At least one blocker. |
| Approve with comments | No blocker; at least one major or minor finding. |
| Approve | Nothing above a nit. Approving means you would take responsibility for this code. |

## A finding needs

1. A location: file and line.
2. A trigger: the input, the state or the sequence that makes it fail.
3. A consequence: what the user, the data or the system suffers.
4. A fix, or the question that must be answered to choose one.

Without a trigger it is a question. Ask it as one.
