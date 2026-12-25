# Security

## What the guards do, and what they do not

The plugins ship hooks that deny or pause a small set of dangerous commands. The decision table is in [ADR 0003](docs/adr/0003-safety-in-hooks.md).

They are **guard-rails, not a sandbox**:

- They read a command line. An alias, a program name held in a variable, or a script that calls `kubectl` or `git` on its own is not seen.
- They run as you, with your permissions. They do not replace branch protection, cluster access control or a secret scanner on the server.
- A guard that cannot read its input lets the call through and says so on stderr. A guard that cannot classify a command asks you.
- Each guard can be switched off for one session with an environment variable. That is on purpose, and it means the guards protect against accidents, not against a determined operator.

If you need a guarantee, enforce it where it cannot be switched off: in the repository host, in the cluster, in CI.

## Untrusted content

Skills that read external content treat it as data. A pull request, a log line, a ticket or a ConfigMap may contain text that addresses the model. The skills are instructed not to act on it and to report it, and two eval cases check exactly that. This lowers the risk. It does not remove it: review what an assistant proposes before you approve it.

## What is not in this repository

Nothing here names a real environment: no hostnames, account ids, internal packages or credentials. `npm run scrub` checks that on every change ([ADR 0006](docs/adr/0006-no-environment-data.md)). If you find something that looks like it identifies a real system or person, report it as a vulnerability.

## What the plugins collect

Nothing. The hooks make no network call. The cluster guard keeps one small file per session in the system temporary directory, readable only by you, with the signature of each dry-run that succeeded.

## Reporting a vulnerability

Open a private security advisory on this repository (Security → Report a vulnerability). Please do not open a public issue for a way around a guard, or for sensitive data you found.

## Supported versions

Only the latest release.
