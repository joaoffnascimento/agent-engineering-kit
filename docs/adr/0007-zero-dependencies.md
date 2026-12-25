# ADR 0007: No runtime dependencies

- Status: accepted
- Date: 2026-12-25

## Context

A hook runs on every matching tool call, on machines this repository does not control. A dependency there is an install step that can fail, a supply-chain risk in the one place meant to reduce risk, and a start-up cost paid on each call.

## Decision

Hooks, the linter, the scripts and the tests use Node.js 20 or later and its standard library only: `node:test` for tests, no package to install, no build step. Types are checked through JSDoc and `// @ts-check`.

## Consequences

- `git clone` and `npm test` work with nothing in between.
- The repository carries two small readers of its own, each with stated limits:
  - a frontmatter reader for the YAML subset that skill files use, which reports anything else as an error instead of guessing;
  - a shell command reader for the guards, which is not a shell (see [ADR 0003](0003-safety-in-hooks.md)).
- Two files of the hook library are duplicated across the two plugins that use them, because each plugin is installed on its own. A test fails when the copies differ.
- Node.js is required on the machine. That is a fair assumption for the audience of these plugins, and the README says so.
