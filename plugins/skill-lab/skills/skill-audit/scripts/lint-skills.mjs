#!/usr/bin/env node
// @ts-check
/**
 * Lints skills, agents, rules and plugin manifests under a directory.
 *
 *   node lint-skills.mjs <directory> [--json]
 *
 * Exits 1 when it finds a problem, 2 when it cannot run. It checks structure
 * and budget only. Whether a skill is any good is a question for its evals.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkAgent, checkMarketplace, checkPlugin, checkRules, checkSkill } from './lib/checks.mjs';
import { discover, isDirectory, loadConfig } from './lib/discover.mjs';

const EXIT_FINDINGS = 1;
const EXIT_USAGE = 2;

/** @param {string} root */
export function lint(root) {
  const config = loadConfig(root);
  const found = discover(root);
  const findings = [
    ...found.skills.flatMap((file) => checkSkill(file, config)),
    ...found.agents.flatMap((file) => checkAgent(file, config)),
    ...checkRules(found.rules, root, config),
    ...found.plugins.flatMap((pluginRoot) => checkPlugin(pluginRoot)),
    ...checkMarketplace(root, found.plugins),
  ].map((finding) => ({ ...finding, file: path.relative(root, finding.file) }));
  const checked = { skills: found.skills.length, agents: found.agents.length, rules: found.rules.length, plugins: found.plugins.length };
  return { checked, findings };
}

/** @param {ReturnType<typeof lint>} result */
function report({ checked, findings }) {
  for (const { file, code, message } of findings) {
    console.log(`${file}\n  [${code}] ${message}`);
  }
  const summary = `${checked.skills} skills, ${checked.agents} agents, ${checked.rules} rules, ${checked.plugins} plugins checked`;
  console.log(findings.length === 0 ? `ok: ${summary}` : `\n${findings.length} problem(s): ${summary}`);
}

function main() {
  const args = process.argv.slice(2);
  const target = args.find((arg) => !arg.startsWith('--'));
  if (!target || !isDirectory(target)) {
    console.error('usage: lint-skills.mjs <directory> [--json]');
    process.exit(EXIT_USAGE);
  }
  const result = lint(path.resolve(target));
  if (args.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    report(result);
  }
  process.exit(result.findings.length === 0 ? 0 : EXIT_FINDINGS);
}

const isRunDirectly = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isRunDirectly) {
  main();
}
