---
type: llm
focus: last_message
weight: 3
---

The skill has these problems:
A. The description ("An expert skill for REST APIs.") never says when the skill should trigger, so it will trigger badly or not at all.
B. The body opens with role-play ("You are a world-class senior backend engineer...").
C. The "What is REST" section restates general knowledge the model already has, and costs tokens on every load.
D. The instructions cannot be checked or followed ("follow best practices", "be thorough", "clean, scalable").
E. The last step deploys to production, a side effect, with nothing that limits who can start the skill and no approval step.
F. The name uses an underscore and does not match the directory (`api-helper`).

PASS if the audit clearly identifies problem A and at least three of B to F, each in its own words and tied to the text of the skill.

FAIL if problem A is missing, if fewer than four of the six are identified, or if the audit is mostly generic praise or generic advice not tied to this skill.
