# ADR 0008: One subagent, where isolation changes the outcome

- Status: accepted
- Date: 2026-12-25
- Amended by: [ADR 0009](0009-independent-readers.md), which adds a second subagent

## Context

The previous iteration had six "agents". None was a subagent: each was a folder of markdown that a skill told the model to read, after the line "You are the X agent". The work happened in the main conversation, with every tool available. The word "agent" bought nothing.

A real subagent has a cost: it starts with no knowledge of the conversation, and its report is a summary. It earns that cost in two situations: when the work produces a lot of output that should not fill the main context, and when the work should run under tighter limits than the main session.

## Decision

- One subagent: `k8s-troubleshooter`. Cluster diagnosis reads a lot (pod lists, events, logs) and must never change anything. It gets its own context, an explicit tool list and a turn limit. The `k8s-troubleshoot` skill runs in it with `context: fork`.
- Everything else is a skill. Reviews, refinement and query analysis need the conversation's context more than they need isolation.
- No role-play. The linter (SK09) rejects "You are a ..." openers. Skills give steps and the reasons for them.

## Consequences

- The read-only promise of the troubleshooter rests on three layers: its instructions, its tool list, and the cluster guard of [ADR 0003](0003-safety-in-hooks.md), which fires inside subagents too.
- Claude Code ignores `hooks`, `mcpServers` and `permissionMode` on an agent shipped by a plugin. The linter (AG04) rejects those fields, so that nobody relies on a control that does nothing.
- Adding a second subagent needs the same argument: what does isolation change?
