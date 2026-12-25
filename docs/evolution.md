# How this kit got here

Three iterations came before this one. Each fixed the main problem of the one before and brought a problem of its own. They are worth writing down, because the fixes are the design of this kit.

| | When | Shape | What it got right | What broke |
|---|---|---|---|---|
| 1 | Oct 2025 | One `CLAUDE.md`, 1,214 lines | Standards were written down at all | Everything loaded, always |
| 2 | Feb 2026 | Path-scoped rules | Rules loaded only for matching files | Rules on the same glob contradicted each other |
| 3 | Mar 2026 | Skills that pointed at folders of modules | Detail moved out of the always-on context | Nobody ran it end to end |
| 4 | Dec 2026 | This kit | | |

## 1. One file, always on

The [first version](evolution/exhibits/2025-10-always-on-CLAUDE.md) put architecture, naming, testing, commit format and pull request policy in one file. It is kept in this repository as an exhibit.

- **Cost.** About 9,400 tokens in every session (estimate: characters divided by 3.5). The pull request size table was paid for while fixing a typo.
- **Contradiction.** Its own layer rule let the application layer call infrastructure, against the dependency rule it claimed to enforce. Its controller example swallowed every error into a 500.
- **Tutorial, not decisions.** Most of it restated what a model already knows. The few lines that recorded a real preference were buried.

## 2. Rules by path

The second version split the file into rules that load by glob. The always-on part fell to under a thousand tokens.

- **Colliding globs.** Three rules matched `**/src/**/*.ts`. They loaded together and gave opposite instructions (one ODM against another driver, named against default exports, two test file suffixes). The tie was broken in prose: "this rule wins".
- **One codebase's habits in generic rules.** Conventions that were true in one repository were written as if they were true everywhere, with "except in project X" clauses to patch the difference.

## 3. Skills and modules

The third version added skills. Each was a short entry that told the model to read an "agent" folder with half a dozen modules.

- **A skill that never loaded.** Its frontmatter was wrapped in a code fence, so the file was a plain document.
- **Paths that worked in one place.** Ten skills pointed at a path relative to one project. Installed anywhere else, the instruction could not be followed.
- **Agents that were not agents.** They were folders of markdown, read into the main conversation after "You are the X agent". No separate context, no tool limits.
- **A hundred thousand tokens of modules**, much of it textbook material.
- **Safety in prose only.** "Never apply without a dry-run" was a sentence. Nothing stopped the command.
- **No evals.** Nothing would have failed if a skill got worse.
- **Drift.** The repository stopped matching what was actually installed. Most skills differed.

## 4. What changed

| Problem | Answer here | Enforced by |
|---|---|---|
| Context paid for and not used | A budget per layer, and one level of loading | Linter (SK04, SK06, RU01), [ADR 0001](adr/0001-context-budget.md) |
| Skills that trigger badly | The trigger lives in the description | Linter (SK03), [ADR 0002](adr/0002-trigger-in-description.md) |
| Safety as a sentence | Hooks deny the command | Hooks and their tests, [ADR 0003](adr/0003-safety-in-hooks.md) |
| Side effects started by the model | A person starts any skill that executes | Linter (SK08), [ADR 0004](adr/0004-people-start-side-effects.md) |
| Untested claims | An eval case per skill, with a no-plugin baseline | Linter (SK10), [ADR 0005](adr/0005-evals.md) |
| One codebase's habits in generic rules | Project rules are generated in the project | `inspect-project`, scrub check, [ADR 0006](adr/0006-no-environment-data.md) |
| Broken paths and silent non-loading | Structural lint on every skill | Linter (SK01, SK05, SK07) |
| Role-play agents | One real subagent, where isolation matters | Linter (SK09, AG02), [ADR 0008](adr/0008-one-subagent.md) |
| Colliding rules | No two rules on the same glob | Linter (RU04) |
| Drift | The inventory is generated, and CI fails when it is stale | `npm run inventory:check` |

The numbers are in [the inventory](inventory.md), which a script regenerates from the files.
