# Classification

## Severity

| Level | Definition | Respond |
|---|---|---|
| **Critical** | Users affected now, data at risk, or the cluster unstable | Immediately |
| **Degradation** | Working, with reduced performance or redundancy | Within hours, before it escalates |
| **Misconfiguration** | Wrong setup with no impact yet, but real risk | Schedule this week |
| **Optimisation** | Nothing is wrong. It could be cheaper or sturdier | Plan |

## Typical cases

| Finding | Level |
|---|---|
| All replicas of a user-facing workload down. Service with no endpoints | Critical |
| Node NotReady with workloads that cannot move | Critical |
| Volume lost or failing to mount for a database | Critical |
| Some replicas crashing while others serve | Degradation |
| Pods Pending for lack of capacity, with the workload still serving | Degradation |
| Repeated OOM kills with automatic recovery | Degradation |
| No requests or limits. No readiness probe. Single replica with no disruption budget | Misconfiguration |
| A mutable image tag such as `latest`. An autoscaler that can never scale because the pods declare no requests | Misconfiguration |
| Requests far above observed usage | Optimisation |

## Order within a level

1. Wider blast radius first.
2. Then risk of data loss.
3. Then user-facing before internal.
4. Then whatever other workloads depend on.

## One cause, many symptoms

Group by cause. A node under disk pressure evicting twenty pods is one Critical finding about the node, with the twenty pods listed under it. It is not twenty findings.

## Escalate to a person at once

- Critical findings in more than one subsystem: a possible cascade.
- Control plane components unhealthy, or the API server slow or returning errors.
- Any sign of data loss.
- A cause outside the cluster: cloud provider, network, DNS, registry.
- Evidence that someone is acting on the cluster right now, such as a rollout in progress or recent manual edits. Coordinate before proposing anything.

Say plainly that this needs a human now, and what you would check first. Do not bury it in a table.
