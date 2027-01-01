# ADR 0001: A context budget, enforced by lint

- Status: accepted
- Date: 2026-12-25

## Context

Everything in the context window competes for the model's attention and is paid for on every turn. The earlier versions of this material grew without a limit: one always-on file of about 9,400 tokens, then a hundred thousand tokens of modules. Nothing pushed back.

## Decision

Three layers, each with a budget in characters, checked by the linter:

| Layer | Loaded | Budget |
|---|---|---|
| Always-on rule, plus the description of every skill and agent | Every session | 3,500 characters for the rule; 1,024 per description |
| Skill entry (`SKILL.md` body) | When the skill is chosen | 4,500 |
| Reference | When the entry says so | 6,500, and it links to no other file |

A scoped rule gets 5,000 and an agent 5,000. The numbers live in `kit.config.json`. Changing one is a reviewed diff, not a quiet drift.

## Consequences

- Writing to a budget forces a choice between a decision and a tutorial. The tutorial loses.
- A skill that needs more splits by condition: "load this reference only when the change touches a database".
- One level of loading keeps the worst-case cost of a skill easy to state: the entry plus the references it names.
- Characters are a proxy. Token figures marked as estimates are characters divided by 3.5, good for comparing two files and not for billing.
- The estimate counts the text this kit wrote. It misses what the harness adds: Claude Code pays a fixed cost of about 1,300 to 1,400 tokens once any skill is installed (1,430 on one day and 1,311 on another, on the same version). That was found by measuring with `claude plugin details`, after the estimate alone had put the always-on context at 17% of the original. With the fixed cost it is about a third. Both figures are in the inventory, and the measured ones are recorded in `kit.config.json` with their date and version.
- [The inventory](../inventory.md) is generated from the files, and CI fails when it is stale, so the numbers in the README cannot rot.
