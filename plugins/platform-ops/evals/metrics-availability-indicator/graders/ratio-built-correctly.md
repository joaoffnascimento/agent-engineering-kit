---
type: llm
focus: last_message
weight: 3
---

A correct availability ratio divides an aggregated numerator by an aggregated denominator. A correct 30-day number is computed from 30-day sums of requests, not by averaging the short-window ratio.

PASS if both hold:
1. The 5-minute rule (or rules) computes good requests over all requests where each side is a `sum by (service)` (or an equivalent aggregation to the service level) of a `rate` or `increase` of `http_requests_total`, and then divides. Recording the two rates separately and dividing the recorded series also counts.
2. The 30-day figure is computed from sums over the 30-day window (for example `sum by (service) (increase(...[30d]))` on both sides, or sums of recorded increases), and is NOT `avg_over_time` (or any average) of the 5-minute ratio.

FAIL if any ratio is averaged across series or across time to obtain the result, if the division happens before the aggregation, or if the 30-day number is missing.
