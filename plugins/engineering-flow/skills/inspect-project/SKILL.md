---
name: inspect-project
description: >-
  Reads a codebase and writes a project rule that records its real conventions,
  each tied to the files where it was observed. Use when onboarding an
  assistant to a repository that has no rule of its own, or when the user asks
  to extract, document or generate the conventions of a project.
argument-hint: "[path or area to focus on]"
allowed-tools: Read, Grep, Glob, Bash(git log *), Bash(git ls-files *)
metadata:
  autonomy: propose
---

# Inspect project

Record how this codebase actually works, so that generic defaults stop overriding it. Focus: $ARGUMENTS

House conventions belong in the project, generated from its code. They do not belong in a shared kit, where they would be wrong for every other project.

## Steps

1. **Map.** List the tree three levels deep. Read the manifest, the compiler and linter configuration, the CI workflow, and any existing `CLAUDE.md`, `AGENTS.md` or `.claude/rules/`. Do not repeat what those already say.
2. **Sweep, do not sample.** Reading five files finds five opinions. Search the whole tree and count each convention:
   - export style, file naming, folder per layer or per feature
   - how dependencies are wired (a container, factories, by hand)
   - base classes, decorators, error classes, the logger, the configuration module
   - test file suffixes, test helpers, how tests get a database
3. **Read deeply** the entry point, the composition root, one feature end to end (route to database), and its tests.
4. **Decide what is a convention.** A pattern is a convention when most of the code follows it. Record the count: "named exports: 212 of 220 files". Where the code is split, record both sides and which one newer files follow (`git log` dates help). Do not pick a winner silently.
5. **Write the rule** to `.claude/rules/<project-name>.md` using [the template](references/rule-template.md). Show it and stop. The user decides whether it is committed.

## What makes the rule worth loading

- **Evidence.** Every convention cites at least two real files. Code examples are copied from the repository, with their path. Never invented.
- **Only what differs.** Leave out anything a competent engineer would do anyway. The rule earns its tokens by recording what is specific here.
- **Exceptions.** Each convention says where it does not apply: legacy folders, generated code, a module being migrated.
- **How to add a feature.** The ordered list of files to create and where, taken from the most recent feature in the history.
- **No secrets, hostnames or account identifiers.** Describe the mechanism ("configuration is read in `src/config/env.ts`"), not the values.

## Report

After writing, summarise in five lines: the stack, the three conventions a generic assistant is most likely to violate, what was inconsistent, and what could not be determined from the code.
