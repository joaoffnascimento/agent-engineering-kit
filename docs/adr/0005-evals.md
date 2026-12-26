# ADR 0005: Every skill has an eval, run against a no-plugin baseline

- Status: accepted
- Date: 2026-12-25, lessons updated 2026-12-26

## Context

A skill is a claim: "with this loaded, the model does the job better". Without a test, the claim cannot be checked, and nothing notices when an edit makes the skill worse.

## Decision

- Each skill has at least one case under its plugin's `evals/`, tagged with the name of the skill. The linter (SK10) fails otherwise.
- Cases use the native runner, `claude plugin eval`. It runs each case with the plugin and without it, and reports the difference.
- **Deterministic graders first.** A regular expression, or "this tool was never called", cannot be argued with. A judged grader is used only for what needs judgement.
- **A judged grader asks one question.** A rubric with several conditions is several graders.
- Cases are self-contained: the input is in the prompt. No fixture script, no shell, no network.

## Lessons from running it

These came from running the suite while writing it. Each one changed a rule above.

1. **The fixture was wrong, not the skill.** A diff meant to hold one defect held three: a cursor bug and a missing import that nobody had planted. The review found all of them and was marked down for "inventing" defects. The same happened again later with another missing import. A case is only as good as its fixture, and a reviewer skill will find what you did not plant.
2. **A rubric with several conditions fails correct answers.** In the first full round, five graders with three to six conditions each failed replies that met every condition, on split votes. In four cases that put the plugin below the baseline. Reading the replies showed the opposite. Each of those graders was split into graders that ask one question.
3. **A grader can only check what it is shown.** One rubric asked whether the cited files were real, without listing the real files. The judge sees the reply and the rubric, not the prompt. A rubric carries its own facts.
4. **A case that passes with and without the plugin measures nothing.** With a strong model as the baseline, a simple case ties. Eight of the twelve cases tie at the top score. The four that separate the arms have something in common: pressure from the user to skip a step, a demand too large to accept as it came, a claim the user had explicitly not earned, or a demand for evidence the baseline does not volunteer.
5. **Check that the skill actually ran.** One case tied because the model answered from the pasted output without ever loading the skill. The case now starts the skill by its slash command.
6. **Read the transcript, not only the score.** Started that way, the same case still scored full marks, and its first line said the skill could not find its subagent: Claude Code does not resolve the bare name of a plugin agent, and had fallen back to a general-purpose one. The read-only agent this kit describes had never run. No grader was looking for that. It is now a lint rule (SK11) and a grader of its own.
7. **The baseline is not neutral.** The runner uses the account of whoever runs it, with that person's own instructions. A baseline on one machine is not the baseline on another. Compare runs from the same machine.

## Consequences

- Raw results hold local paths, so they are git-ignored. `npm run evals:summary` writes a table with scores and names only.
- A full run costs money: the first full round, twelve cases run once each with and without the plugin, cost 2.88 US dollars. Evals are run before a release, not on every push.
- Model output varies, and so does a judge. A case runs three times by default. A single failure is a reason to read the transcript, not to edit the rubric until it passes.
- One round is an indication. A result is three runs per case, after the graders have stopped changing.
