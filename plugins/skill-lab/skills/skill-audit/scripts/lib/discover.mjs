// @ts-check
/** Finds the skills, agents, rules and plugins under a directory, and the budgets to hold them to. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const SKIPPED_DIRECTORIES = new Set(['.git', 'node_modules', 'results']);
const CONFIG_FILE = 'kit.config.json';

export const DEFAULT_CONFIG = {
  charsPerToken: 3.5,
  budgets: {
    alwaysOnRuleChars: 3500,
    scopedRuleChars: 5000,
    skillEntryChars: 4500,
    referenceChars: 6500,
    agentChars: 5000,
    descriptionChars: 1024,
  },
  alwaysOnRules: /** @type {string[]} */ ([]),
  requireEvals: false,
};

/** @typedef {typeof DEFAULT_CONFIG} KitConfig */

/** @param {string} root @returns {KitConfig} the repository's config over the defaults */
export function loadConfig(root) {
  const file = path.join(root, CONFIG_FILE);
  if (!existsSync(file)) {
    return DEFAULT_CONFIG;
  }
  const custom = JSON.parse(readFileSync(file, 'utf8'));
  return { ...DEFAULT_CONFIG, ...custom, budgets: { ...DEFAULT_CONFIG.budgets, ...custom.budgets } };
}

/** @param {string} directory @returns {string[]} every file below it, as absolute paths, sorted */
export function listFiles(directory) {
  if (!existsSync(directory)) {
    return [];
  }
  /** @type {string[]} */
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory() && !SKIPPED_DIRECTORIES.has(entry.name)) {
      files.push(...listFiles(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files.sort();
}

/** @param {string} file @returns {string | null} the plugin directory that contains the file, if any */
export function pluginRootOf(file) {
  let directory = path.dirname(file);
  while (directory !== path.dirname(directory)) {
    if (existsSync(path.join(directory, '.claude-plugin', 'plugin.json'))) {
      return directory;
    }
    directory = path.dirname(directory);
  }
  return null;
}

/**
 * @param {string} root
 * @returns {{ skills: string[], agents: string[], rules: string[], plugins: string[] }} absolute paths
 */
export function discover(root) {
  const files = listFiles(root);
  const isMarkdown = (/** @type {string} */ file) => file.endsWith('.md');
  const rulesDirectory = path.join(root, 'rules');
  return {
    skills: files.filter((file) => path.basename(file) === 'SKILL.md'),
    agents: files.filter((file) => isMarkdown(file) && path.basename(path.dirname(file)) === 'agents'),
    rules: files.filter((file) => isMarkdown(file) && path.dirname(file) === rulesDirectory && path.basename(file) !== 'README.md'),
    plugins: files.filter((file) => file.endsWith(path.join('.claude-plugin', 'plugin.json'))).map((file) => path.dirname(path.dirname(file))),
  };
}

/** @param {string} file */
export function isDirectory(file) {
  return existsSync(file) && statSync(file).isDirectory();
}
