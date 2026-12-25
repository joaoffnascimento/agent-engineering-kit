// @ts-check
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { makeDirectory, writeFile } from '../helpers/fixtures.mjs';
import { REPO_ROOT } from '../helpers/run-hook.mjs';

const SCRIPT = path.join(REPO_ROOT, 'scripts', 'scrub-check.mjs');
const FAKE_AWS_KEY = `AKIA${'ABCDEFGHIJKLMNOP'}`;
// Built at runtime: a literal here would be flagged by the very check under test.
const FAKE_ACCOUNT = '1234567890'.padEnd(12, '12');
const FAKE_HOME_PATH = ['', 'home', 'someone', 'project', 'file'].join('/');
const FAKE_EMAIL = ['person', 'company.io'].join('@');

/** @param {Record<string, string>} files @returns {{ status: number | null, output: string }} */
function scrub(files) {
  const root = makeDirectory('aek-scrub-');
  execFileSync('git', ['-C', root, 'init', '-q'], { stdio: 'ignore' });
  for (const [name, content] of Object.entries(files)) {
    writeFile(root, name, content);
  }
  const result = spawnSync(process.execPath, [SCRIPT, root], { encoding: 'utf8' });
  return { status: result.status, output: result.stdout };
}

describe('scrub-check', () => {
  it('should pass a clean repository', () => {
    const result = scrub({ 'README.md': '# Demo\n\nContact: someone@example.com\n' });
    assert.equal(result.status, 0);
    assert.match(result.output, /^ok: 1 files clean/);
  });

  it('should fail on a secret and never print it', () => {
    const result = scrub({ 'config.ts': `const key = '${FAKE_AWS_KEY}';\n` });
    assert.equal(result.status, 1);
    assert.match(result.output, /config\.ts:1 {2}secret: AWS access key id/);
    assert.ok(!result.output.includes(FAKE_AWS_KEY));
  });

  it('should fail on a cloud account id, a home path and a real e-mail domain', () => {
    const content = [`image: ${FAKE_ACCOUNT}.dkr.ecr.us-east-1.amazonaws.com/web`, `path: ${FAKE_HOME_PATH}`, `owner: ${FAKE_EMAIL}`].join('\n');
    const result = scrub({ 'deploy.yaml': content });
    assert.equal(result.status, 1);
    assert.match(result.output, /deploy\.yaml:1 {2}cloud account id in a registry address/);
    assert.match(result.output, /deploy\.yaml:2 {2}home directory path/);
    assert.match(result.output, /deploy\.yaml:3 {2}e-mail address outside the example domains/);
  });

  it('should apply local terms without printing them', () => {
    const result = scrub({ '.scrub-terms.local': '# local\nacme-corp\n', '.gitignore': '.scrub-terms.local\n', 'notes.md': 'Deployed for ACME-Corp last week.\n' });
    assert.equal(result.status, 1);
    assert.match(result.output, /notes\.md:1 {2}local term #1/);
    assert.ok(!/acme/i.test(result.output.replace('notes.md', '')));
  });

  it('should skip files that git ignores', () => {
    const result = scrub({ '.gitignore': 'private/\n', 'private/key.txt': FAKE_AWS_KEY });
    assert.equal(result.status, 0);
  });
});
