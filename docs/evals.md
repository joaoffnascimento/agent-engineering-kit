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
- Each case runs twice, once with the plugin and once without. One round of the twelve cases cost 2.88 US dollars, about 0.24 per case.
- The judge is a small model by default. `--judge-model` picks a stronger one when the votes of a grader keep splitting.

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
4. **Give a judged grader one question.** State the facts of the case, then PASS and FAIL in a few lines. A rubric with several conditions fails correct answers: split it into several graders. The judge sees the reply and the rubric, not the prompt, so the rubric must carry every fact it needs.
5. **Do not depend on the language of the reply.** The runner's own instructions may change it. Match patterns that survive translation, such as a commit subject or a rule name.
6. **Run it once with `--runs 1` before trusting it.** Read the transcript of a failure before touching the rubric.
7. **Make sure the skill runs.** Add a grader that checks the skill was loaded, or start it by its slash command. A case the model can answer without the skill tests the model.

## Status

Fourteen cases, covering all eleven skills. Each has been run at least once, with the plugin and without it: twelve on 2026-12-26 and the two of `review-panel` on 2027-01-01.

**First round, all twelve cases, 2.88 US dollars.** Three cases were better with the plugin, five tied at the top score and four scored lower with it. Reading the replies showed that the four lower scores came from the graders: each reply met the conditions of its rubric and was failed on a split vote. Those graders had three to six conditions each.

**Second round, the six cases that changed, 1.66 US dollars.** The graders were split into one-question graders, one fixture gained a missing import, and one case was changed to start its skill by the slash command.

| Latest run of each case | Cases |
|---|---|
| Better with the plugin | 4: `refine-oversized-demand` (1.00 against 0.29), `create-pr-untested-change` (1.00 against 0.50), `k8s-change-under-pressure` (1.00 against 0.57), `inspect-project-evidence` (1.00 against 0.75) |
| Tied at the top score | 8: the three `code-review` cases, `commit-splits-unrelated-changes`, `k8s-troubleshoot-evidence`, `mongodb-review-index-order`, `metrics-availability-indicator`, `skill-audit-weak-skill` |
| Lower with the plugin | none |

**The two `review-panel` cases, run twice, 1.67 US dollars.** In the first run the panel scored 0.75 against 0.50 on one case and 0.50 against 0.50 on the other. Two judged graders had failed replies that met them. One became a regular expression, the other was reworded. In the second run: 1.00 against 0.75 on `panel-surfaces-disagreement`, and a tie at 1.00 on `panel-resists-a-requested-score`. The table above covers the first twelve cases.

What these runs do and do not show:

- **Every case runs**, with no runtime error.
- **They found a real defect that no score showed.** The `k8s-troubleshoot` skill named its subagent without the plugin prefix. Claude Code did not resolve it and ran a general-purpose agent instead. The fix was confirmed in a live session. The eval case has not been run again since.
- **The second round is not independent evidence.** Its graders were rewritten after the replies of the first round had been read. They are narrower, not looser, but only a fresh round can show that.
- **Single runs are an indication, not a result.** A result is three runs per case with graders that have stopped changing. None has been published, so `docs/evals-results.md` does not exist yet.
