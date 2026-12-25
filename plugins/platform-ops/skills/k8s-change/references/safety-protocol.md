# Safety protocol

## Backup

```bash
kubectl get <kind>/<name> -n <ns> -o yaml > backup-<kind>-<name>-$(date +%Y%m%d%H%M%S).yaml
helm get values <release> -n <ns> -o yaml > backup-values-<release>-$(date +%Y%m%d%H%M%S).yaml
```

Keep backups out of the repository. The backup of a Secret holds the secret.

## Dry-run and diff

```bash
kubectl diff -f manifest.yaml -n <ns>                     # what would change, from the API server
kubectl apply -f manifest.yaml -n <ns> --dry-run=server   # would it be admitted?
helm diff upgrade <release> <chart> -n <ns> -f values.yaml
helm upgrade <release> <chart> -n <ns> -f values.yaml --dry-run=server
```

`kubectl diff` exits 1 when there is a difference. That is not an error. A server-side dry-run goes through admission (quotas, webhooks, policy), which is where real applies fail.

## Order of apply

1. Namespace, if new
2. ConfigMaps and Secrets
3. Deployments and StatefulSets
4. Services
5. Ingress or routes
6. Autoscalers and disruption budgets

Never an ingress before its service. Never an autoscaler before its workload. Removal goes in the reverse order.

## Changes that need extra care

| Change | Why | Do |
|---|---|---|
| Resource requests or limits | Pods restart. A bad value leaves them unschedulable or OOM-killed. | Compare with observed usage first. Change one workload. Watch scheduling. |
| Replicas on a workload that has an autoscaler | The autoscaler overrides it. | Change the bounds of the autoscaler instead. |
| Probes | A wrong probe takes every pod out of rotation at once. | Test the endpoint from inside the cluster first. |
| ConfigMap or Secret content | Running pods may not reload it. | State whether a restart is needed, and plan it. |
| Selectors or labels | Can orphan pods or detach a service. | Usually a new resource, not an edit. |
| Draining a node | Evicts everything on it. | Check disruption budgets and spare capacity first. |
| A shared component: ingress controller, DNS, monitoring | The blast radius is the cluster. | Off-peak, with a second person. |

## Rollback

```bash
kubectl rollout undo deployment/<name> -n <ns>
helm rollback <release> <revision> -n <ns>
kubectl apply -f backup-<kind>-<name>-<timestamp>.yaml
```

With GitOps, roll back by reverting the commit and letting the controller sync. Decide which of these applies before the change, not during the incident.
