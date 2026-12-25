// @ts-check
/**
 * High-confidence secret formats. Each one is a fixed, vendor-defined shape, so
 * a match is almost never a false positive. Generic "password = ..." heuristics
 * are left out on purpose: a guard that cries wolf gets switched off.
 */

/** @typedef {{ kind: string, line: number }} SecretFinding */

const PLACEHOLDER = /^(?:password|passwd|pass|secret|changeme|example|token|x+|\*+|<[^>]*>|\$\{?.*|%.*)$/i;

/** @type {Array<{ kind: string, pattern: RegExp, isPlaceholder?: (match: RegExpMatchArray) => boolean }>} */
export const SECRET_PATTERNS = [
  { kind: 'AWS access key id', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { kind: 'private key block', pattern: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/ },
  { kind: 'GitHub token', pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/ },
  { kind: 'Slack token', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { kind: 'Anthropic API key', pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { kind: 'Stripe live key', pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/ },
  { kind: 'Google API key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  {
    kind: 'credential in a URL',
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:([^\s:@/]{6,})@/i,
    isPlaceholder: (match) => PLACEHOLDER.test(match[1]),
  },
];

/**
 * @param {string} text
 * @returns {SecretFinding[]} what was found and where. The secret itself is never returned.
 */
export function findSecrets(text) {
  /** @type {SecretFinding[]} */
  const findings = [];
  text.split('\n').forEach((content, index) => {
    for (const { kind, pattern, isPlaceholder } of SECRET_PATTERNS) {
      const match = content.match(pattern);
      if (match && !isPlaceholder?.(match)) {
        findings.push({ kind, line: index + 1 });
      }
    }
  });
  return findings;
}
