# Breakdown

## Shape

**Epic** (an outcome) → **stories** (a user-visible slice each) → **subtasks** (the work inside a story).

## Slicing

Slice by behaviour, thinnest first:

1. The simplest complete path, even if it is rough or manual at the edges.
2. One variation at a time: another input, another rule, another role.
3. Hardening: limits, errors, observability, performance.

Ways to cut a large story: by workflow step, by business rule, by data variation, by happy path versus exceptions, by interface (API first, then screen), by operation (create, then edit, then delete).

A slice is wrong when it cannot be demonstrated alone, when it is named after a layer, or when it only "prepares" for another story.

## Story

```
As <role>, I want <capability>, so that <outcome>.
Requirements covered: FR-03, BR-02
Depends on: <story>, or none
```

## Subtasks

- One deliverable each, small enough to finish in a day or less.
- Named by what changes: "Add `status` filter to the orders query", not "Backend".
- Tests, migration, flag, documentation and observability are subtasks of the story they belong to. They are not a story of their own at the end.
- More than six subtasks suggests the story is two stories.

## Order and dependencies

- Mark the stories that can run in parallel and those that block others.
- Enabling work (a refactor, a migration) is its own story only when it ships alone without changing behaviour.
- A cross-team dependency is listed with an owner. A dependency with no owner is a risk: say so.

## Sizing check

- More than three to five days of work: split.
- Less than half a day: merge into a neighbour, or make it a subtask.

## Traceability

End with a table of requirement → stories. Report any requirement with no story and any story with no requirement.
