# ADR 0004: A person starts any skill that has side effects

- Status: accepted
- Date: 2026-12-25

## Context

A skill can be loaded by the model on its own judgement, or started by a person with a slash command. For a skill that only reads, the first is a convenience. For one that commits, pushes or changes a cluster, it means the model decides when to act on the world.

## Decision

Every skill declares one autonomy level in `metadata.autonomy`:

| Level | Means | Who starts it |
|---|---|---|
| `read` | Inspects and reports. Changes nothing. | A person or the model |
| `propose` | Writes a plan or a draft and stops. Anything outside the conversation waits for approval. | A person or the model |
| `execute` | Changes something outside the conversation: a commit, a pull request, a cluster. | A person only: `disable-model-invocation: true` |

The linter (SK08) rejects a skill with no level, and an `execute` skill that the model could start.

## Consequences

- The table of skills in [the inventory](../inventory.md) doubles as a statement of how far each one may go.
- `execute` skills still stop before the irreversible step: `create-pr` opens a draft and never merges, `k8s-change` asks after the dry-run. The hooks of [ADR 0003](0003-safety-in-hooks.md) back both.
- The level is a declaration. A skill marked `read` whose steps write would pass the linter. Catching that is a job for review and for the `skill-audit` skill.
