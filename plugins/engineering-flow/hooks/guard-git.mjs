#!/usr/bin/env node
// @ts-check
/**
 * PreToolUse guard for git, on Bash calls.
 *
 *   deny  commit on a protected branch, commit with a secret in the diff,
 *         force push, direct push to a protected branch
 *   ask   commands that discard local work git cannot bring back
 *
 * Off for one session: AEK_GIT_GUARD=off. Branch list: AEK_PROTECTED_BRANCHES.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { ask, deny, emit, isGuardOff, readPayload, strictest } from './lib/hook-io.mjs';
import { findSecrets } from './lib/secrets.mjs';
import { invocationOf, listCommands } from './lib/shell.mjs';

/** @typedef {import('./lib/hook-io.mjs').Verdict} Verdict */
/** @typedef {{ subcommand: string, rest: string[], directory: string }} GitCall */

const GIT = new Set(['git']);
const VALUE_OPTIONS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--config-env']);
const DEFAULT_PROTECTED = 'main,master';
const SHORT_FLAGS = /^-[a-zA-Z]+$/;
const MAX_SCANNED_BYTES = 1_000_000;
const DISCARD_REASON = 'This discards local work that git cannot bring back. Confirm before it runs.';

function protectedBranches() {
  const raw = process.env.AEK_PROTECTED_BRANCHES ?? DEFAULT_PROTECTED;
  return new Set(raw.split(',').map((name) => name.trim()).filter(Boolean));
}

/** @param {string[]} args @param {string} cwd @returns {GitCall} */
function parseGit(args, cwd) {
  let directory = cwd;
  let index = 0;
  while (index < args.length && args[index].startsWith('-')) {
    if (args[index] === '-C' && args[index + 1]) {
      directory = path.resolve(directory, args[index + 1]);
    }
    index += VALUE_OPTIONS.has(args[index]) ? 2 : 1;
  }
  return { subcommand: args[index] ?? '', rest: args.slice(index + 1), directory };
}

/**
 * Runs a read-only git query. Returns null when git fails, which is an
 * expected answer here: not a repository, or no commit yet.
 * @param {string} directory @param {string[]} args
 */
function queryGit(directory, args) {
  try {
    const options = /** @type {const} */ ({ encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return execFileSync('git', ['-C', directory, ...args], options).trim();
  } catch {
    return null;
  }
}

/** @param {string} directory */
function currentBranch(directory) {
  return queryGit(directory, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
}

/** @param {string[]} flags @param {string} letter */
function hasShortFlag(flags, letter) {
  return flags.some((flag) => SHORT_FLAGS.test(flag) && flag.includes(letter));
}

/** @param {string} diff @returns {string[]} "kind in file" for each secret on an added line */
function secretsInDiff(diff) {
  /** @type {string[]} */
  const found = [];
  let file = 'unknown file';
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      file = line.slice(4).replace(/^b\//, '');
    } else if (line.startsWith('+')) {
      found.push(...findSecrets(line.slice(1)).map(({ kind }) => `${kind} in ${file}`));
    }
  }
  return [...new Set(found)];
}

/** @param {string} directory @param {string} file @returns {string[]} secrets in a file git does not track yet */
function secretsInNewFile(directory, file) {
  const full = path.join(directory, file);
  try {
    const text = statSync(full).size <= MAX_SCANNED_BYTES ? readFileSync(full, 'utf8') : '';
    return findSecrets(text).map(({ kind }) => `${kind} in ${file}`);
  } catch {
    return []; // gone or unreadable: git add will fail on it too
  }
}

/**
 * The hook runs before the whole command line. In `git add x && git commit`
 * nothing is staged yet, so what is about to be staged is read from disk.
 * @param {GitCall} add
 */
function secretsAboutToBeStaged({ rest, directory }) {
  const paths = rest.filter((arg) => !arg.startsWith('-'));
  const scope = paths.length > 0 ? ['--', ...paths] : [];
  const changed = queryGit(directory, ['diff', '-U0', ...scope]) ?? '';
  const untracked = queryGit(directory, ['ls-files', '--others', '--exclude-standard', ...scope]) ?? '';
  const inNewFiles = untracked.split('\n').filter(Boolean).flatMap((file) => secretsInNewFile(directory, file));
  return [...secretsInDiff(changed), ...inNewFiles];
}

/**
 * @param {GitCall} call
 * @param {GitCall[]} earlierAdds `git add` calls before it on the same line
 * @returns {Verdict | null}
 */
function checkCommit({ rest, directory }, earlierAdds) {
  const branch = currentBranch(directory);
  const hasHistory = queryGit(directory, ['rev-parse', '--verify', '--quiet', 'HEAD']) !== null;
  if (branch && hasHistory && protectedBranches().has(branch)) {
    return deny(`Commits on "${branch}" are blocked. Create a branch first: git switch -c <type>/<short-description>.`);
  }
  const includesUnstaged = rest.includes('--all') || hasShortFlag(rest, 'a');
  const diff = queryGit(directory, includesUnstaged ? ['diff', 'HEAD', '-U0'] : ['diff', '--cached', '-U0']);
  const secrets = [...new Set([...secretsInDiff(diff ?? ''), ...earlierAdds.flatMap(secretsAboutToBeStaged)])];
  if (secrets.length > 0) {
    return deny(`Commit blocked: the diff adds what looks like a secret (${secrets.join('; ')}). Remove it and read it from the environment or a secret manager.`);
  }
  return null;
}

/** @param {string} refspec @param {string | null} branch */
function destinationOf(refspec, branch) {
  const target = refspec.replace(/^\+/, '').split(':').pop() ?? '';
  const name = target.replace(/^refs\/heads\//, '');
  return name === 'HEAD' ? branch : name;
}

/** @param {GitCall} call @returns {Verdict | null} */
function checkPush({ rest, directory }) {
  const flags = rest.filter((arg) => arg.startsWith('-'));
  const refspecs = rest.filter((arg) => !arg.startsWith('-')).slice(1);
  const isForced = flags.includes('--force') || hasShortFlag(flags, 'f') || refspecs.some((spec) => spec.startsWith('+'));
  if (isForced) {
    return deny('Force push is blocked. On your own branch use --force-with-lease, which refuses to overwrite work you have not seen.');
  }
  if (flags.includes('--all') || flags.includes('--mirror')) {
    return ask('This pushes every branch. Confirm that is intended.');
  }
  const branch = currentBranch(directory);
  const targets = refspecs.length > 0 ? refspecs.map((spec) => destinationOf(spec, branch)) : [branch];
  const hit = targets.find((target) => target && protectedBranches().has(target));
  return hit ? deny(`Direct push to "${hit}" is blocked. Push a branch and open a pull request.`) : null;
}

/** @param {GitCall} call @returns {boolean} */
function discardsLocalWork({ subcommand, rest }) {
  const isDryRun = rest.includes('--dry-run') || hasShortFlag(rest, 'n');
  switch (subcommand) {
    case 'reset':
      return rest.includes('--hard');
    case 'clean':
      return !isDryRun && (rest.includes('--force') || hasShortFlag(rest, 'f'));
    case 'checkout':
      return rest.includes('--') || rest.includes('.');
    case 'restore':
      return !rest.includes('--staged') || rest.includes('--worktree');
    case 'stash':
      return rest[0] === 'drop' || rest[0] === 'clear';
    case 'branch':
      return hasShortFlag(rest, 'D');
    default:
      return false;
  }
}

/** @param {GitCall} call @param {GitCall[]} earlier git calls before it on the same line @returns {Verdict | null} */
function checkGit(call, earlier) {
  if (call.subcommand === 'commit') {
    return checkCommit(call, earlier.filter(({ subcommand }) => subcommand === 'add' || subcommand === 'stage'));
  }
  if (call.subcommand === 'push') {
    return checkPush(call);
  }
  return discardsLocalWork(call) ? ask(DISCARD_REASON) : null;
}

function main() {
  const payload = readPayload();
  if (!payload || payload.tool_name !== 'Bash' || isGuardOff('AEK_GIT_GUARD')) {
    return;
  }
  const command = String(payload.tool_input?.command ?? '');
  const cwd = String(payload.cwd ?? process.cwd());
  const calls = listCommands(command, cwd).flatMap(({ words, cwd: directory }) => {
    const args = invocationOf(words, GIT);
    return args ? [parseGit(args, directory)] : [];
  });
  emit(strictest(calls.map((call, index) => checkGit(call, calls.slice(0, index)))));
}

main();
