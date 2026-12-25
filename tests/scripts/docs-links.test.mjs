// @ts-check
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { listFiles } from '../../plugins/skill-lab/skills/skill-audit/scripts/lib/discover.mjs';
import { REPO_ROOT } from '../helpers/run-hook.mjs';

const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g;
const FENCED_BLOCK = /^(`{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm;
// Exhibits are kept verbatim, and eval prompts are inputs for a model, not documentation.
const SKIPPED = [path.join('docs', 'evolution', 'exhibits', '2025-10-always-on-CLAUDE.md'), `${path.sep}evals${path.sep}`];

/** @param {string} file @returns {string[]} local link targets that do not exist */
function brokenLinks(file) {
  const prose = readFileSync(file, 'utf8').replace(FENCED_BLOCK, '');
  return [...prose.matchAll(MARKDOWN_LINK)]
    .map((match) => match[1].split('#')[0])
    .filter((target) => target !== '' && !/^[a-z]+:/i.test(target))
    .filter((target) => !existsSync(path.resolve(path.dirname(file), target)));
}

describe('documentation', () => {
  const files = listFiles(REPO_ROOT)
    .filter((file) => file.endsWith('.md'))
    .filter((file) => !SKIPPED.some((skipped) => file.includes(skipped)));

  it('should have markdown files to check', () => {
    assert.ok(files.length > 20);
  });

  for (const file of files) {
    it(`should have no broken local link: ${path.relative(REPO_ROOT, file)}`, () => {
      assert.deepEqual(brokenLinks(file), []);
    });
  }
});
