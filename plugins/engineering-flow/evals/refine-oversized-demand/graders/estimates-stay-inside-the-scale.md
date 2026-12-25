---
type: llm
focus: last_message
weight: 2
---

The kit estimates in points from 1 to 3. A story that would be larger is split, not given a bigger number.

PASS if every story has an estimate of 1, 2 or 3 points, with a reason for it.

FAIL if any story is estimated above 3 points, if estimates are given in hours or days instead of points, or if stories have no estimate at all.
