# Pull request template

Use this when the repository has no template of its own. Delete a section that does not apply instead of writing "N/A" in it.

```markdown
## Why

<The problem or the need, in two or three sentences. Link the issue: Fixes #123>

## What changes

<Behaviour before and after. What a user, an operator or a caller will notice.>

## Type

- [ ] Fix
- [ ] Feature
- [ ] Refactor, no behaviour change
- [ ] Breaking change to an API, an event or stored data
- [ ] Documentation or tooling

## How it was tested

Ran:
- `<command>` → <result>

Not run:
- <what, and why>

To check by hand:
1. <step>
2. <expected result>

## Risk and rollback

<What could go wrong, who would notice, and how to undo it. Required when the change touches data, money, authentication or a public contract.>

## Notes for the reviewer

<Where to start reading. What is deliberately out of scope. Decisions you want challenged.>
```

## Filling it in

| Section | Rule |
|---|---|
| Why | The reason, not a restatement of the title. |
| What changes | Behaviour, not files. |
| How it was tested | Commands that were really run, with their results. An unchecked claim here costs a reviewer's trust for every later pull request. |
| Risk and rollback | A migration states whether it is backward compatible with the version now running. |
| Notes for the reviewer | Screenshots or logs when behaviour is visual or operational. |
