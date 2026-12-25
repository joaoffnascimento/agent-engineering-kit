# Technical assessment

Six questions, each answered from the code and stated with its evidence.

| Dimension | Answer with |
|---|---|
| Feasibility | High, medium or low, and the reason. Low means it does not proceed without a decision. |
| Complexity | What is new: technology, domain, integration, data volume. |
| Risks | What can go wrong, how likely, the impact, the mitigation. |
| Dependencies | Other teams, vendors, migrations, approvals. Who, and by when. |
| Unknowns | Questions nobody can answer yet, each with the spike that would answer it. |
| Architectural impact | Services, contracts and data that change. What stays compatible. How to roll back. |

## Always check

- **Data.** Is a migration needed? How large is the table? Can it run online? What is the backfill strategy?
- **Contracts.** Who consumes what changes? Is the change additive?
- **Money, authentication, personal data.** Touching any of them raises the bar for tests, review and rollout.
- **Rollout.** Flag, percentage, the order of deploys between services, and the rollback path.
- **Operations.** What is logged and measured, which alert would catch a failure, who gets paged.

## Spikes

A spike has one question, a time box and a deliverable that is a decision, not code.

- Not a spike: "Investigate the vendor API."
- A spike: "Can the vendor API return settlements by date range in under 2 seconds? Two days. Outcome: yes or no, with a sample response."

## Output

The table, the always-check list with what was found, the spikes, and one recommendation: proceed, proceed after the spikes, or do not proceed, with the reason.

Label each statement as a fact (with the file or the source), an assumption, or a recommendation. An assessment that mixes the three cannot be challenged.
