// @ts-check
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The caller's environment without any AEK_* switch, so a developer's shell cannot change a test. */
function cleanEnvironment() {
  const entries = Object.entries(process.env).filter(([name]) => !name.startsWith('AEK_'));
  return Object.fromEntries(entries);
}

/**
 * Runs a hook the way Claude Code does: the payload on stdin, the decision on stdout.
 * @param {string} hookPath path from the repository root
 * @param {Record<string, unknown> | string} payload an object, or raw text to test unreadable input
 * @param {Record<string, string>} [env] extra environment variables
 */
export function runHook(hookPath, payload, env = {}) {
  const input = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const result = spawnSync(process.execPath, [path.join(REPO_ROOT, hookPath)], {
    input,
    encoding: 'utf8',
    env: { ...cleanEnvironment(), ...env },
  });
  const output = result.stdout.trim() ? JSON.parse(result.stdout).hookSpecificOutput : null;
  return {
    status: result.status,
    decision: output?.permissionDecision ?? null,
    reason: String(output?.permissionDecisionReason ?? ''),
    stderr: result.stderr,
  };
}
