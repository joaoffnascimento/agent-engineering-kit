# Loading and verifying

The skill runs none of this. These are the commands to hand to whoever owns the backend.

## Check before loading

```bash
promtool check rules rules.yaml     # syntax, and whether each expression parses
promtool test rules tests.yaml      # unit tests with synthetic series, when they exist
```

Run every `expr` by hand in the query UI first. An expression that returns nothing by hand records nothing.

## Prometheus

Rules live in files listed under `rule_files`. Reload with a `SIGHUP`, or with `POST /-/reload` when the lifecycle API is enabled. The file wraps the groups:

```yaml
groups:
  - name: http_5m
    interval: 1m
    rules:
      - record: service:http_requests:rate5m
        expr: sum by (service) (rate(http_requests_total[5m]))
```

## Mimir and other backends with a ruler API

Rules are stored per tenant and per namespace, and loaded through the ruler API or with `mimirtool`:

```bash
mimirtool rules lint rules.yaml
mimirtool rules diff rules.yaml --address=<url> --id=<tenant>     # what would change
mimirtool rules sync rules.yaml --address=<url> --id=<tenant>
```

Calling the API directly, one request carries **one group**, as the YAML of that group alone, not wrapped in `groups:`:

```bash
curl -X POST "<url>/prometheus/config/v1/rules/<namespace>" \
  -H "Content-Type: application/yaml" -H "X-Scope-OrgID: <tenant>" \
  --data-binary @group.yaml
```

What differs from a single Prometheus, and catches people out:

- **Per-tenant limits** on rules per group and on groups per tenant. Past them the upload is rejected, with the limit in the message. Split groups rather than raising limits by reflex.
- **Accepted is not evaluated.** The API answers before the ruler has picked the group up. Wait at least one evaluation interval before judging.
- **Tenant and namespace are part of the identity.** Uploading the same group under another namespace creates a second copy, which evaluates too.
- **The query path and the write path are different services.** A rule can be stored and evaluating while a query still shows nothing, if you are asking the wrong tenant or the wrong endpoint.

## Verify after loading

For each rule:

1. The group is listed, with no evaluation error and a recent last-evaluation time: the rules page, or `GET .../api/v1/rules`.
2. The recorded series exists: query its name.
3. The label set is the one designed: `count by (<label>) (<rule name>)`.
4. The value is plausible: compare it with the raw expression at the same instant. They should agree closely.
5. For long windows, wait a full evaluation interval before concluding anything.

A panel that still shows "No data" after these pass is a dashboard problem (the datasource, a variable, the time range), not a rule problem.

## Rollback

Keep the previous rule file. Reverting is loading it again. History recorded under a name you remove stays until retention expires.
