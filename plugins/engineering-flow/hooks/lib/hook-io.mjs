// @ts-check
/**
 * Input and output for Claude Code hooks.
 *
 * Failure policy: a guard that cannot read its input lets the call through and
 * says so on stderr, because a broken guard must not lock a session. A guard
 * that reads the input but cannot classify the command asks the human.
 */
import { readFileSync } from 'node:fs';

const STDIN = 0;
const RANK = { ask: 1, deny: 2 };

/**
 * @typedef {{ decision: 'ask' | 'deny', reason: string }} Verdict
 */

/** @returns {Record<string, any> | null} the hook payload, or null when stdin is not valid JSON */
export function readPayload() {
  try {
    return JSON.parse(readFileSync(STDIN, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    process.stderr.write(`agent-engineering-kit: hook input unreadable, guard skipped (${detail})\n`);
    return null;
  }
}

/** @param {string} reason @returns {Verdict} */
export function deny(reason) {
  return { decision: 'deny', reason };
}

/** @param {string} reason @returns {Verdict} */
export function ask(reason) {
  return { decision: 'ask', reason };
}

/**
 * @param {Array<Verdict | null>} verdicts
 * @returns {Verdict | null} the strictest verdict: deny over ask over none
 */
export function strictest(verdicts) {
  /** @type {Verdict | null} */
  let worst = null;
  for (const verdict of verdicts) {
    if (verdict && (!worst || RANK[verdict.decision] > RANK[worst.decision])) {
      worst = verdict;
    }
  }
  return worst;
}

/** Prints the decision Claude Code reads. No verdict prints nothing: the normal permission flow applies. */
export function emit(/** @type {Verdict | null} */ verdict) {
  if (!verdict) {
    return;
  }
  const output = {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: verdict.decision,
      permissionDecisionReason: verdict.reason,
    },
  };
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

/** @param {string} variable name of the environment variable that turns a guard off */
export function isGuardOff(variable) {
  return (process.env[variable] ?? '').trim().toLowerCase() === 'off';
}
