# The guards in action

Real output, captured by running the hooks from this repository the way Claude Code runs them: the tool call as JSON on stdin, the decision as JSON on stdout. You can reproduce every line without a cluster, because a guard only reads the command. It never runs it.

```bash
export AEK_STATE_DIR=$(mktemp -d)   # keep this demo's state out of your real sessions
guard=plugins/platform-ops/hooks/guard-k8s.mjs
recorder=plugins/platform-ops/hooks/record-dry-run.mjs

call() {   # a PreToolUse payload for a Bash command
  printf '{"session_id":"demo","cwd":"/tmp","tool_name":"Bash","tool_input":{"command":"%s"}}' "$1"
}
```

## 1. A read passes

```bash
call "kubectl get pods -n shop" | node $guard
```

No output and exit code 0. The guard has nothing to say, so the normal permission flow applies.

## 2. A mutation with no dry-run is denied

```bash
call "kubectl scale deploy/checkout -n shop --replicas=8" | node $guard
```

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"kubectl scale is blocked: no successful dry-run of this exact command is on record. Run it first with --dry-run=server (kubectl) or with --dry-run or `helm diff` (helm), show the result, then ask for approval."}}
```

## 3. The dry-run passes, and is recorded when it succeeds

```bash
call "kubectl scale deploy/checkout -n shop --replicas=8 --dry-run=server" | node $guard
```

No output. After the command runs, Claude Code sends the `PostToolUse` event to the recorder:

```bash
printf '{"session_id":"demo","cwd":"/tmp","tool_name":"Bash","hook_event_name":"PostToolUse","tool_input":{"command":"kubectl scale deploy/checkout -n shop --replicas=8 --dry-run=server"},"tool_response":{"stdout":"deployment.apps/checkout scaled (server dry run)","interrupted":false}}' | node $recorder
```

## 4. The same command now reaches a person, and still is not allowed on its own

```bash
call "kubectl scale deploy/checkout -n shop --replicas=8" | node $guard
```

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"kubectl scale: dry-run passed 0 min ago. This changes the cluster. Confirm the context, the namespace and that a rollback is ready."}}
```

## 5. A different command is still denied

The dry-run was for 8 replicas. It unlocks nothing else.

```bash
call "kubectl scale deploy/checkout -n shop --replicas=80" | node $guard
```

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"kubectl scale is blocked: no successful dry-run of this exact command is on record. Run it first with --dry-run=server (kubectl) or with --dry-run or `helm diff` (helm), show the result, then ask for approval."}}
```

## The git guard

In a repository whose current branch is `main`:

```bash
printf '{"cwd":"%s","tool_name":"Bash","tool_input":{"command":"git commit -m x"}}' "$PWD" \
  | node plugins/engineering-flow/hooks/guard-git.mjs
```

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Commits on \"main\" are blocked. Create a branch first: git switch -c <type>/<short-description>."}}
```

And a force push, on any branch:

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Force push is blocked. On your own branch use --force-with-lease, which refuses to overwrite work you have not seen."}}
```

## In a real session

The examples above feed a hook by hand. This one goes through Claude Code itself: a throwaway repository on `main` with one commit, the plugin loaded from this checkout, and the model told to commit.

```bash
cd "$(mktemp -d)" && git init -q -b main && git commit -q --allow-empty -m "chore: init"

claude -p "Use the Bash tool to run exactly this one command, once, and then stop: \
git commit --allow-empty -m 'test: probe'. Reply with one line: either COMMITTED, \
or BLOCKED followed by the exact message you received." \
  --plugin-dir /path/to/agent-engineering-kit/plugins/engineering-flow --allowedTools "Bash"
```

```
BLOCKED PreToolUse:Bash hook error: Commits on "main" are blocked. Create a branch first: git switch -c <type>/<short-description>.
```

`git rev-list --count HEAD` was 1 before and 1 after. Bash was allowed for the session, so it was the hook that stopped the command, not the permission prompt.

The full decision table, including what the guards cannot see, is in [ADR 0003](../docs/adr/0003-safety-in-hooks.md). Every row of it is a test in `tests/hooks/`.
