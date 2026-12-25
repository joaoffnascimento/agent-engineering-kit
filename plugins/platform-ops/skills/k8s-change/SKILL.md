---
name: k8s-change
description: >-
  Plans and applies a change to a Kubernetes cluster in a fixed safe order:
  current state, plan, backup, server-side dry-run, human approval, apply,
  verify, with the rollback ready. Use when the user asks to deploy, scale,
  patch, restart, roll back or reconfigure a workload, or to change Helm
  values. Not for diagnosing a failure (use k8s-troubleshoot).
argument-hint: "<what to change, and where>"
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash(kubectl get *), Bash(kubectl describe *), Bash(kubectl diff *), Bash(kubectl config current-context), Bash(helm list *), Bash(helm get *), Bash(helm status *), Bash(helm history *)
metadata:
  autonomy: execute
---

# Kubernetes change

Change a cluster the way you would want it changed while you were on call. Request: $ARGUMENTS

This plugin's hook enforces part of this. It denies a `kubectl` or `helm` mutation until the same command has succeeded as a dry-run in this session, and after that it still asks a person. The steps below are the rest of the discipline, which a hook cannot check.

## Steps

1. **Know where you are.** `kubectl config current-context` and the namespace. State both. If the target is production and a lower environment exists, the change goes there first.
2. **Find the source of truth.** If the resource is managed by a GitOps controller or a Helm release (check labels, annotations and `helm list`), the change is made in Git or in the values, not with `kubectl edit`. A manual change there is reverted at the next sync, or worse, is not.
3. **Read the current state.** `kubectl get <resource> -o yaml`, events, the rollout status, current replicas and the autoscaler. Note what is already unhealthy before you touch anything.
4. **Plan.** Write the change as a before → after table, the exact commands, and their order: [references/safety-protocol.md](references/safety-protocol.md).
5. **Back up** what will change: the live manifest or the release values, to a file named with the resource and a timestamp.
6. **Dry-run** the exact command with `--dry-run=server` (or `helm diff`, or `--dry-run`). Show the output. A client-side dry-run does not count: it never asks the API server.
7. **Ask.** Present the plan, the dry-run result and the rollback command. Wait for an explicit yes. "Just apply it" earlier in the conversation is not a yes to this plan.
8. **Apply one change at a time**, in the safe order.
9. **Verify** with [references/verification.md](references/verification.md). Watch for a few minutes, not one `get`.
10. **Roll back at once** if verification fails. Diagnose afterwards.

## Report

```
# Change: <what> in <context>/<namespace>

| Resource | Field | Before | After |
Backup: <file>
Dry-run: <passed | failed: ...>
Applied: <commands, in order> | not applied: <why>
Verification: <checks and results>
Rollback: <command> (used: yes | no)
```

## Rules

- Never apply without a successful server-side dry-run of the same command and an explicit approval.
- Never widen the blast radius to make an error go away: no `--force`, no `--grace-period=0`, no removed finalizer, without saying what it leaves behind.
- Secrets are referenced by name. Do not print their values, and do not write them to a backup file inside the working tree.
- Report only what was run. A check that was not executed is listed as not executed.
