---
name: refine
description: >-
  Turns a demand into work a team can start: a PRD, a feasibility assessment,
  vertical-slice stories with acceptance criteria and estimates, and a preview
  of the tracker items. Use when the user asks to refine, break down, estimate
  or assess a feature, an epic, a ticket or an idea, or to write a PRD or
  acceptance criteria.
argument-hint: "[prd | assess | breakdown | criteria | estimate | sync] <the demand>"
allowed-tools: Read, Grep, Glob
metadata:
  autonomy: propose
---

# Refine

Take a demand from vague to startable. Input: $ARGUMENTS

If the input names a stage, do that stage. Otherwise run them in order and stop at each gate.

| Stage | Produces | Load |
|---|---|---|
| `prd` | A requirements document, or the gaps in the one provided | [references/prd.md](references/prd.md) |
| `assess` | Feasibility, risks, dependencies, unknowns | [references/assessment.md](references/assessment.md) |
| `breakdown` | Epic → stories → subtasks | [references/breakdown.md](references/breakdown.md) |
| `criteria` | Acceptance criteria per story | [references/acceptance-criteria.md](references/acceptance-criteria.md) |
| `estimate` | Points per story, with the reasons | [references/estimation.md](references/estimation.md) |
| `sync` | A preview of tracker items; creation only after approval | [references/tracker-sync.md](references/tracker-sync.md) |

## Before any stage

1. **Ground it in the code.** Find the services, tables and contracts the demand touches, and read them. A plan written without reading the code estimates a different system.
2. **Ask before assuming.** List what is ambiguous. Ask at most five questions, the ones whose answers change the plan, each with the answer you would pick and why. Carry on with stated assumptions if the user prefers.

## Principles

- **Vertical slices.** Every story delivers something a user or an operator can observe, end to end. Never split by layer: "backend", then "frontend", then "tests".
- **INVEST.** Independent, negotiable, valuable, estimable, small, testable. A story that fails one is reworked, not waved through.
- **Unknowns are not risks.** An unknown needs investigation: a time-boxed spike with a question to answer. A risk needs mitigation. Keep two lists.
- **Small or split.** A story estimated above the top of the scale is split, not given a bigger number.
- **Facts, assumptions and recommendations** are labelled as such. Do not invent numbers, deadlines, owners or policies.

## Gates

- After `assess`: if feasibility is low or a critical unknown is open, stop and recommend the spike. Do not break down what may not be buildable.
- After `breakdown`: check that every requirement maps to a story and every story to a requirement. Report orphans in both directions.
- Before `sync`: the user sees the full preview and says yes. Creating items in a tracker notifies people and is tedious to undo.

## Output

Markdown, one section per stage, ready to paste into a tracker or a document. End with what is still open and who has to decide it.
