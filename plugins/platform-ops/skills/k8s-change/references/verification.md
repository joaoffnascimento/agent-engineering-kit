# Verification

Run these after every apply. Report each result, including the ones that were skipped.

```bash
kubectl rollout status <kind>/<name> -n <ns> --timeout=300s      # 1. the rollout finished
kubectl get pods -n <ns> -l <selector> -o wide                   # 2. pods Running and Ready, restarts at 0
kubectl get endpoints <service> -n <ns>                          # 3. the service has endpoints
kubectl get events -n <ns> --sort-by=.lastTimestamp | tail -20   # 4. no new warnings
kubectl logs -n <ns> -l <selector> --since=5m --tail=100         # 5. no burst of errors at start-up
```

6. The health endpoint answers, from inside the cluster or through the ingress.
7. The service's own signals look the same as before: request rate, error rate, latency. Compare with the 15 minutes before the change, not with zero.

## How long

A rollout that completes is not a change that worked. Watch for at least one full cycle of whatever the change affects: a few minutes for a deployment, a full scale-up and scale-down for an autoscaler change, the next scheduled run for a CronJob.

## Signs to roll back now

- Pods in `CrashLoopBackOff` or `ImagePullBackOff`, or `Pending` past the usual scheduling time.
- Readiness never reached. Endpoints empty.
- Error rate or latency above the baseline from before the change.
- Restart count rising.

Roll back first. A broken change left in place "to debug it" is an outage with an audience.

## After

- Remove backups that hold secrets.
- If the cluster is managed by GitOps, confirm the controller reports the resource in sync.
- Record what changed, when and the result, wherever the team keeps that.
