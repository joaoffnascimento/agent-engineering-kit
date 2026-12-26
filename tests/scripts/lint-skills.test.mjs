// @ts-check
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFrontmatter } from '../../plugins/skill-lab/skills/skill-audit/scripts/lib/frontmatter.mjs';
import { lint } from '../../plugins/skill-lab/skills/skill-audit/scripts/lint-skills.mjs';
import { makeDirectory, makePlugin, skillText, writeFile } from '../helpers/fixtures.mjs';

const SKILL = 'skills/demo/SKILL.md';

/** @param {(root: string) => void} arrange @returns {string[]} the codes the linter reports */
function codesFor(arrange) {
  const root = makeDirectory('aek-lint-');
  arrange(root);
  return lint(root).findings.map((finding) => finding.code);
}

describe('parseFrontmatter', () => {
  it('should read folded text, lists, nested keys and booleans', () => {
    const text = ['---', 'name: demo', 'description: >-', '  First line', '  second line.', 'disable-model-invocation: true', 'tools:', '  - Bash', '  - Read', 'metadata:', '  autonomy: read', 'tags: [a, b]', '---', 'Body'].join('\n');
    const { data, body } = parseFrontmatter(text);
    assert.deepEqual(data, {
      name: 'demo',
      description: 'First line second line.',
      'disable-model-invocation': true,
      tools: ['Bash', 'Read'],
      metadata: { autonomy: 'read' },
      tags: ['a', 'b'],
    });
    assert.equal(body, 'Body');
  });

  it('should report a fence that never closes', () => {
    assert.match(String(parseFrontmatter('---\nname: demo\n').error), /never closes/);
  });

  it('should treat a file with no fence as having no frontmatter', () => {
    assert.equal(parseFrontmatter('# Title\n').data, null);
  });
});

describe('lint: skills', () => {
  it('should accept a well-formed skill', () => {
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText())), []);
  });

  it('should reject frontmatter that does not open on line 1', () => {
    const wrapped = `\`\`\`skill\n${skillText()}\n\`\`\`\n`;
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, wrapped)), ['SK01']);
  });

  it('should reject a name that differs from its directory', () => {
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ name: 'other' }))), ['SK02']);
  });

  it('should reject a description that never says when to trigger', () => {
    const description = 'Reviews a diff for correctness and security, with findings tied to lines of the change.';
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ description }))), ['SK03']);
  });

  it('should reject an unquoted description that YAML can cut short', () => {
    const text = '---\nname: demo\ndescription: Reviews a diff. Use when asked for a review of issue #12 or a similar change.\nmetadata:\n  autonomy: read\n---\n\n# Demo\n';
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, text)), ['SK03']);
  });

  it('should reject an entry over budget', () => {
    const body = `# Demo\n\n${'word '.repeat(1200)}\n`;
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ body }))), ['SK04']);
  });

  it('should reject a broken link and an orphan reference', () => {
    const codes = codesFor((root) => {
      writeFile(root, SKILL, skillText({ body: '# Demo\n\nSee [missing](references/missing.md).\n' }));
      writeFile(root, 'skills/demo/references/orphan.md', '# Orphan\n');
    });
    assert.deepEqual(codes, ['SK05', 'SK05']);
  });

  it('should reject a reference that links onward', () => {
    const codes = codesFor((root) => {
      writeFile(root, SKILL, skillText({ body: '# Demo\n\nSee [a](references/a.md) and [b](references/b.md).\n' }));
      writeFile(root, 'skills/demo/references/a.md', 'See [b](b.md).\n');
      writeFile(root, 'skills/demo/references/b.md', '# B\n');
    });
    assert.deepEqual(codes, ['SK06']);
  });

  it('should reject a path that only exists on one machine', () => {
    const body = '# Demo\n\nRead `.claude/agents/demo/AGENT.md` first.\n';
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ body }))), ['SK07']);
  });

  it('should require an autonomy level', () => {
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ autonomy: 'whatever' }))), ['SK08']);
  });

  it('should require a person to start a skill that executes', () => {
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ autonomy: 'execute' }))), ['SK08']);
    const guarded = skillText({ autonomy: 'execute', extra: 'disable-model-invocation: true' });
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, guarded)), []);
  });

  it('should reject a role-play opener', () => {
    const body = '# Demo\n\nYou are a senior reviewer with 20 years of experience.\n';
    assert.deepEqual(codesFor((root) => writeFile(root, SKILL, skillText({ body }))), ['SK09']);
  });
});

describe('lint: evals, agents, rules and plugins', () => {
  it('should require an eval case tagged with the skill when the kit asks for it', () => {
    const arrange = (/** @type {string} */ root, /** @type {string} */ tags) => {
      writeFile(root, 'kit.config.json', JSON.stringify({ requireEvals: true }));
      makePlugin(root, 'demo-plugin');
      writeFile(root, 'plugins/demo-plugin/skills/demo/SKILL.md', skillText());
      writeFile(root, 'plugins/demo-plugin/evals/first/case.yaml', `schema_version: "1.1"\nname: first\ntags: [${tags}]\n`);
    };
    assert.deepEqual(codesFor((root) => arrange(root, 'demo-extra, other')), ['SK10']);
    assert.deepEqual(codesFor((root) => arrange(root, 'other, demo')), []);
  });

  it('should require a forked skill to name its plugin agent with the plugin prefix', () => {
    const agent = '---\nname: helper\ndescription: >-\n  Reads logs and reports what it finds. Use when a task needs a read-only investigation.\ntools: Read, Grep\n---\n\nInvestigate.\n';
    const arrange = (/** @type {string} */ root, /** @type {string} */ agentName) => {
      makePlugin(root, 'demo-plugin');
      writeFile(root, 'plugins/demo-plugin/agents/helper.md', agent);
      writeFile(root, 'plugins/demo-plugin/skills/demo/SKILL.md', skillText({ extra: `context: fork\nagent: ${agentName}` }));
    };
    assert.deepEqual(codesFor((root) => arrange(root, 'helper')), ['SK11']);
    assert.deepEqual(codesFor((root) => arrange(root, 'demo-plugin:missing')), ['SK11']);
    assert.deepEqual(codesFor((root) => arrange(root, 'demo-plugin:helper')), []);
    assert.deepEqual(codesFor((root) => arrange(root, 'general-purpose')), []);
  });

  it('should require an agent to declare its tools', () => {
    const agent = '---\nname: helper\ndescription: >-\n  Reads logs and reports what it finds. Use when a task needs a read-only investigation.\n---\n\nInvestigate.\n';
    assert.deepEqual(codesFor((root) => writeFile(root, 'agents/helper.md', agent)), ['AG02']);
  });

  it('should reject fields that Claude Code ignores on a plugin agent', () => {
    const agent = '---\nname: helper\ndescription: >-\n  Reads logs and reports what it finds. Use when a task needs a read-only investigation.\ntools: Read, Grep\npermissionMode: plan\n---\n\nInvestigate.\n';
    const codes = codesFor((root) => {
      makePlugin(root, 'demo-plugin');
      writeFile(root, 'plugins/demo-plugin/agents/helper.md', agent);
    });
    assert.deepEqual(codes, ['AG04']);
  });

  it('should reject two rules on the same glob and a scoped rule without exceptions', () => {
    const rule = (/** @type {string} */ tail) => `---\npaths:\n  - "**/*.ts"\n---\n\n# Rule\n\n> **Why this exists:** reasons.\n${tail}`;
    const codes = codesFor((root) => {
      writeFile(root, 'rules/a.md', rule('\n## Exceptions\n\n- None yet.\n'));
      writeFile(root, 'rules/b.md', rule(''));
    });
    assert.deepEqual(codes.sort(), ['RU03', 'RU04']);
  });

  it('should reject a hook that points at a missing script and a plugin missing from the marketplace', () => {
    const codes = codesFor((root) => {
      makePlugin(root, 'demo-plugin');
      const hooks = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/hooks/missing.mjs"' }] }] } };
      writeFile(root, 'plugins/demo-plugin/hooks/hooks.json', JSON.stringify(hooks));
      writeFile(root, '.claude-plugin/marketplace.json', JSON.stringify({ name: 'demo', plugins: [] }));
    });
    assert.deepEqual(codes.sort(), ['PL02', 'PL03']);
  });
});
