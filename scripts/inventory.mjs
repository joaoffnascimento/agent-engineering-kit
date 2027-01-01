#!/usr/bin/env node
// @ts-check
/**
 * Generates the numbers this repository quotes, from the files themselves:
 * docs/inventory.md, and the block between the inventory markers in README.md.
 *
 *   node scripts/inventory.mjs --write    regenerate both
 *   node scripts/inventory.mjs --check    exit 1 when either is stale
 *
 * Token counts are estimates (characters divided by charsPerToken). They are
 * good for comparing two files, not for billing.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discover, listFiles, loadConfig, pluginRootOf } from '../plugins/skill-lab/skills/skill-audit/scripts/lib/discover.mjs';
import { parseFrontmatter } from '../plugins/skill-lab/skills/skill-audit/scripts/lib/frontmatter.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INVENTORY = path.join(ROOT, 'docs', 'inventory.md');
const README = path.join(ROOT, 'README.md');
const README_BLOCK = /(<!-- inventory:start -->\n)[\s\S]*?(<!-- inventory:end -->)/;
const EXIT_STALE = 1;
const config = loadConfig(ROOT);

/** @typedef {ReturnType<typeof collect>} Facts */

/** @param {number} chars */
function tokens(chars) {
  return Math.round(chars / config.charsPerToken).toLocaleString('en-US');
}

/** @param {string} file */
function read(file) {
  return readFileSync(file, 'utf8');
}

/** @param {string[]} header @param {string[][]} rows */
function table(header, rows) {
  const line = (/** @type {string[]} */ cells) => `| ${cells.join(' | ')} |`;
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n');
}

/** @param {string} file absolute path to a SKILL.md */
function describeSkill(file) {
  const { data, body } = parseFrontmatter(read(file));
  const references = listFiles(path.join(path.dirname(file), 'references'));
  return {
    plugin: path.basename(pluginRootOf(file) ?? ''),
    name: String(data?.name ?? ''),
    description: String(data?.description ?? ''),
    autonomy: String(/** @type {Record<string, unknown>} */ (data?.metadata ?? {}).autonomy ?? ''),
    startedBy: data?.['disable-model-invocation'] === true ? 'a person only' : 'a person or the model',
    entryChars: body.length,
    referenceCount: references.length,
    referenceChars: references.reduce((sum, reference) => sum + read(reference).length, 0),
  };
}

/** @param {string[]} pluginRoots @returns {string[][]} one row per hook command */
function hookRows(pluginRoots) {
  return pluginRoots.flatMap((pluginRoot) => {
    const file = path.join(pluginRoot, 'hooks', 'hooks.json');
    const events = existsSync(file) ? JSON.parse(read(file)).hooks : {};
    return Object.entries(events).flatMap(([event, groups]) => groups.flatMap((/** @type {any} */ group) =>
      group.hooks.map((/** @type {{ command: string }} */ hook) => [path.basename(pluginRoot), event, `\`${group.matcher}\``, `\`${path.basename(hook.command.replace(/"/g, ''))}\``])));
  });
}

/** @param {string[]} pluginRoots @returns {string[][]} one row per eval case */
function evalRows(pluginRoots) {
  return pluginRoots.flatMap((pluginRoot) => {
    const cases = listFiles(path.join(pluginRoot, 'evals')).filter((file) => path.basename(file) === 'case.yaml');
    return cases.map((file) => {
      const text = read(file);
      const graders = listFiles(path.join(path.dirname(file), 'graders')).map((grader) => String(parseFrontmatter(read(grader)).data?.type ?? ''));
      const judged = graders.filter((type) => type === 'llm' || type === 'baseline').length;
      const tags = text.match(/^tags:\s*\[(.*)\]/m)?.[1] ?? '';
      const description = text.match(/^description:\s*(.*)$/m)?.[1] ?? '';
      return [path.basename(pluginRoot), `\`${path.basename(path.dirname(file))}\``, tags, String(graders.length - judged), String(judged), description];
    });
  });
}

/**
 * What Claude Code itself projects as always in context. The figures are
 * measured with the CLI and recorded in kit.config.json, because the CLI is
 * not available where this script must run. The rule is not part of a plugin,
 * so it stays an estimate.
 * @param {number} ruleChars
 */
function projectedByClaudeCode(ruleChars) {
  const measured = config.measured;
  if (!measured) {
    return null;
  }
  const descriptions = Object.values(measured.descriptionTokens).reduce((sum, value) => sum + Number(value), 0);
  const rule = Math.round(ruleChars / config.charsPerToken);
  return {
    version: String(measured.claudeCodeVersion),
    date: String(measured.date),
    overhead: Number(measured.skillSystemOverheadTokens),
    probe: measured.overheadProbeTokens.map((/** @type {number} */ value) => value.toLocaleString('en-US')).join(', '),
    descriptions,
    rule,
    total: Number(measured.skillSystemOverheadTokens) + descriptions + rule,
  };
}

/** Reads everything the two generated outputs need, once. */
function collect() {
  const found = discover(ROOT);
  const skills = found.skills.map(describeSkill);
  const agentDescriptionChars = found.agents.reduce((sum, file) => sum + String(parseFrontmatter(read(file)).data?.description ?? '').length, 0);
  const ruleRows = config.alwaysOnRules.map((rule) => ({ label: `\`${rule}\``, chars: read(path.join(ROOT, rule)).length }));
  const descriptionChars = skills.reduce((sum, skill) => sum + skill.description.length, 0) + agentDescriptionChars;
  const alwaysRows = [...ruleRows, { label: `descriptions of ${skills.length} skill(s) and ${found.agents.length} agent(s)`, chars: descriptionChars }];
  const exhibit = config.exhibits?.before ? path.join(ROOT, config.exhibits.before) : '';
  const ruleChars = ruleRows.reduce((sum, row) => sum + row.chars, 0);
  return {
    skills,
    agentCount: found.agents.length,
    alwaysRows,
    alwaysChars: alwaysRows.reduce((sum, row) => sum + row.chars, 0),
    projected: projectedByClaudeCode(ruleChars),
    beforeChars: exhibit && existsSync(exhibit) ? read(exhibit).length : 0,
    scopedRules: found.rules.filter((file) => !config.alwaysOnRules.includes(path.relative(ROOT, file))),
    ruleCount: found.rules.length,
    hooks: hookRows(found.plugins),
    evals: evalRows(found.plugins),
  };
}

/** @param {Facts} facts */
function beforeAndAfter(facts) {
  if (facts.beforeChars === 0) {
    return '';
  }
  return [
    '### Before and after',
    '',
    table(['', 'Characters', 'Tokens (est.)'], [
      [`Before: one always-on file (\`${config.exhibits.before}\`)`, facts.beforeChars.toLocaleString('en-US'), tokens(facts.beforeChars)],
      ['After: the text this kit keeps always in context', facts.alwaysChars.toLocaleString('en-US'), tokens(facts.alwaysChars)],
    ]),
    '',
    projectionNote(facts),
    '',
  ].join('\n');
}

/** @param {Facts} facts @returns {string} the measured figures, and the share they give */
function projectionNote(facts) {
  const projected = facts.projected;
  if (!projected) {
    return `The text always in context is ${sharePercent(facts.alwaysChars / config.charsPerToken, facts)}% of what it was.`;
  }
  return [
    '### As Claude Code projects it',
    '',
    `Measured with \`claude plugin details\` on version ${projected.version}, on ${projected.date}. The estimate above counts only the text this kit wrote. Claude Code also pays a fixed cost for having any skill installed, which the old single file did not.`,
    '',
    table(['Part', 'Tokens'], [
      ['Fixed cost of the skill system, paid once', projected.overhead.toLocaleString('en-US')],
      [`Descriptions of the ${facts.skills.length} skills and ${facts.agentCount} agents`, projected.descriptions.toLocaleString('en-US')],
      ['`rules/core.md` (estimate: a rule is not part of a plugin)', projected.rule.toLocaleString('en-US')],
      ['**Total**', projected.total.toLocaleString('en-US')],
    ]),
    '',
    `Counted this way, the always-on context is ${sharePercent(projected.total, facts)}% of what it was. The fixed cost was isolated by measuring one plugin with one, two and three copies of the same skill: ${projected.probe} tokens.`,
  ].join('\n');
}

/** @param {number} tokenCount @param {Facts} facts @returns {string} share of the "before" figure, in percent */
function sharePercent(tokenCount, facts) {
  return ((tokenCount / (facts.beforeChars / config.charsPerToken)) * 100).toFixed(0);
}

/** @param {Facts} facts @returns {string} docs/inventory.md */
function renderInventory(facts) {
  const alwaysRows = [...facts.alwaysRows, { label: '**Total**', chars: facts.alwaysChars }];
  return [
    '# Inventory and context budget',
    '',
    '<!-- Generated by scripts/inventory.mjs. Do not edit: run `npm run inventory`. -->',
    '',
    `Token figures are estimates: characters divided by ${config.charsPerToken}.`,
    '',
    '## Always in context',
    '',
    table(['Item', 'Characters', 'Tokens (est.)'], alwaysRows.map((row) => [row.label, row.chars.toLocaleString('en-US'), tokens(row.chars)])),
    '',
    beforeAndAfter(facts),
    '## Skills',
    '',
    'Autonomy: **read** only inspects; **propose** writes a plan or a draft and stops; **execute** changes something outside the conversation and can only be started by a person.',
    '',
    table(['Plugin', 'Skill', 'Autonomy', 'Started by', 'Entry tokens (est.)', 'References', 'Reference tokens (est.)'],
      facts.skills.map((skill) => [skill.plugin, `\`${skill.name}\``, skill.autonomy, skill.startedBy, tokens(skill.entryChars), String(skill.referenceCount), tokens(skill.referenceChars)])),
    '',
    '## Scoped rules',
    '',
    table(['Rule', 'Loads for', 'Tokens (est.)'], facts.scopedRules.map((file) => {
      const { data, body } = parseFrontmatter(read(file));
      return [`\`${path.relative(ROOT, file)}\``, `\`${/** @type {string[]} */ (data?.paths ?? []).join('`, `')}\``, tokens(body.length)];
    })),
    '',
    '## Hooks',
    '',
    table(['Plugin', 'Event', 'Matcher', 'Script'], facts.hooks),
    '',
    '## Eval cases',
    '',
    'Deterministic graders check a pattern or a tool call. Judged graders are scored by a model against a written rubric.',
    '',
    table(['Plugin', 'Case', 'Covers', 'Deterministic graders', 'Judged graders', 'What it checks'], facts.evals),
    '',
  ].join('\n');
}

/** @param {Facts} facts @returns {string} the block that goes between the markers in README.md */
function renderReadmeBlock(facts) {
  const rows = [
    ['Before: one rules file, loaded whole (estimate)', tokens(facts.beforeChars)],
    [`This kit: the text of one rule and ${facts.skills.length + facts.agentCount} descriptions (estimate)`, tokens(facts.alwaysChars)],
  ];
  const projected = facts.projected;
  if (projected) {
    rows.push([`This kit as Claude Code ${projected.version} projects it, with its fixed cost for having skills at all`, projected.total.toLocaleString('en-US')]);
  }
  const share = sharePercent(projected ? projected.total : facts.alwaysChars / config.charsPerToken, facts);
  return [
    table(['', 'Always in context (tokens)'], rows),
    '',
    `Counting everything, that is ${share}% of the original. The rest loads when a task calls for it: ` +
    `${facts.skills.length} skills, ${facts.agentCount} subagents, ${facts.hooks.length} hook scripts, ${facts.ruleCount} rules and ${facts.evals.length} eval cases.`,
  ].join('\n');
}

/** @param {Facts} facts @returns {string | null} README.md with a fresh block, or null when it has no markers */
function renderReadme(facts) {
  if (!existsSync(README) || !README_BLOCK.test(read(README))) {
    return null;
  }
  return read(README).replace(README_BLOCK, (_match, start, end) => `${start}${renderReadmeBlock(facts)}\n${end}`);
}

function main() {
  const facts = collect();
  const inventory = renderInventory(facts);
  const readme = renderReadme(facts);
  if (process.argv.includes('--write')) {
    writeFileSync(INVENTORY, inventory);
    if (readme !== null) {
      writeFileSync(README, readme);
    }
    console.log(`wrote docs/inventory.md${readme === null ? '' : ' and the inventory block of README.md'}`);
    return;
  }
  if (process.argv.includes('--check')) {
    const isInventoryCurrent = existsSync(INVENTORY) && read(INVENTORY) === inventory;
    const isReadmeCurrent = readme === null || read(README) === readme;
    const isCurrent = isInventoryCurrent && isReadmeCurrent;
    console.log(isCurrent ? 'ok: docs/inventory.md and the README block are current' : 'stale: run `npm run inventory` and commit the result');
    process.exit(isCurrent ? 0 : EXIT_STALE);
  }
  process.stdout.write(inventory);
}

main();
