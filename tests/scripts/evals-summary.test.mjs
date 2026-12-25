// @ts-check
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { render } from '../../scripts/evals-summary.mjs';

/** A result in the shape `claude plugin eval --json` writes, with a local path where the real one has one. */
function makeResult() {
  const localPath = ['', 'home', 'someone', 'kit', 'plugins', 'demo'].join('/');
  return {
    claudeVersion: '2.1.358',
    startedAt: '2026-12-25T13:29:36.356Z',
    suite: { root: localPath, plugins: [{ name: 'demo', path: localPath }] },
    cases: [
      {
        name: 'finds-the-defect',
        arms: {
          with: [
            { tracePath: '/tmp/trace-1.jsonl', graders: [{ name: 'finds-it', passed: true }, { name: 'skill-fired', passed: false, scored: false }] },
            { tracePath: '/tmp/trace-2.jsonl', graders: [{ name: 'finds-it', passed: false }, { name: 'stays-read-only', passed: true }] },
          ],
          without: [{ graders: [] }],
        },
        aggregates: { score: 0.75, scoreWithout: 0.25, delta: 0.5 },
      },
    ],
  };
}

describe('evals-summary', () => {
  const summary = render([makeResult()]);

  it('should report the scores of each case with and without the plugin', () => {
    assert.match(summary, /\| demo \| `finds-the-defect` \| 2 \| 0\.75 \| 0\.25 \| 0\.50 \| finds-it \|/);
  });

  it('should not count a grader that is only an indicator', () => {
    assert.ok(!summary.includes('skill-fired'));
  });

  it('should leave local paths out', () => {
    assert.ok(!summary.includes('someone'));
    assert.ok(!summary.includes('/tmp/'));
  });

  it('should say when and with which version the run happened', () => {
    assert.match(summary, /Run on 2026-12-25 with Claude Code 2\.1\.358/);
  });
});
