# PRD

## When

| Input | Do |
|---|---|
| An idea, a chat message, a one-line ticket | Write the PRD. |
| A PRD from a stakeholder | Check it against the sections and list the gaps. Do not rewrite what is fine. |
| A PRD that covers every section | Skip to assessment. |

## Sections

1. **Overview.** What, for whom, and the outcome expected, in five lines.
2. **Context and motivation.** The problem today and what it costs. Evidence, with its source.
3. **Current state.** What exists: flows, services, data, integrations. From the code, not from memory.
4. **Scope.** In, out, and later. "Out" matters as much as "in".
5. **Flows.** The main path and each alternative, step by step.
6. **Business rules.** Numbered, one rule each, testable: `BR-03 A refund cannot exceed the captured amount.`
7. **Contracts.** APIs, events and data shapes that are created or changed.
8. **Decision criteria.** Where the system chooses (matching, ranking, eligibility): the inputs, the order, the tie-break.
9. **Architecture.** Components touched and why. A diagram when more than two services talk.
10. **Dependencies.** Teams, vendors, migrations, approvals. Each with an owner.
11. **Glossary.** Domain terms, as the business uses them.

## Requirements

- Functional requirements are numbered and testable: `FR-07 The partner can export the statement as CSV for a period of up to 90 days.`
- Each has a priority: P1 needed for the first release, P2 soon after, P3 optional.
- Non-functional requirements carry a number and how it is measured: latency, volume, retention, availability.

## Edge cases to ask about

Empty and maximum input. Duplicates and retries. Concurrent edits. Partial failure of a dependency. Permissions and tenant boundaries. Time zones and period boundaries. Data that already exists in an old shape.

## Do not

- Invent metrics, deadlines or stakeholder decisions. Write `Open: <question>. Owner: <who decides>.`
- Describe the solution in the motivation.
- Write a rule that cannot be tested: "the system must be fast and intuitive".
- Pad a section. An honest "not known yet" is worth more than a paragraph of filler.
