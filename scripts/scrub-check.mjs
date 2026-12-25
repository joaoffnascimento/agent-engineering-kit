#!/usr/bin/env node
// @ts-check
/**
 * Fails when a file that would be published carries something that should not
 * leave a machine or an organisation.
 *
 *   node scripts/scrub-check.mjs [directory]
 *
 * Built-in checks are generic: secrets in vendor formats, cloud account ids,
 * home-directory paths, e-mail addresses outside example domains.
 * Organisation terms go in `.scrub-terms.local`, one case-insensitive regular
 * expression per line. That file is git-ignored on purpose: a public list of
 * what must stay private would itself leak it.
 *
 * Findings name the file, the line and the kind. The matched text is not printed.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findSecrets } from '../plugins/engineering-flow/hooks/lib/secrets.mjs';

const TERMS_FILE = '.scrub-terms.local';
const CONFIG_FILE = 'kit.config.json';
const EXIT_FINDINGS = 1;
const RESERVED_EMAIL_DOMAINS = ['example.com', 'example.org', 'example.net', 'example.invalid'];
const EMAIL =/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;

const GENERIC_PATTERNS = [
  { kind: 'cloud account id in a registry address', pattern: /\b\d{12}\.dkr\.ecr\./ },
  { kind: 'cloud account id in a resource name', pattern: /\barn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:\d{12}:/ },
  { kind: 'home directory path', pattern: /(?:\/home|\/Users)\/(?!user\b|runner\b)[A-Za-z0-9._-]+\// },
];

/** @typedef {{ file: string, line: number, kind: string }} Finding */

/** @param {string} root @returns {string[]} files git would publish: tracked, plus new files that are not ignored */
function publishableFiles(root) {
  const output = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' });
  return output.split('\n').filter(Boolean);
}

/** @param {string} root */
function loadSettings(root) {
  const file = path.join(root, CONFIG_FILE);
  const scrub = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).scrub ?? {} : {};
  const allowEmailDomains = new Set([...RESERVED_EMAIL_DOMAINS, ...(scrub.allowEmailDomains ?? [])]);
  return { allowEmailDomains, skipPaths: new Set(scrub.skipPaths ?? []) };
}

/** @param {string} root @returns {RegExp[]} */
function loadLocalTerms(root) {
  const file = path.join(root, TERMS_FILE);
  if (!existsSync(file)) {
    return [];
  }
  const lines = readFileSync(file, 'utf8').split('\n').map((line) => line.trim());
  return lines.filter((line) => line !== '' && !line.startsWith('#')).map((line) => new RegExp(line, 'i'));
}

/**
 * @param {string} content one line of a file
 * @param {Set<string>} allowedDomains
 * @param {RegExp[]} localTerms
 * @returns {string[]} kinds found on the line
 */
function kindsOnLine(content, allowedDomains, localTerms) {
  const kinds = GENERIC_PATTERNS.filter(({ pattern }) => pattern.test(content)).map(({ kind }) => kind);
  const hasForeignEmail = [...content.matchAll(EMAIL)].some((match) => !allowedDomains.has(match[1].toLowerCase()));
  if (hasForeignEmail) {
    kinds.push('e-mail address outside the example domains');
  }
  localTerms.forEach((term, index) => {
    if (term.test(content)) {
      kinds.push(`local term #${index + 1}`);
    }
  });
  return kinds;
}

/** @param {string} root @param {string} file @param {ReturnType<typeof loadSettings>} settings @param {RegExp[]} localTerms @returns {Finding[]} */
function scanFile(root, file, settings, localTerms) {
  const text = readFileSync(path.join(root, file), 'utf8');
  if (text.includes('\u0000')) {
    return [];
  }
  const secrets = findSecrets(text).map(({ kind, line }) => ({ file, line, kind: `secret: ${kind}` }));
  const others = text.split('\n').flatMap((content, index) =>
    kindsOnLine(content, settings.allowEmailDomains, localTerms).map((kind) => ({ file, line: index + 1, kind })));
  return [...secrets, ...others];
}

function main() {
  const root = path.resolve(process.argv[2] ?? '.');
  const settings = loadSettings(root);
  const localTerms = loadLocalTerms(root);
  const files = publishableFiles(root).filter((file) => !settings.skipPaths.has(file) && existsSync(path.join(root, file)));
  const findings = files.flatMap((file) => scanFile(root, file, settings, localTerms));
  for (const { file, line, kind } of findings) {
    console.log(`${file}:${line}  ${kind}`);
  }
  const scope = localTerms.length > 0 ? `generic checks and ${localTerms.length} local term(s)` : `generic checks only (no ${TERMS_FILE})`;
  console.log(findings.length === 0 ? `ok: ${files.length} files clean; ${scope}` : `\n${findings.length} finding(s) in ${files.length} files; ${scope}`);
  process.exit(findings.length === 0 ? 0 : EXIT_FINDINGS);
}

main();
