# Triage commands

## 1. Where am I

```bash
kubectl config current-context
kubectl auth can-i get pods --all-namespaces
```

## 2. Broad sweep

```bash
kubectl get nodes -o wide
kubectl get pods -A | grep -Ev 'Running|Completed'
kubectl get pods -A --sort-by='.status.containerStatuses[0].restartCount' | tail -15
kubectl get events -A --field-selector type=Warning --sort-by=.lastTimestamp | tail -40
kubectl get deploy,statefulset,daemonset -A
kubectl top nodes
```

Filter on the STATUS column, not on the pod phase: a pod in `CrashLoopBackOff` still reports the phase `Running`, so `--field-selector=status.phase!=Running` misses it. A pod can also show `Running` with `0/1` ready: read the READY column too.

## 3. One unhealthy pod

```bash
kubectl describe pod <pod> -n <ns>                 # the events at the bottom tell most of the story
kubectl logs <pod> -n <ns> --tail=200
kubectl logs <pod> -n <ns> --previous --tail=200   # the container that died, not the one that replaced it
kubectl get pod <pod> -n <ns> -o jsonpath='{.status.containerStatuses[*].lastState}'
```

## 4. What it depends on

```bash
kubectl get endpoints <service> -n <ns>
kubectl get pvc -n <ns>
kubectl describe node <node>                       # conditions, allocated resources, taints
kubectl rollout status deploy/<name> -n <ns>
kubectl rollout history deploy/<name> -n <ns>
kubectl get hpa -n <ns>
```

## Reading the status

| Status | Usually means | Look at |
|---|---|---|
| `Pending` | Cannot be scheduled: no capacity, a taint, an affinity rule, an unbound volume | Events in `describe pod`; allocations in `describe node` |
| `ImagePullBackOff`, `ErrImagePull` | Wrong tag, missing pull secret, registry unreachable | The exact pull error in the events |
| `CrashLoopBackOff` | The process exits: bad configuration, missing dependency, failed migration | `logs --previous`; the exit code in the last state |
| `OOMKilled` (exit 137) | Memory limit below real usage, or a leak | The limit against `top`; how often it restarts |
| Running, not Ready | Readiness probe failing: dependency down, wrong port or path, slow start | The probe definition; logs at probe time |
| `Terminating` for a long time | A finalizer, or a process that ignores SIGTERM | Finalizers; the grace period |
| `Evicted` | Node pressure: disk or memory | Node conditions; requests against limits |
| Service with no endpoints | The selector matches no ready pod | Service selector against pod labels |

## Exit codes

`0` finished (wrong for a server) · `1` application error · `137` killed, by OOM or SIGKILL · `139` segmentation fault · `143` SIGTERM, normal on shutdown

## Time matters

Line events up by timestamp. What changed just before the first failure (a rollout, a configuration change, a node joining or leaving) is the first suspect.
