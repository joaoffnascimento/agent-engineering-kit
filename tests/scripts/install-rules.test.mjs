// @ts-check
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { makeDirectory } from '../helpers/fixtures.mjs';
import { REPO_ROOT } from '../helpers/run-hook.mjs';

const SCRIPT = path.join(REPO_ROOT, 'scripts', 'install-rules.sh');
const RULE_COUNT = 3;

/** @param {string[]} args */
function install(args) {
  const result = spawnSync(SCRIPT, args, { encoding: 'utf8' });
  return { status: result.status, output: result.stdout, error: result.stderr };
}

describe('install-rules.sh', () => {
  it('should change nothing in a dry run, and say so', () => {
    const target = makeDirectory('aek-rules-');
    const result = install(['--target', target, '--dry-run']);
    assert.equal(result.status, 0);
    assert.match(result.output, /dry run, not done: installed/);
    assert.ok(!existsSync(path.join(target, '.claude')));
  });

  it('should install every rule and leave the README out', () => {
    const target = makeDirectory('aek-rules-');
    assert.equal(install(['--target', target]).status, 0);
    const installed = readdirSync(path.join(target, '.claude', 'rules'));
    assert.equal(installed.length, RULE_COUNT);
    assert.ok(!installed.includes('README.md'));
  });

  it('should leave an identical file alone on a second run', () => {
    const target = makeDirectory('aek-rules-');
    install(['--target', target]);
    const second = install(['--target', target]);
    assert.equal((second.output.match(/^unchanged:/gm) ?? []).length, RULE_COUNT);
  });

  it('should keep a backup of a file that was edited locally', () => {
    const target = makeDirectory('aek-rules-');
    install(['--target', target]);
    const rule = path.join(target, '.claude', 'rules', 'core.md');
    appendFileSync(rule, '\nlocal edit\n');
    install(['--target', target]);
    const backup = readdirSync(path.dirname(rule)).find((name) => name.startsWith('core.md.bak-'));
    assert.ok(backup, 'a backup file exists');
    assert.match(readFileSync(path.join(path.dirname(rule), String(backup)), 'utf8'), /local edit/);
    assert.ok(!readFileSync(rule, 'utf8').includes('local edit'));
  });

  it('should refuse an unknown argument', () => {
    const result = install(['--nope']);
    assert.equal(result.status, 2);
    assert.match(result.error, /unknown argument/);
  });
});
