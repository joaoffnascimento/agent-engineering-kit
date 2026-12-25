---
name: create-pr
description: >-
  Pushes the current branch and opens a draft pull request with a title and a
  description built from the actual diff. Use when the user asks to open,
  create or draft a pull request. Not for committing (use commit) or for
  reviewing a change (use code-review).
argument-hint: "[issue id or extra context]"
disable-model-invocation: true
allowed-tools: Read, Glob, Bash(git status *), Bash(git diff *), Bash(git log *), Bash(git branch *), Bash(git merge-base *), Bash(gh pr view *), Bash(gh repo view *)
metadata:
  autonomy: execute
---

# Create pull request

Open a pull request a reviewer can finish in one sitting. Context from the user: $ARGUMENTS

## Steps

1. **Find the base.** `gh repo view --json defaultBranchRef -q .defaultBranchRef.name`. Stop if the current branch is the base, or if `gh pr view` shows a pull request already open for this branch: update that one instead.
2. **Read what will be reviewed.** `git log <base>..HEAD --oneline` and `git diff <base>...HEAD --stat`, then the diff itself. Uncommitted work is not part of the pull request: say so if `git status --short` shows any.
3. **Check the size.** Count changed lines, leaving out lockfiles and generated files. Over 500, stop and propose a split (below) before opening anything. Go on only if the user says to, and state the reason in the description.
4. **Check the scope.** One purpose per pull request. A refactor mixed into a feature, or formatting mixed into a fix, goes in its own pull request.
5. **Write** the title and the description. Use the repository's template when one exists (`.github/PULL_REQUEST_TEMPLATE.md`, or a file under `.github/PULL_REQUEST_TEMPLATE/`); otherwise use [the bundled template](references/pr-template.md).
6. **Show** the title and the description. Then push and open as a draft: `git push -u origin HEAD`, then `gh pr create --draft --base <base> --title "..." --body-file <file>`.
7. **Report** the URL. Do not mark it ready, request reviewers or merge: those are the author's calls.

## Title

`type(scope): summary`, imperative, at most 72 characters, specific: "fix(orders): keep the time zone when listing by date", not "fix date bug".

## Description

- Lead with why the change exists, then what it changes in behaviour.
- **How it was tested** lists only what was actually run, with the command. Anything not run is listed as not run. Do not invent test evidence.
- Name the risk and how to roll back when the change touches data, money, authentication or a public contract.
- No file-by-file tour. The diff is one.

## Splitting a large change

- By vertical slice first: the smallest end-to-end behaviour, then the next.
- Refactors that make the change easy go first, alone, with no behaviour change.
- A risky path ships behind a flag: setup, then logic behind the flag, then activation.
- Generated code, lockfiles and renames go in their own pull request, so a reviewer can skip them knowingly.
