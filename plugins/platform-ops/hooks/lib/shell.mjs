// @ts-check
/**
 * Reads a shell command line well enough to guard it.
 *
 * This is a reader, not a shell. Aliases, functions, a program name held in a
 * variable and nested substitutions are not resolved. Guards built on it stop
 * accidents; they do not sandbox a hostile command.
 */
import path from 'node:path';

const OPERATORS = ['&&', '||', ';', '|', '&', '\n', '(', ')'];
const WRAPPERS = new Set([
  'sudo', 'command', 'nohup', 'time', 'exec', 'env', 'timeout', 'xargs', 'watch', 'nice', 'ionice', 'rtk',
]);
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const REDIRECTION = /^\d*(?:>>?|<<?)/;
const BARE_REDIRECTION = /^\d*(?:>>?|<<?)$/;
const SUBSTITUTION = /\$\(([^()]+)\)|`([^`]+)`/g;
const SHELL_SCRIPT_FLAG = /^-[a-z]*c$/;
const MAX_WRAPPER_WORDS = 5;

/**
 * @typedef {{ text: string, isOperator: boolean }} Token
 * @typedef {{ words: string[], cwd: string }} SimpleCommand
 * @typedef {{ tokens: Token[], current: string, hasWord: boolean, quote: string }} ScanState
 */

/** @param {ScanState} state */
function flushWord(state) {
  if (state.hasWord) {
    state.tokens.push({ text: state.current, isOperator: false });
  }
  state.current = '';
  state.hasWord = false;
}

/** @param {ScanState} state @param {string} text */
function appendToWord(state, text) {
  state.current += text;
  state.hasWord = true;
}

/** @param {string} command @param {number} index @param {ScanState} state @returns {number} next index */
function scanQuoted(command, index, state) {
  const char = command[index];
  if (char === state.quote) {
    state.quote = '';
    return index + 1;
  }
  const isEscape = char === '\\' && state.quote === '"' && index + 1 < command.length;
  if (isEscape) {
    appendToWord(state, command[index + 1]);
    return index + 2;
  }
  appendToWord(state, char);
  return index + 1;
}

/** @param {string} command @param {number} index @param {ScanState} state @returns {number} next index */
function scanUnquoted(command, index, state) {
  const char = command[index];
  if (char === '\\' && index + 1 < command.length) {
    const next = command[index + 1];
    if (next !== '\n') {
      appendToWord(state, next);
    }
    return index + 2;
  }
  if (char === "'" || char === '"') {
    state.quote = char;
    state.hasWord = true;
    return index + 1;
  }
  const operator = OPERATORS.find((candidate) => command.startsWith(candidate, index));
  if (operator) {
    flushWord(state);
    state.tokens.push({ text: operator, isOperator: true });
    return index + operator.length;
  }
  if (char === ' ' || char === '\t') {
    flushWord(state);
    return index + 1;
  }
  appendToWord(state, char);
  return index + 1;
}

/**
 * Splits a command line into words and operators, honouring quotes.
 * @param {string} command
 * @returns {Token[]}
 */
export function tokenize(command) {
  /** @type {ScanState} */
  const state = { tokens: [], current: '', hasWord: false, quote: '' };
  let index = 0;
  while (index < command.length) {
    index = state.quote ? scanQuoted(command, index, state) : scanUnquoted(command, index, state);
  }
  flushWord(state);
  return state.tokens;
}

/** @param {string} command @returns {string[][]} */
function splitSegments(command) {
  /** @type {string[][]} */
  const segments = [[]];
  for (const token of tokenize(command)) {
    if (token.isOperator) {
      segments.push([]);
    } else {
      segments[segments.length - 1].push(token.text);
    }
  }
  return segments.filter((segment) => segment.length > 0);
}

/** Drops redirections and leading environment assignments. @param {string[]} words */
function stripNoise(words) {
  /** @type {string[]} */
  const kept = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (BARE_REDIRECTION.test(word)) {
      index += 1;
    } else if (!REDIRECTION.test(word)) {
      kept.push(word);
    }
  }
  const firstReal = kept.findIndex((word) => !ENV_ASSIGNMENT.test(word));
  return firstReal === -1 ? [] : kept.slice(firstReal);
}

/** @param {string} current @param {string | undefined} target */
function resolveDirectory(current, target) {
  const isUnknown = !target || target === '-' || target.startsWith('~') || target.includes('$');
  return isUnknown ? current : path.resolve(current, target);
}

/** @param {string} command @returns {string[]} */
function extractSubstitutions(command) {
  return [...command.matchAll(SUBSTITUTION)].map((match) => match[1] ?? match[2]);
}

/** Follows `sh -c "<script>"` into the script. @param {SimpleCommand} simple @returns {SimpleCommand[]} */
function expandShellScript(simple) {
  const args = invocationOf(simple.words, SHELLS);
  if (!args) {
    return [simple];
  }
  const flagIndex = args.findIndex((arg) => SHELL_SCRIPT_FLAG.test(arg));
  const script = flagIndex === -1 ? undefined : args[flagIndex + 1];
  return script ? listCommands(script, simple.cwd) : [simple];
}

/**
 * Returns the arguments of the first program in `names`, or null when the
 * words do not invoke one. A program is found at the start of the words, or
 * behind a known wrapper such as `sudo` or `timeout 30`.
 * @param {string[]} words
 * @param {Set<string>} names
 * @returns {string[] | null}
 */
export function invocationOf(words, names) {
  const index = words.findIndex((word) => names.has(path.basename(word)));
  if (index === -1) {
    return null;
  }
  if (index === 0) {
    return words.slice(1);
  }
  const isWrapped = WRAPPERS.has(path.basename(words[0])) && index <= MAX_WRAPPER_WORDS;
  return isWrapped ? words.slice(index + 1) : null;
}

/**
 * Lists the simple commands in a command line, in order, each with the
 * directory it would run in. `cd` segments move the directory for what follows.
 * @param {string} command
 * @param {string} cwd
 * @returns {SimpleCommand[]}
 */
export function listCommands(command, cwd) {
  /** @type {SimpleCommand[]} */
  const commands = [];
  let directory = cwd;
  for (const segment of splitSegments(command)) {
    const words = stripNoise(segment);
    if (words.length === 0) {
      continue;
    }
    if (words[0] === 'cd') {
      directory = resolveDirectory(directory, words[1]);
      continue;
    }
    commands.push(...expandShellScript({ words, cwd: directory }));
  }
  for (const inner of extractSubstitutions(command)) {
    commands.push(...listCommands(inner, cwd));
  }
  return commands;
}
