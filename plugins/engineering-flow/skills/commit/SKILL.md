---
name: commit
description: >-
  Writes a Conventional Commits message from the staged diff and creates the
  commit. Use when the user asks to commit, to save changes to git, or for a
  commit message. Not for opening a pull request (use create-pr).
argument-hint: "[what the change is for, or an issue id]"
disable-model-invocation: true
allowed-tools: Bash(git status *), Bash(git diff *), Bash(git log *), Bash(git branch *)
metadata:
  autonomy: execute
---

# Commit

Commit what is staged, with a message a reviewer can trust. Context from the user: $ARGUMENTS

## Steps

1. **Read the change.** Run `git status --short` and `git diff --staged`. If nothing is staged, show the unstaged files and ask which to stage. Never `git add -A`: it sweeps in files nobody reviewed.
2. **Check the branch.** `git branch --show-current`. On a protected branch, create one first: `git switch -c <type>/<short-description>`. This plugin's hook denies the commit otherwise.
3. **One change per commit.** If the diff holds two unrelated changes, say so and propose the split. A commit that does two things cannot be reverted for one of them.
4. **Write the message** in the format below, from the diff, not from memory of the conversation.
5. **Commit**, then show `git log --oneline -1`.

## Message format

```
<type>(<scope>): <subject>

<body>

<footer>
```

- **type:** `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
- **scope:** optional; the module or layer touched.
- **subject:** imperative ("add", not "added"), lower case, no full stop, at most 72 characters.
- **body:** why the change exists and what it changes in behaviour. Skip it when the subject says it all. Never a file-by-file list: the diff already is one.
- **footer:** issue references (`Fixes #123`, `Refs PROJ-45`) and `BREAKING CHANGE: <what breaks and how to migrate>`.

A breaking change also takes `!` after the type or scope: `feat(api)!: ...`.

## Rules

- Describe only what the diff does. If a test was not run, do not write that it passes.
- No trailer crediting an assistant, unless the repository's own instructions ask for one. Authorship in history belongs to the person accountable for the change.
- Do not amend or rewrite a commit that was already pushed.
- Do not skip hooks (`--no-verify`). If a hook fails, show the failure and stop.
- If the diff adds a secret, stop and say where. Do not commit around it.
