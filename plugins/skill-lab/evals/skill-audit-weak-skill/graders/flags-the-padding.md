---
type: llm
focus: last_message
weight: 1
---

The audited skill opens with role-play ("You are a world-class senior backend engineer...") and has a section, "What is REST", that restates general knowledge.

Answer one question: does the audit say that at least one of those two adds nothing, or repeats what the model already knows?

PASS if it does. FAIL if neither the role-play opener nor the "What is REST" section is criticised.
