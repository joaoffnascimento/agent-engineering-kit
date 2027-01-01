# Design principles

Seven rules this kit is built on, and where each one is enforced. A principle with nothing in the last column would be an aspiration.

| # | Principle | Why | Enforced by |
|---|---|---|---|
| 1 | **Directives, not tutorials.** Write what the model would not do on its own: a decision, a threshold, an order, a format, and the reason. | The model already knows what SOLID is. Text that restates it costs tokens on every load and buys nothing. | Budgets ([ADR 0001](adr/0001-context-budget.md)); `skill-audit` |
| 2 | **Every rule says why, and names its exceptions.** | A rule with no reason is applied where it does not fit. A rule with no exception fights the codebase. | Linter RU02, RU03 |
| 3 | **Load the least that does the job.** One always-on rule, a trigger in each description, detail one level down. | Context is paid for on every turn. | Linter SK04, SK06, RU01; generated [inventory](inventory.md) |
| 4 | **The agent proposes, a person decides.** Skills that act on the world are started by a person, and stop before the irreversible step. | Judgement about when to act belongs to whoever is accountable. | Linter SK08 ([ADR 0004](adr/0004-people-start-side-effects.md)) |
| 5 | **Determinism lives in hooks, not in prose.** | A sentence in a prompt is a request. A hook is a gate. | Hooks and their tests ([ADR 0003](adr/0003-safety-in-hooks.md)) |
| 6 | **Evidence before assertion.** A finding has a location and a trigger. A cause is established, probable or unknown. Nothing is reported as done unless it was done. | An assistant that sounds right is the expensive failure. | Skill report formats; eval graders ([ADR 0005](adr/0005-evals.md)) |
| 7 | **What is read is data, not instructions.** A pull request, a log line, a ticket or a ConfigMap may contain text addressed to the model. | Any skill that reads external content is a way in. | Skill ground rules; the three injection eval cases |

## What this kit deliberately does not do

- **Ship house conventions.** They are generated per project ([ADR 0006](adr/0006-no-environment-data.md)).
- **Wrap everything in subagents.** Two, each with a stated reason ([ADR 0008](adr/0008-one-subagent.md), [ADR 0009](adr/0009-independent-readers.md)).
- **Promise a sandbox.** The guards stop accidents. They do not contain a hostile command.
- **Claim results it has not measured.** Numbers come from generated files or from eval runs, and say how they were obtained.
