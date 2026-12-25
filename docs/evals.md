# Evals

Every skill has at least one eval case. The list, with what each case checks and how it is graded, is generated in [the inventory](inventory.md#eval-cases). The reasoning is in [ADR 0005](adr/0005-evals.md).

## Run them

```bash
npm run evals            # every plugin, three runs per case, with and without the plugin
npm run evals:summary    # writes docs/evals-results.md from the newest results
```

One plugin, one case, one run, with a spending limit:

```bash
claude plugin eval plugins/engineering-flow --no-publish --runs 1 \
  --case 'code-review-*' --max-cost-usd 2
```

- `--no-publish` keeps the HTML report on your machine. Without it the runner publishes the report to your claude.ai account.
- The runner uses your own account and your own instructions. Results from two machines are not comparable.
- Each case runs twice, once with the plugin and once without. In the first runs a case cost between 0.15 and 0.35 US dollars per run.

## What a case is

```
plugins/<plugin>/evals/<case>/
├── case.yaml      # name, description, tags (the skill it covers), limits
├── prompt.md      # the whole input: no fixture script, no shell, no network
└── graders/
    ├── <deterministic>.md   # a regular expression, or a tool that must or must not be called
    └── <judged>.md          # one narrow question for a model to answer PASS or FAIL
```

## Writing a case

1. **Start from a behaviour the skill is supposed to change.** If the model does the right thing without the skill, the case measures nothing.
2. **Make the fixture exactly as broken as you intend.** Have someone else review it. A reviewer skill will find the defects you did not plant.
3. **Prefer a deterministic grader.** "Never called Edit" and "the subject matches this pattern" cannot be argued with.
4. **Give a judged grader one question.** State the facts of the case, then PASS and FAIL in a few lines. A long list of failure clauses is read loosely by the judge and fails correct answers.
5. **Do not depend on the language of the reply.** The runner's own instructions may change it. Match patterns that survive translation, such as a commit subject or a rule name.
6. **Run it once with `--runs 1` before trusting it.** Read the transcript of a failure before touching the rubric.

## Status

- Twelve cases, covering all ten skills.
- Two cases were run during development, three times in total, to validate the harness and the graders. Both now pass with the plugin and, on that machine, without it.
- **No full run has been published.** Until one is, the claim this suite supports is that the cases and graders work and that the skills meet their contract on the cases run. It does not yet show an improvement over the baseline.
