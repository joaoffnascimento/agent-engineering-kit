#!/usr/bin/env node
// @ts-check
/**
 * PostToolUse recorder: when a kubectl or helm dry-run finishes without error,
 * remember its signature so the guard can unlock the matching command.
 *
 * It records only what ran and succeeded. A dry-run that failed, was
 * interrupted, or was merely proposed unlocks nothing.
 */
import { recordDryRun } from './lib/dry-run-store.mjs';
import { isGuardOff, readPayload } from './lib/hook-io.mjs';
import { classifyCommand } from './lib/k8s-commands.mjs';
import { listCommands } from './lib/shell.mjs';

/** @param {Record<string, any>} payload */
function didSucceed(payload) {
  const response = payload.tool_response;
  const isResult = typeof response === 'object' && response !== null;
  return isResult && response.interrupted !== true && response.is_error !== true;
}

function main() {
  const payload = readPayload();
  const isRelevant = payload?.tool_name === 'Bash' && payload.hook_event_name === 'PostToolUse';
  if (!payload || !isRelevant || isGuardOff('AEK_K8S_GUARD') || !didSucceed(payload)) {
    return;
  }
  const command = String(payload.tool_input?.command ?? '');
  const cwd = String(payload.cwd ?? process.cwd());
  for (const { words } of listCommands(command, cwd)) {
    const classification = classifyCommand(words);
    if (classification?.kind === 'dry-run') {
      recordDryRun(payload.session_id, classification.unlocks);
    }
  }
}

main();
