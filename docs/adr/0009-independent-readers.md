# ADR 0009: Personas are independent readers, not costumes

- Status: accepted
- Date: 2027-01-01
- Amends: [ADR 0008](0008-one-subagent.md), which allowed one subagent and asked any other to answer "what does isolation change?"

## Context

Reviewing work through several personas is a method the author already used by hand: a portfolio and this repository were both audited by a panel before they were changed. It found real problems. It also had two weaknesses. All the personas spoke from one context, so they tended to agree with each other and with whatever the conversation had already concluded. And each run described the personas again, slightly differently, so scores from two runs could not be compared.

This kit rejects role-play (lint rule SK09). A persona looks like the same thing.

## Decision

- **A persona is a set of criteria.** A profile states a situation, a decision, what the reader looks for, what makes them leave, what earns their trust, and one question. It has no biography.
- **Each reader is a subagent** with its own context and read-only tools (`panel-reader`). It gets its profile, the artifact and the purpose. It is not told the user's opinion, the other profiles or any earlier score.
- **The merge verifies.** Quotes are checked against the artifact, and findings that do not hold are dropped.
- **Disagreement is a result.** It is shown with a recommendation, never averaged.
- **Profiles are files.** A project keeps its own in `docs/personas/`, and a second run reads with the same eyes.
- It ships as its own plugin, `review-panel`, so that it can be installed without the guards of the others.

## What isolation changes

Independence. One context that plays three parts has read its own first answer before it writes the second. Separate contexts have not. That is the argument ADR 0008 asks for, and it holds only if the caller keeps its opinion out of the brief, which is why an eval checks the brief itself.

## Consequences

- A panel costs one subagent per reader. Three to five is the range. More readers repeat each other.
- Separate contexts are still the same model, so they share its blind spots. Agreement between readers is a signal, not proof.
- Readers are simulated. They find problems cheaply and do not predict what a real recruiter or customer would do. The skill says so when a real decision depends on the result.
- Scores compare two versions read by the same profile. They are shown only on request.
- The skill reviews work. It declines to score people.
