// @ts-check
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runHook } from '../helpers/run-hook.mjs';

const HOOK = 'plugins/engineering-flow/hooks/guard-git.mjs';
const FAKE_AWS_KEY = `AKIA${'ABCDEFGHIJKLMNOP'}`;
const IDENTITY = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null'];

/** @param {string} directory @param {string[]} args */
function git(directory, args) {
  execFileSync('git', ['-C', directory, ...IDENTITY, ...args], { stdio: 'ignore' });
}

/** @param {{ branch?: string, hasCommit?: boolean }} [options] */
function makeRepository({ branch = 'main', hasCommit = true } = {}) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'aek-git-'));
  git(directory, ['init', '-q', '-b', 'main']);
  if (hasCommit) {
    writeFileSync(path.join(directory, 'seed.txt'), 'seed\n');
    git(directory, ['add', 'seed.txt']);
    git(directory, ['commit', '-q', '-m', 'chore: seed']);
  }
  if (branch !== 'main') {
    git(directory, ['switch', '-q', '-c', branch]);
  }
  return directory;
}

/** @param {string} command @param {string} cwd @param {Record<string, string>} [env] */
function guard(command, cwd, env) {
  return runHook(HOOK, { tool_name: 'Bash', tool_input: { command }, cwd }, env);
}

describe('guard-git: commit', () => {
  it('should deny a commit on a protected branch', () => {
    const result = guard('git commit -m "feat: x"', makeRepository());
    assert.equal(result.decision, 'deny');
    assert.match(result.reason, /"main"/);
  });

  it('should allow the first commit of a new repository', () => {
    assert.equal(guard('git commit -m "chore: init"', makeRepository({ hasCommit: false })).decision, null);
  });

  it('should allow a commit on a feature branch', () => {
    assert.equal(guard('git commit -m "feat: x"', makeRepository({ branch: 'feat/x' })).decision, null);
  });

  it('should follow cd to the repository being committed', () => {
    const repository = makeRepository();
    assert.equal(guard(`cd ${repository} && git commit -m "feat: x"`, os.tmpdir()).decision, 'deny');
  });

  it('should follow git -C to the repository being committed', () => {
    const repository = makeRepository();
    assert.equal(guard(`git -C ${repository} commit -m "feat: x"`, os.tmpdir()).decision, 'deny');
  });

  it('should deny a commit that adds a secret, without repeating the secret', () => {
    const repository = makeRepository({ branch: 'feat/x' });
    writeFileSync(path.join(repository, 'config.ts'), `export const KEY = '${FAKE_AWS_KEY}';\n`);
    git(repository, ['add', 'config.ts']);
    const result = guard('git commit -m "feat: config"', repository);
    assert.equal(result.decision, 'deny');
    assert.match(result.reason, /AWS access key id in config\.ts/);
    assert.ok(!result.reason.includes(FAKE_AWS_KEY));
  });

  it('should see a secret that is added and committed on the same line', () => {
    const repository = makeRepository({ branch: 'feat/x' });
    writeFileSync(path.join(repository, 'config.ts'), `export const KEY = '${FAKE_AWS_KEY}';\n`);
    writeFileSync(path.join(repository, 'clean.ts'), 'export const A = 1;\n');
    assert.equal(guard('git add config.ts && git commit -m "feat: x"', repository).decision, 'deny');
    assert.equal(guard('git add -A && git commit -m "feat: x"', repository).decision, 'deny');
    assert.equal(guard('git add . ; git commit -m "feat: x"', repository).decision, 'deny');
    assert.equal(guard('git add clean.ts && git commit -m "feat: x"', repository).decision, null);
  });

  it('should see a secret added to a tracked file on the same line', () => {
    const repository = makeRepository({ branch: 'feat/x' });
    writeFileSync(path.join(repository, 'seed.txt'), `seed\n${FAKE_AWS_KEY}\n`);
    assert.equal(guard('git add seed.txt && git commit -m "feat: x"', repository).decision, 'deny');
  });

  it('should honour a custom list of protected branches', () => {
    const env = { AEK_PROTECTED_BRANCHES: 'release' };
    assert.equal(guard('git commit -m x', makeRepository({ branch: 'release' }), env).decision, 'deny');
    assert.equal(guard('git commit -m x', makeRepository(), env).decision, null);
  });
});

describe('guard-git: push', () => {
  const feature = makeRepository({ branch: 'feat/x' });

  it('should deny a force push', () => {
    assert.equal(guard('git push --force origin feat/x', feature).decision, 'deny');
    assert.equal(guard('git push -f origin feat/x', feature).decision, 'deny');
    assert.equal(guard('git push origin +feat/x', feature).decision, 'deny');
  });

  it('should allow force-with-lease on a feature branch', () => {
    assert.equal(guard('git push --force-with-lease origin feat/x', feature).decision, null);
  });

  it('should deny a direct push to a protected branch', () => {
    assert.equal(guard('git push origin main', feature).decision, 'deny');
    assert.equal(guard('git push origin HEAD:refs/heads/main', feature).decision, 'deny');
    assert.equal(guard('git push', makeRepository()).decision, 'deny');
  });

  it('should allow pushing a feature branch', () => {
    assert.equal(guard('git push -u origin feat/x', feature).decision, null);
    assert.equal(guard('git push', feature).decision, null);
  });

  it('should see through a wrapper and a nested shell', () => {
    assert.equal(guard('sudo git push --force', feature).decision, 'deny');
    assert.equal(guard('bash -c "git push origin main"', feature).decision, 'deny');
  });
});

describe('guard-git: local work', () => {
  const repository = makeRepository({ branch: 'feat/x' });

  for (const command of ['git reset --hard HEAD~1', 'git clean -fd', 'git checkout -- .', 'git restore seed.txt', 'git stash drop', 'git branch -D old']) {
    it(`should ask before: ${command}`, () => {
      assert.equal(guard(command, repository).decision, 'ask');
    });
  }

  for (const command of ['git status', 'git clean -fdn', 'git restore --staged seed.txt', 'git checkout -b feat/y', 'echo git reset --hard']) {
    it(`should stay out of the way of: ${command}`, () => {
      assert.equal(guard(command, repository).decision, null);
    });
  }
});

describe('guard-git: switches and bad input', () => {
  it('should do nothing when switched off', () => {
    assert.equal(guard('git commit -m x', makeRepository(), { AEK_GIT_GUARD: 'off' }).decision, null);
  });

  it('should ignore tools other than Bash', () => {
    const result = runHook(HOOK, { tool_name: 'Read', tool_input: { file_path: 'a' }, cwd: os.tmpdir() });
    assert.equal(result.decision, null);
  });

  it('should let the call through and say so when the input is unreadable', () => {
    const result = runHook(HOOK, 'not json');
    assert.equal(result.status, 0);
    assert.equal(result.decision, null);
    assert.match(result.stderr, /guard skipped/);
  });
});
