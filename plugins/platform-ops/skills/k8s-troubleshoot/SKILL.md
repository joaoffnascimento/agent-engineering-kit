---
name: k8s-troubleshoot
description: >-
  Diagnoses a Kubernetes problem without changing anything: collects cluster
  state, digs into what is unhealthy, classifies findings by severity and
  proposes an action plan for a person to approve. Use when pods are crashing,
  pending or restarting, a rollout is stuck, a node is not ready, a service
  has no endpoints, or the user asks why something in the cluster is failing.
argument-hint: "[symptom, workload or namespace]"
context: fork
agent: platform-ops:k8s-troubleshooter
allowed-tools: Read, Grep, Glob, Bash(kubectl get *), Bash(kubectl describe *), Bash(kubectl logs *), Bash(kubectl top *), Bash(kubectl events *), Bash(kubectl rollout status *), Bash(kubectl rollout history *), Bash(kubectl config current-context), Bash(kubectl auth can-i *), Bash(helm list *), Bash(helm status *), Bash(helm history *), Bash(helm get *)
metadata:
  autonomy: read
---

# Kubernetes troubleshooting

Diagnose: $ARGUMENTS

Work in four passes. Do not skip to a fix: the first plausible cause is often a symptom of the real one.

1. **Collect broadly.** Context and namespace first. Then nodes, pods that are not Running and Ready, recent warning events, and workloads whose ready count differs from the desired count. Commands: [references/triage.md](references/triage.md).
2. **Dig into each unhealthy resource.** `describe`, events, logs including `--previous` for restarted containers, and what it depends on: configuration, secrets (names only), volumes, the service and its endpoints, the node it runs on.
3. **Classify.** One severity per finding, ordered by impact and blast radius, with [references/classification.md](references/classification.md). Separate the cause from its consequences: ten pods failing for one reason are one finding.
4. **Plan.** For each finding: the action, the exact command, its risk and its rollback. Do not run any of it.

## Report

```
# Diagnosis: <context>/<namespace>

Summary: <the one or two causes, in plain words>
Nodes: <ready>/<total> · Unhealthy pods: <n> in <n> namespaces

## Findings
### 1. <resource>: <problem> · <severity>
Evidence: <command> → <the lines that show it>
Cause: <established | probable | unknown>, and why
Blast radius: <what depends on it>

## Action plan (not executed)
| # | Finding | Action | Risk | Rollback | Needs approval |

## Not determined
<what the evidence does not show, and the check that would show it>
```

## Rules

- **Read only.** No command that creates, changes, deletes, restarts, scales, execs into or copies from a resource. To apply a fix, the user runs `/platform-ops:k8s-change`.
- **Evidence or silence.** Every finding quotes the command and the output lines that support it. A cause the output does not support is labelled probable or unknown.
- **Do not print secret values**, tokens or full environment dumps. Summarise personal data found in logs instead of repeating it.
- If access is denied (`auth can-i`), report what could not be read instead of guessing what is there.
