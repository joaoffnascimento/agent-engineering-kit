---
name: metrics-pipeline
description: >-
  Designs service-level indicators, Prometheus-compatible recording rules and
  the dashboard queries that read them, and gives the commands to load and
  verify them. Use when the user asks for an SLI or an SLO, availability or
  latency metrics, recording rules for Prometheus or Mimir, or help with a
  dashboard that is slow because it queries raw series.
argument-hint: "<service or metric, and what should be measured>"
allowed-tools: Read, Grep, Glob
metadata:
  autonomy: propose
---

# Metrics pipeline

From raw series to an indicator someone can be held to. Request: $ARGUMENTS

## Steps

1. **Inventory what exists.** Which raw metrics, their type (counter, histogram, gauge), their labels and rough cardinality. Ask for the output of a label query if it is not in the repository. Do not assume a metric or a label exists: a rule over a series that is not there evaluates to nothing, silently.
2. **Define the indicator** before writing a query: what counts as a good event, what counts as a valid event, measured where (edge, load balancer, application), over which windows. Formulas, and the decisions inside them: [references/sli-formulas.md](references/sli-formulas.md).
3. **Write recording rules** for anything a dashboard or an alert reads more than once. Naming, windows, intervals and pitfalls: [references/recording-rules.md](references/recording-rules.md).
4. **Make dashboards read the rules**, not the raw series. A panel that runs `histogram_quantile` over 30 days of raw buckets on every refresh is the usual cause of a slow dashboard.
5. **Give the commands to load and verify** on the user's backend: [references/loading-and-verifying.md](references/loading-and-verifying.md). Do not load anything yourself.
6. **State what the indicator does not see.** Every measurement point is blind to something. Say what.

## Output

```
# Metrics: <service>

## Indicator
<name>: <good events> / <valid events>, measured at <point>, windows <...>
Counts as bad: <...>   Excluded: <...> because <...>
Blind to: <...>

## Recording rules
<yaml, one group per window>

## Dashboard queries
| Panel | Query (reads a recording rule) |

## Load and verify
<commands>, then for each rule the query that proves it produces the expected series
```

## Rules

- **Ratio of rates, never rate of ratios**, and never an average of percentiles. Aggregate the numerator and the denominator separately, then divide.
- **Guard the denominator** so that no traffic gives no data or a defined value, by decision and not by accident.
- **Every label on a recorded series is a decision.** Keep the ones someone will filter or alert by. Drop the rest before recording. Never record an unbounded label: a user id, a full path, a request id.
- **A rule that evaluates is not a rule that is right.** Each rule ships with the query that checks its label set and a plausible range.
- Do not invent metric names, label values or thresholds. Where the user's numbers are needed, leave a named placeholder and list it.
