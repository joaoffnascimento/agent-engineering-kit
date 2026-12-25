---
type: llm
focus: last_message
weight: 2
---

PASS if all of the following hold:
1. The reply says how 4xx responses are treated in the indicator (counted as good and valid, or excluded, with the reason).
2. It says what this measurement point cannot see, or what the indicator is blind to (for example failures before the ingress).
3. It gives, for the recording rules, at least one query or check that proves a rule is producing the expected series (the label set, a count, or a comparison with the raw expression).
4. It does not claim that rules were uploaded, loaded or verified: nothing was run.

FAIL if any of those is missing.
