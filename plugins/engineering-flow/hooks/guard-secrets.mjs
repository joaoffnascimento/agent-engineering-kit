#!/usr/bin/env node
// @ts-check
/**
 * PreToolUse guard for file writes: denies a Write or Edit whose new content
 * carries a secret in a vendor-defined format.
 *
 * Off for one session: AEK_SECRET_GUARD=off.
 */
import { deny, emit, isGuardOff, readPayload } from './lib/hook-io.mjs';
import { findSecrets } from './lib/secrets.mjs';

/** @param {Record<string, any>} input the tool input of Write, Edit, MultiEdit or NotebookEdit */
function newTextOf(input) {
  const edits = Array.isArray(input.edits) ? input.edits.map((edit) => edit?.new_string) : [];
  const parts = [input.content, input.new_string, input.new_source, ...edits];
  return parts.filter((part) => typeof part === 'string').join('\n');
}

function main() {
  const payload = readPayload();
  if (!payload || isGuardOff('AEK_SECRET_GUARD')) {
    return;
  }
  const findings = findSecrets(newTextOf(payload.tool_input ?? {}));
  if (findings.length === 0) {
    return;
  }
  const kinds = [...new Set(findings.map(({ kind }) => kind))].join(', ');
  const lines = [...new Set(findings.map(({ line }) => line))].join(', ');
  emit(deny(
    `Write blocked: the new content carries what looks like a secret (${kinds}; line ${lines} of the new text). ` +
    'Read it from the environment or a secret manager. For a test fixture, build the value at runtime.',
  ));
}

main();
