#!/usr/bin/env node
// @ts-check
/**
 * PreToolUse guard for kubectl and helm, on Bash calls.
 *
 *   pass  reads and dry-runs
 *   deny  a mutation with no successful dry-run of the same command on record
 *   ask   a mutation whose dry-run is on record, commands with no dry-run
 *         (exec, edit, rollout restart, config use-context), unknown verbs
 *
 * So the order "dry-run, then a human says yes" is enforced, not requested.
 * Off for one session: AEK_K8S_GUARD=off.
 */
import { findDryRunAgeMinutes } from './lib/dry-run-store.mjs';
import { ask, deny, emit, isGuardOff, readPayload, strictest } from './lib/hook-io.mjs';
import { classifyCommand } from './lib/k8s-commands.mjs';
import { listCommands } from './lib/shell.mjs';

/** @typedef {import('./lib/hook-io.mjs').Verdict} Verdict */
/** @typedef {import('./lib/k8s-commands.mjs').Classification} Classification */

/** @param {Classification | null} classification @param {unknown} sessionId @returns {Verdict | null} */
function verdictFor(classification, sessionId) {
  if (!classification) {
    return null;
  }
  if (classification.kind === 'interactive') {
    return ask(`${classification.label} has no dry-run. Confirm the target context and namespace before it runs.`);
  }
  if (classification.kind === 'unknown') {
    return ask(`${classification.label} is not a command this guard can classify. Confirm before it runs.`);
  }
  if (classification.kind !== 'mutation') {
    return null;
  }
  const age = findDryRunAgeMinutes(sessionId, classification.signature);
  if (age === null) {
    return deny(
      `${classification.label} is blocked: no successful dry-run of this exact command is on record. ` +
      'Run it first with --dry-run=server (kubectl) or with --dry-run or `helm diff` (helm), show the result, then ask for approval.',
    );
  }
  return ask(
    `${classification.label}: dry-run passed ${Math.round(age)} min ago. This changes the cluster. ` +
    'Confirm the context, the namespace and that a rollback is ready.',
  );
}

function main() {
  const payload = readPayload();
  if (!payload || payload.tool_name !== 'Bash' || isGuardOff('AEK_K8S_GUARD')) {
    return;
  }
  const command = String(payload.tool_input?.command ?? '');
  const cwd = String(payload.cwd ?? process.cwd());
  const verdicts = listCommands(command, cwd).map(({ words }) => verdictFor(classifyCommand(words), payload.session_id));
  emit(strictest(verdicts));
}

main();
