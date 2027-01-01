# ADR 0003: Safety is enforced by hooks, not by prose

- Status: accepted
- Date: 2026-12-25

## Context

"Never apply without a dry-run" in a prompt is a request. A model under pressure from a user in a hurry, or from text planted in a log, can decide the rule does not apply this time. The actions that matter most are few and recognisable: committing to a protected branch, pushing by force, writing a secret, changing a cluster.

## Decision

Those actions are guarded by `PreToolUse` hooks that return a decision before the command runs.

| Guard | Denies | Asks a person |
|---|---|---|
| `guard-git` | Commit on a protected branch; commit that adds a secret; force push; direct push to a protected branch | Commands that discard local work |
| `guard-secrets` | A file write whose new content carries a secret in a vendor format | |
| `guard-k8s` | A `kubectl` or `helm` mutation with no successful dry-run of the same command in this session | The same mutation once the dry-run is on record; commands with no dry-run; unknown verbs |

A dry-run unlocks one command: the one with the same arguments, in the same session, for 15 minutes. A client-side dry-run unlocks nothing, because it never asks the API server.

**Failure policy.** A guard that cannot read its input lets the call through and says so on stderr: a broken guard must not lock a session. A guard that reads the input but cannot classify the command asks.

## Consequences

- The order "dry-run, then a person says yes" holds even when the prompt is ignored. Hooks also fire for tool calls made inside subagents.
- The guards read a command line. They are not a shell and not a sandbox: an alias, a program name in a variable, or a script that calls `kubectl` is not seen. They stop accidents. Access control belongs to the cluster and to the repository host.
- The hook runs before the whole command line, so `git add x && git commit` reaches it with nothing staged. The guard reads what is about to be staged from disk. The first release missed that, and the review panel of [ADR 0009](0009-independent-readers.md) found it by reading the README against the code.
- A server-side dry-run is required of `kubectl`. For `helm`, its own `--dry-run` or `helm diff` is accepted.
- Each guard has an off switch for one session (`AEK_GIT_GUARD=off`, `AEK_SECRET_GUARD=off`, `AEK_K8S_GUARD=off`), so that nobody removes the plugin to get past one false positive.
- A backup before a change cannot be verified by a hook. That step stays an instruction in the `k8s-change` skill, and the documentation says so.
- The decision table is covered by tests that run each hook as Claude Code does, with the payload on stdin.
