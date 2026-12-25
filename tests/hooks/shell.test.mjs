// @ts-check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { invocationOf, listCommands, tokenize } from '../../plugins/engineering-flow/hooks/lib/shell.mjs';
import { REPO_ROOT } from '../helpers/run-hook.mjs';

const GIT = new Set(['git']);
const SHARED_FILES = ['shell.mjs', 'hook-io.mjs'];

/** @param {string} command */
function wordsOf(command) {
  return listCommands(command, '/work').map(({ words }) => words.join(' '));
}

describe('tokenize', () => {
  it('should keep a quoted operator inside its word', () => {
    const tokens = tokenize(`git commit -m "fix: a && b"`);
    assert.deepEqual(tokens.map((token) => token.text), ['git', 'commit', '-m', 'fix: a && b']);
  });

  it('should split on operators outside quotes', () => {
    const operators = tokenize('a && b || c; d | e').filter((token) => token.isOperator);
    assert.deepEqual(operators.map((token) => token.text), ['&&', '||', ';', '|']);
  });

  it('should join a line continued with a backslash', () => {
    assert.deepEqual(wordsOf('git push \\\n  origin main'), ['git push origin main']);
  });
});

describe('listCommands', () => {
  it('should move the directory after cd', () => {
    const [command] = listCommands('cd services/api && git status', '/work');
    assert.equal(command.cwd, path.resolve('/work', 'services/api'));
  });

  it('should keep the directory when cd target is not a literal path', () => {
    const [command] = listCommands('cd "$HOME" && git status', '/work');
    assert.equal(command.cwd, '/work');
  });

  it('should drop environment assignments and redirections', () => {
    assert.deepEqual(wordsOf('FOO=1 git status > out.txt 2>/dev/null'), ['git status']);
  });

  it('should follow sh -c into the script', () => {
    assert.deepEqual(wordsOf(`bash -lc "git push origin main"`), ['git push origin main']);
  });

  it('should list a command substitution inside double quotes', () => {
    assert.ok(wordsOf('echo "$(git rev-parse HEAD)"').includes('git rev-parse HEAD'));
  });
});

describe('invocationOf', () => {
  it('should find the program behind a wrapper', () => {
    assert.deepEqual(invocationOf(['sudo', '-u', 'root', 'git', 'push'], GIT), ['push']);
  });

  it('should ignore a program that is only mentioned', () => {
    assert.equal(invocationOf(['echo', 'git', 'push'], GIT), null);
  });
});

describe('shared hook library', () => {
  for (const file of SHARED_FILES) {
    it(`should be byte-identical in both plugins: ${file}`, () => {
      const read = (/** @type {string} */ plugin) => readFileSync(path.join(REPO_ROOT, 'plugins', plugin, 'hooks', 'lib', file), 'utf8');
      assert.equal(read('platform-ops'), read('engineering-flow'));
    });
  }
});
