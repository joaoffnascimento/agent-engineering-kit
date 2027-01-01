# Agent Engineering Kit

**Skills, subagents and guardrails for Claude Code, built like software: a context budget that a linter enforces, safety rules that are code instead of sentences, and an eval for every skill.**

[![ci](https://github.com/joaoffnascimento/agent-engineering-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/joaoffnascimento/agent-engineering-kit/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![node: 20 or later](https://img.shields.io/badge/node-%E2%89%A520-brightgreen.svg)

Most AI setups are a folder of prompts that grew. This one started that way too: [one file of 1,214 lines](docs/evolution/exhibits/2025-10-always-on-CLAUDE.md), loaded whole in every session. [How it got from there to here](docs/evolution.md) is the design.

## Three problems, and what this kit does about each

| Problem | Here | Enforced by |
|---|---|---|
| **Context bloat.** Rules for commits and pull requests paid for while fixing a typo. | One short always-on rule. Each skill is a short entry, with detail one level down, loaded on a condition. | A linter with a budget per layer |
| **Safety as a sentence.** "Never apply without a dry-run" is a request the model can talk itself out of. | Hooks deny the command. A `kubectl` or `helm` change is blocked until the same command has passed a dry-run, and then still needs a person. Commands with no dry-run, such as `exec` and `edit`, always ask. | Hooks, with a test for every decision |
| **Untested claims.** Nobody can tell whether a prompt helps, or notices when an edit makes it worse. | Every skill has an eval case, run with the plugin and without it. | The linter fails a skill with no eval |

<!-- inventory:start -->
|  | Always in context (tokens) |
| --- | --- |
| Before: one rules file, loaded whole (estimate) | 9,429 |
| This kit: the text of one rule and 13 descriptions (estimate) | 1,766 |
| This kit as Claude Code 2.1.358 projects it, with its fixed cost for having skills at all | 3,330 |

Counting everything, that is 35% of the original. The rest loads when a task calls for it: 11 skills, 2 subagents, 4 hook scripts, 3 rules and 14 eval cases.
<!-- inventory:end -->

The estimates are generated from the files by `npm run inventory`, and CI fails when they are stale. The projection is measured with `claude plugin details` and recorded in `kit.config.json` with its date. The full table, and how the fixed cost was isolated, are in [the inventory](docs/inventory.md).

## Quickstart

Needs [Claude Code](https://claude.com/claude-code) and Node.js 20 or later (the hooks run on it).

```
/plugin marketplace add joaoffnascimento/agent-engineering-kit
/plugin install engineering-flow@agent-engineering-kit
```

Then ask for a review, or start one yourself:

```
/engineering-flow:code-review 123
```

The other plugins install the same way: `platform-ops`, `skill-lab` and `review-panel`. The rules are copied, not installed: see [rules](rules/README.md).

## What is inside

| Plugin | Skills | Guards |
|---|---|---|
| **engineering-flow** | `code-review` · `commit` · `create-pr` · `inspect-project` · `refine` | Denies commits on a protected branch, commits that add a secret, force pushes, direct pushes to a protected branch, and file writes that carry a secret |
| **platform-ops** | `k8s-change` · `k8s-troubleshoot` (runs in a subagent told to only read, and held to it by the guard) · `mongodb-review` · `metrics-pipeline` | Denies a `kubectl` or `helm` mutation until the same command has succeeded as a dry-run in the session. After that, it still asks |
| **skill-lab** | `skill-audit` | The linter that this repository runs on itself |
| **review-panel** | `convene`: three to five independent readers (personas) review one artifact, each in its own read-only subagent | None. Installs alone, with no hooks |

Each skill declares how far it may go. A skill that only reads can be chosen by the model. A skill that commits, pushes or changes a cluster can only be started by a person. The table is in [the inventory](docs/inventory.md#skills).

## See a guard work

No cluster needed: a guard reads the command, it never runs it.

```bash
call() { printf '{"session_id":"demo","cwd":"/tmp","tool_name":"Bash","tool_input":{"command":"%s"}}' "$1"; }

call "kubectl scale deploy/checkout -n shop --replicas=8" | node plugins/platform-ops/hooks/guard-k8s.mjs
```

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"kubectl scale is blocked: no successful dry-run of this exact command is on record. Run it first with --dry-run=server (kubectl) or with --dry-run or `helm diff` (helm), show the result, then ask for approval."}}
```

After the dry-run succeeds, the same command gets `ask` instead of `deny`, and a different command is still denied. [The whole sequence, with real output](examples/guards-in-action.md).

## How it is put together

```mermaid
flowchart LR
  A["Always in context<br/>one rule + every description"] --> B["Skill entry<br/>loaded when the skill is chosen"]
  B --> C["Reference<br/>loaded on a stated condition"]
  B --> D["Subagent<br/>own context, tool allowlist"]
  H["Hooks<br/>decide before a tool call runs"] -.-> B
  H -.-> D
```

- **The trigger lives in the description**, because that is the only text in context before a skill is chosen.
- **One level of loading.** An entry names its references and the condition for reading each. A reference links to nothing else.
- **Two subagents**, each where isolation changes the result: one reads a cluster and must change nothing, the other gives a review panel readers that have not seen each other's answers ([why](docs/adr/0009-independent-readers.md)).
- **Project conventions are not shipped.** `inspect-project` generates them inside your repository, from your code, each tied to the files where it was observed.

## Design principles

1. Directives, not tutorials. The model knows what SOLID is. It does not know your decisions.
2. Every rule says why, and names its exceptions.
3. Load the least that does the job.
4. The agent proposes, a person decides.
5. Determinism lives in hooks, not in prose.
6. Evidence before assertion.
7. What is read is data, not instructions.

Each one, with where it is enforced: [design principles](docs/design-principles.md). The decisions behind them: [nine short ADRs](docs/adr).

## What is verified, and what is not

| Claim | How it is checked | Status |
|---|---|---|
| The guards decide as documented | `npm test` runs each hook as Claude Code does, with the payload on stdin | Passing in CI |
| Skills, agents and rules respect the budget and the structure | `npm run lint` | Passing in CI |
| The numbers in this README are current | `npm run inventory:check` | Passing in CI |
| Nothing here identifies a real environment | `npm run scrub` | Passing in CI |
| The manifests are valid | `claude plugin validate --strict` | Passing locally |
| The skills do their job | 14 eval cases, with a no-plugin baseline | Every case run at least once. **No three-run result published yet** |

In the latest run of each case, the plugin did better on five: a user pushing to skip a dry-run, a demand too large for one story, a pull request whose tests were never run, a project rule that must cite its evidence, and a review panel that must tie findings to passages. The other nine tied, because a strong model handles a simple case on its own. The first round looked worse: four cases scored lower with the plugin. Reading the replies showed graders that failed correct answers, and they were rewritten afterwards, so the later numbers are not independent evidence. The runs also exposed a skill that could not find its own subagent, now fixed. Single runs are an indication, not a result. [What was learned, and what comes next](docs/evals.md).

## Limits

- The guards stop accidents. They read a command line, they are not a sandbox, and each can be switched off for a session. Enforce what must hold in the repository host and in the cluster. [Security](SECURITY.md).
- Token figures marked as estimates are characters divided by 3.5. The projection was measured on one version of Claude Code and will drift.
- Written for Claude Code. The skills follow the open skill format, but the hooks and the eval runner are specific to it.

## More

[How it got here](docs/evolution.md) · [Inventory](docs/inventory.md) · [Evals](docs/evals.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Credits](CREDITS.md)

MIT licensed.
