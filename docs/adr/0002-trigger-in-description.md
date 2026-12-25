# ADR 0002: The trigger lives in the description

- Status: accepted
- Date: 2026-12-25

## Context

Before a skill is chosen, the model sees only its name and its description. The body is read after the choice is made. Earlier skills had a vague description ("MongoDB expert") and a "When to use" section in the body: the one text that could steer the choice was loaded too late to steer it.

## Decision

- The description says what the skill does and when to use it, in the third person, including the near-miss it is not for ("Not for diagnosing a failure: use k8s-troubleshoot").
- The body has no "When to use" section. It starts with what to do.
- Descriptions are written as a folded YAML block (`description: >-`). An unquoted one-line value is cut at ` #` and can break at `: `, silently.

## Consequences

- Descriptions are always in context, so they are counted in the always-on budget of [the inventory](../inventory.md).
- The linter (SK03) requires a trigger phrase and rejects the fragile YAML form. It cannot tell whether the trigger is the right one. That is a question for the `skill-audit` skill and for evals whose grader checks that the skill fired.
