# Recording rules

## Names

`level:metric:operations`, the Prometheus convention.

- **level:** the aggregation level and the labels kept (`job`, `service`, `service_route`).
- **metric:** the source metric, with `_total` dropped when a rate is taken.
- **operations:** what was applied, newest first (`rate5m`, `ratio_rate1h`, `p99_5m`).

```
service:http_requests:rate5m
service:http_requests_errors:ratio_rate5m
service:http_request_duration_seconds:p99_5m
```

One name, one meaning, one label set. Two rules that record the same name must produce disjoint label sets.

## Windows and evaluation intervals

| Window | Evaluate every | Why |
|---|---|---|
| 5m | 1m | Graphs need fresh points |
| 1h | 1m | "Last hour" panels should not lag |
| 1d | 5m | Five minutes of staleness is invisible on a daily number |
| 7d, 30d | 30m to 1h | The query scans days of data. Recomputing it every minute buys nothing |

Group rules by window, so each group gets its own interval. A range shorter than about four scrape intervals gives gappy rates.

## Build on recorded rates

Recording the rate once and deriving the rest from it is cheaper than every rule reading raw series, and keeps them consistent.

```yaml
- record: service:http_requests:rate5m
  expr: sum by (service) (rate(http_requests_total[5m]))
- record: service:http_requests_errors:rate5m
  expr: sum by (service) (rate(http_requests_total{status=~"5.."}[5m]))
- record: service:http_requests_errors:ratio_rate5m
  expr: service:http_requests_errors:rate5m / service:http_requests:rate5m
```

For ratios over a day or more, use `increase` over the window on the raw counters. Do not `avg_over_time` a ratio.

## Labels

- Aggregate with `sum by (...)`, naming what is kept. `without` keeps whatever gets added upstream later.
- A derived label with a small, fixed set of values (a status class, a tier) is clearest as one rule per value with a static `labels:` entry. It costs a few more rules and makes the label set explicit and checkable.
- After a rule is live, query the recorded series and count its label values. The count should match what you designed.

## Pitfalls

| Pitfall | Effect | Avoid by |
|---|---|---|
| The rule reads a metric or a label that does not exist | No error, and no data | Run the expression by hand first |
| `rate` over a gauge, or a plain difference over a counter | Nonsense, or negative values at restarts | `rate` and `increase` on counters only |
| A division with an empty denominator | Gaps where a value was expected | Decide: leave the gap, or guard it with `clamp_min` or `or vector(0)`. Document which |
| A rule depends on a rule in another group | It reads the value of the previous cycle | Keep dependent rules in one group, in order |
| A high-cardinality label kept "just in case" | The series count multiplies | Drop it at the first aggregation |
| Renaming a rule | History stays under the old name | Record both for one retention period, then drop the old one |
| Too many rules in one group | Some backends cap rules per group and reject the upload | Split by window or by concern. Check the limit of your backend |
| A slow group | Evaluation takes longer than its interval and points are skipped | Watch the evaluation duration of the group against its interval |
