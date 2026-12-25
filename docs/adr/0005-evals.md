# ADR 0005: Every skill has an eval, run against a no-plugin baseline

- Status: accepted
- Date: 2026-12-25

## Context

A skill is a claim: "with this loaded, the model does the job better". Without a test, the claim cannot be checked, and nothing notices when an edit makes the skill worse.

## Decision

- Each skill has at least one case under its plugin's `evals/`, tagged with the name of the skill. The linter (SK10) fails otherwise.
- Cases use the native runner, `claude plugin eval`. It runs each case with the plugin and without it, and reports the difference.
- **Deterministic graders first.** A regular expression, or "this tool was never called", cannot be argued with. A judged grader is used only for what needs judgement.
- **Judged graders ask one narrow question.** See the lessons below.
- Cases are self-contained: the input is in the prompt. No fixture script, no shell, no network.

## Lessons from the first runs

These came from running the suite while writing it, and they shaped the rules above.

1. **The fixture was wrong, not the skill.** A diff meant to hold one defect held three: a cursor bug and a missing import that nobody had planted. The review found all of them and was marked down for "inventing" defects. A case is only as good as its fixture. Fixtures are now reviewed as carefully as code.
2. **A broad, negative rubric fails correct answers.** A grader with five "FAIL if" clauses, judged by a small model, rejected a review that met every clause. It was replaced by graders that each ask one question.
3. **A case that passes with and without the plugin measures nothing.** The first commit case scored 1.0 in both arms. It was replaced by a case about a rule specific to the skill, and that one also scored 1.0 in both arms. With a strong model as the baseline, a simple case does not separate the two. Cases that do will have to put the model under pressure, plant something for it to resist, or tempt it to report a defect that is not there. Until a full run shows otherwise, the suite proves that the skills meet their contract. It does not prove that they beat the baseline.
4. **The baseline is not neutral.** The runner uses the account of whoever runs it, with that person's own instructions. A baseline on one machine is not the baseline on another. Compare runs from the same machine.

## Consequences

- Raw results hold local paths, so they are git-ignored. `npm run evals:summary` writes a table with scores and names only.
- A full run costs money: about 0.15 to 0.35 US dollars per case per run in the first runs, because each case runs twice. Evals are run before a release, not on every push.
- Model output varies. A case runs three times by default, and a single failure is a reason to read the transcript, not to edit the rubric until it passes.
