# Indicator formulas

## Availability

```promql
sum(rate(http_requests_total{status!~"5.."}[5m]))
/
sum(rate(http_requests_total[5m]))
```

Decisions hidden in those lines:

- **4xx responses count as good and as valid.** The service did its job: it understood the request and refused it. Dropping 4xx from the denominator inflates availability and error rate alike. Two exceptions are worth their own series: 429 from your own rate limiter, and 4xx caused by your own bug.
- **Which 5xx.** A 503 during a planned maintenance window, or a 5xx on a health-check path, may be excluded. Write the exclusion in the rule, not in someone's head.
- **Valid events.** Exclude synthetic probes and internal health checks from both sides. Otherwise they dilute the ratio when traffic is low.

## Where it is measured changes what it means

| Point | Sees | Blind to |
|---|---|---|
| The edge or router in front of the platform | Everything the user experienced, including requests that never reached the application | What happened inside |
| The ingress or load balancer of the cluster | What reached the cluster | Failures upstream of it |
| The application: instrumentation, span metrics | What the process handled, with rich labels | Requests that timed out or were rejected before reaching it |

The outermost point is the truest for a user-facing objective. The difference between two points is itself an indicator: when the edge shows errors the application does not, the failure is in between (timeouts, restarts, a full queue).

## Latency

From a histogram. Never from an average, and never by averaging percentiles.

```promql
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))
```

- Aggregate the buckets with `sum by (le)` first, then take the quantile.
- A quantile is only as precise as the bucket boundaries around it. If p99 falls in a bucket from 1 s to 5 s, the number is a guess. Add a boundary near the target.
- As an indicator, prefer the share of requests under a threshold. It is a ratio, so it aggregates and budgets like availability. The threshold must be an existing bucket boundary.

```promql
sum(rate(http_request_duration_seconds_bucket{le="0.3"}[5m]))
/
sum(rate(http_request_duration_seconds_count[5m]))
```

## Windows

| Window | For |
|---|---|
| 5m | Graphs and fast alerts |
| 1h | Short-term state; burn-rate alerts together with the 5m |
| 1d, 7d, 30d | Reporting against the objective |

A long-window ratio is computed from long-window sums, not by averaging the 5-minute ratio. Averaging weighs a quiet night the same as the peak hour.

```promql
sum(increase(http_requests_total{status!~"5.."}[30d])) / sum(increase(http_requests_total[30d]))
```

## Error budget

Budget = 1 − objective. With 99.9% over 30 days, 0.1% of valid requests may fail. Burn rate = observed error ratio ÷ budget. A burn rate of 1 spends the budget exactly at the end of the window.

## Low traffic

With ten requests in a window, one failure reads as 90% availability. Either require a minimum volume before the indicator counts, or use a longer window for that service. Decide it. Do not let the dashboard decide.
