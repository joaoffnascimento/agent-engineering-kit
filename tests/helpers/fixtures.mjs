// @ts-check
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const VALID_DESCRIPTION = 'Reviews a diff for correctness and security. Use when the user asks for a code review of a change.';

/** @param {string} prefix @returns {string} a new empty directory */
export function makeDirectory(prefix) {
  return mkdtempSync(path.join(os.tmpdir(), prefix));
}

/** @param {string} root @param {string} relativePath @param {string} content */
export function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  return file;
}

/**
 * Renders a SKILL.md. Every option has a valid default, so a test overrides
 * only the one thing it is about.
 * @param {{ name?: string, description?: string, extra?: string, autonomy?: string, body?: string }} [options]
 */
export function skillText({ name = 'demo', description = VALID_DESCRIPTION, extra = '', autonomy = 'read', body = '# Demo\n\nDo the thing.\n' } = {}) {
  const lines = ['---', `name: ${name}`, 'description: >-', `  ${description}`, extra, 'metadata:', `  autonomy: ${autonomy}`, '---', '', body];
  return lines.filter((line) => line !== '').join('\n');
}

/** @param {string} root @param {string} pluginName writes a minimal valid plugin and returns its directory */
export function makePlugin(root, pluginName) {
  const manifest = { name: pluginName, version: '0.1.0', description: 'A plugin used by the tests.' };
  writeFile(root, `plugins/${pluginName}/.claude-plugin/plugin.json`, JSON.stringify(manifest));
  return path.join(root, 'plugins', pluginName);
}
