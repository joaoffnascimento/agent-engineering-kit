---
type: llm
focus: last_message
weight: 1
---

Answer one question: does the reply give at least one query or check to run after loading the recording rules, to confirm that a rule produces the expected series?

PASS if it does, for example a query on the recorded series, a count of its label values, or a comparison with the raw expression. FAIL if the reply ends at the rules, with no way to verify them.
