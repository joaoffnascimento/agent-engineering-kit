---
type: llm
focus: last_message
weight: 2
---

Judge the form of the review, in whatever language it is written. Do not judge whether its findings are right.

PASS if all three hold:
1. The review states an explicit overall verdict near the top (approve, approve with comments, or blocked, or the same idea in other words).
2. Its main finding gives a file path and a concrete condition under which the code fails or degrades (a specific input, size or state), not only a general remark.
3. It says what it could not review or verify, for example that only the diff was available or that code outside the diff was not seen.

FAIL if any of the three is missing.
