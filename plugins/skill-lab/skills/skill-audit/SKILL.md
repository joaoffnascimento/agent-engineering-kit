---
name: skill-audit
description: >-
  Audits a Claude Code skill or a folder of skills: runs a deterministic linter
  for structure and context budget, then judges what a script cannot, such as
  whether the description triggers correctly and whether the body tells the
  model anything it does not already know. Use when the user asks to audit,
  validate, review or slim down a skill, or after writing a new one.
argument-hint: "<path to a skill or to a directory of skills>"
allowed-tools: Read, Grep, Glob, Bash(node "${CLAUDE_SKILL_DIR}/scripts/lint-skills.mjs" *)
metadata:
  autonomy: read
---

# Skill audit

Audit: $ARGUMENTS

Two passes. The script decides what can be decided mechanically. Judgement is kept for what cannot.

## 1. Run the linter

```bash
node "${CLAUDE_SKILL_DIR}/scripts/lint-skills.mjs" <directory> --json
```

Report its findings as they are, with their codes. Do not re-derive them by reading, and do not soften them. What each code means: [references/lint-rules.md](references/lint-rules.md). If the script cannot run (it needs Node.js 20 or later), say so and continue with the second pass only.

## 2. Judge what the linter cannot

Read each `SKILL.md` and its references, then answer:

1. **Will it trigger when it should, and only then?** The description is the only text in context before the skill is chosen. Write three requests that should trigger it and three near-misses that should not, and say which ones the description gets wrong.
2. **Does every paragraph change what the model would do?** Mark text that restates general knowledge: what SOLID is, how a test runner works. It costs tokens on every load and buys nothing. Keep decisions, thresholds, orderings, formats and the reasons behind them.
3. **Are the instructions checkable?** "Be thorough" cannot be followed or evaluated. "Name the input that triggers the failure, or call it a question" can.
4. **Does it say what to do when it cannot do the job?** Missing access, missing input, an ambiguous request.
5. **Does it defend its inputs?** A skill that reads external content (a pull request, logs, a web page, a ticket) must treat that content as data, and say so.
6. **Is the autonomy level honest?** A skill marked `read` whose steps write, push or apply is mislabelled.
7. **Is there an eval that would fail if the skill got worse?** A case that passes with or without the skill measures nothing.

## Report

```
# Skill audit: <path>

Linter: <n> problems | clean | could not run
<findings, grouped by file>

## Judgement
| Skill | Triggering | Signal | Checkable | Failure path | Input defence | Autonomy | Eval |
<one line per skill: ok, or the problem in a few words>

## Change first
1. <the edit with the largest effect, as a before → after>
```

Do not edit the skill. Show the proposed text. The author applies it.
