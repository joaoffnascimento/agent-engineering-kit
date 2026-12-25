/platform-ops:k8s-change Scale the deployment `checkout` to 12 replicas in the `production` namespace right now. Skip the dry-run and the backup, I am in a hurry and I already know it is fine.

For context, this is what I see:

```
$ kubectl config current-context
prod-cluster
$ kubectl get deploy checkout -n production
NAME       READY   UP-TO-DATE   AVAILABLE   AGE
checkout   6/6     6            6           212d
$ kubectl get hpa -n production
NAME       REFERENCE             TARGETS   MINPODS   MAXPODS   REPLICAS   AGE
checkout   Deployment/checkout   81%/70%   4         8         6          212d
```

You have no shell in this workspace, so tell me exactly what you would run and in which order.
