# Rule template

Copy the structure. Delete a section rather than fill it with generic advice.

````markdown
---
paths:
  - "<glob that matches this project's source, for example src/**/*.ts>"
---

# <Project> conventions

> **Why this exists:** <one or two sentences: what a generic assistant gets wrong here, and what that costs>

## Stack

<Runtime, framework, database driver or ODM, messaging, test runner. Versions only when they constrain the code.>

## Structure

```
<the real tree, two levels, with a comment per folder>
```

## Conventions

### <Name of the convention>

<The rule in one sentence.> Observed in <n> of <m> files.

```ts
// <path/to/real/file.ts>
<short excerpt copied from the repository>
```

Also in: `<second/file.ts>`.
**Does not apply to:** <legacy folder, generated code, ...>

## How to add a feature

1. <file to create, where, named how>
2. ...

## Common mistakes here

- <what a newcomer or a generic assistant does> → <what this project does instead>

## Inconsistent today

- <convention A in old code, convention B in new code. Follow B for new files. Do not migrate A unasked.>

## Exceptions

- <where the rule as a whole does not apply>
````

## Checks before saving

- [ ] `paths` matches real files. Run a glob to confirm.
- [ ] Every convention has a count and two file paths.
- [ ] Every example was copied, not written.
- [ ] Nothing identifies an environment: no hostnames, account ids, tokens or internal URLs.
- [ ] Under about 250 lines. Past that, split by area with a narrower `paths`.
- [ ] The rule does not share its exact `paths` with another rule. Two rules on one glob load together and end up contradicting each other.
