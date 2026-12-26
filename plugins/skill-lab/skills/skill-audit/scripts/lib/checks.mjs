// @ts-check
/**
 * The rules a skill, agent, rule file or plugin is held to. Each check returns
 * findings; none of them throws. Every code is documented in ../../references/lint-rules.md.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { listFiles, pluginRootOf } from './discover.mjs';
import { parseFrontmatter } from './frontmatter.mjs';

/** @typedef {import('./discover.mjs').KitConfig} KitConfig */
/** @typedef {{ file: string, code: string, message: string }} Finding */

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRIGGER_CUE = /\buse (?:when|for|whenever|after|before|to)\b/i;
const FIRST_PERSON = /\b(?:I|we) (?:can|will|help)\b/;
const ROLE_PLAY = /^you are (?:a|an|the)\b/im;
const MACHINE_PATH = /~\/\.claude|\/home\/|\/Users\/|\.claude\/agents\//;
const UNQUOTED_DESCRIPTION = /^description:[ \t]*([^"'>|\s][^\n]*)$/m;
const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g;
const SKILL_SCRIPT = /\$\{CLAUDE_SKILL_DIR\}\/([A-Za-z0-9_./-]+)/g;
const PLUGIN_SCRIPT = /\$\{CLAUDE_PLUGIN_ROOT\}\/([A-Za-z0-9_./-]+)/g;
const AUTONOMY_LEVELS = new Set(['read', 'propose', 'execute']);
const IGNORED_IN_PLUGIN_AGENTS = ['hooks', 'mcpServers', 'permissionMode'];
const MIN_DESCRIPTION_CHARS = 60;
const MAX_NAME_CHARS = 64;

/** @param {string} file @param {string} code @param {string} message @returns {Finding} */
function finding(file, code, message) {
  return { file, code, message };
}

/** @param {string} text @returns {string[]} local link targets, without anchors */
function localLinks(text) {
  return [...text.matchAll(MARKDOWN_LINK)]
    .map((match) => match[1].split('#')[0])
    .filter((target) => target !== '' && !/^[a-z]+:/i.test(target) && !target.includes('${'));
}

/** @param {string} file @param {string} description @param {KitConfig} config @param {string} code */
function checkDescription(file, description, config, code) {
  /** @type {Finding[]} */
  const findings = [];
  if (description.length < MIN_DESCRIPTION_CHARS || description.length > config.budgets.descriptionChars) {
    findings.push(finding(file, code, `description has ${description.length} chars; keep it between ${MIN_DESCRIPTION_CHARS} and ${config.budgets.descriptionChars}`));
  }
  if (!TRIGGER_CUE.test(description)) {
    findings.push(finding(file, code, 'description must say when to trigger ("Use when ..."); it is the only text loaded before the choice is made'));
  }
  if (FIRST_PERSON.test(description)) {
    findings.push(finding(file, code, 'description must be in the third person'));
  }
  return findings;
}

/**
 * An unquoted one-line description is a trap: YAML reads " #" as the start of
 * a comment and silently cuts the text, and ": " can end the value early.
 * @param {string} file @param {string} raw the whole file @param {string} code
 */
function checkDescriptionSyntax(file, raw, code) {
  const line = raw.match(UNQUOTED_DESCRIPTION)?.[1] ?? '';
  const isFragile = line.includes(' #') || line.includes(': ');
  return isFragile ? [finding(file, code, 'unquoted description contains " #" or ": ", which YAML can cut short; use a folded block (description: >-)')] : [];
}

/** @param {string} file @param {Record<string, any>} data @param {string} expectedName @param {string} code */
function checkName(file, data, expectedName, code) {
  const name = String(data.name ?? '');
  const isValid = KEBAB_CASE.test(name) && name.length <= MAX_NAME_CHARS && name === expectedName;
  return isValid ? [] : [finding(file, code, `name must be kebab-case, at most ${MAX_NAME_CHARS} chars and equal to "${expectedName}" (found "${name}")`)];
}

/** @param {string} file @param {string} body */
function checkLinks(file, body) {
  const directory = path.dirname(file);
  const linked = new Set(localLinks(body).map((target) => path.resolve(directory, target)));
  const findings = [...linked].filter((target) => !existsSync(target)).map((target) => finding(file, 'SK05', `link points to a file that does not exist: ${path.relative(directory, target)}`));
  for (const reference of listFiles(path.join(directory, 'references'))) {
    if (!linked.has(reference)) {
      findings.push(finding(reference, 'SK05', 'reference is not linked from SKILL.md, so it is never loaded'));
    }
  }
  for (const match of body.matchAll(SKILL_SCRIPT)) {
    if (!existsSync(path.join(directory, match[1]))) {
      findings.push(finding(file, 'SK05', `script does not exist: ${match[1]}`));
    }
  }
  return findings;
}

/** @param {string} skillFile @param {KitConfig} config */
function checkReferences(skillFile, config) {
  /** @type {Finding[]} */
  const findings = [];
  for (const reference of listFiles(path.join(path.dirname(skillFile), 'references'))) {
    const text = readFileSync(reference, 'utf8');
    if (text.length > config.budgets.referenceChars) {
      findings.push(finding(reference, 'SK06', `reference has ${text.length} chars; budget is ${config.budgets.referenceChars}`));
    }
    if (localLinks(text).some((target) => target.endsWith('.md'))) {
      findings.push(finding(reference, 'SK06', 'a reference must not link to another file: keep loading one level deep'));
    }
    if (MACHINE_PATH.test(text)) {
      findings.push(finding(reference, 'SK07', 'machine-specific path; a skill must work wherever it is installed'));
    }
  }
  return findings;
}

/** @param {string} file @param {Record<string, any>} data */
function checkAutonomy(file, data) {
  const autonomy = data.metadata?.autonomy;
  if (!AUTONOMY_LEVELS.has(autonomy)) {
    return [finding(file, 'SK08', 'metadata.autonomy must be read, propose or execute')];
  }
  const needsHumanTrigger = autonomy === 'execute' && data['disable-model-invocation'] !== true;
  return needsHumanTrigger ? [finding(file, 'SK08', 'a skill that executes side effects must set disable-model-invocation: true, so only a person can start it')] : [];
}

/**
 * A forked skill that names an agent of its own plugin must qualify the name
 * with the plugin. Claude Code does not resolve the bare name: it falls back
 * to a general-purpose agent and the skill loses the limits it was counting on.
 * @param {string} file @param {Record<string, any>} data
 */
function checkForkAgent(file, data) {
  const pluginRoot = pluginRootOf(file);
  if (data.context !== 'fork' || !pluginRoot) {
    return [];
  }
  const pluginName = path.basename(pluginRoot);
  const agent = String(data.agent ?? '');
  const hasAgentFile = (/** @type {string} */ name) => existsSync(path.join(pluginRoot, 'agents', `${name}.md`));
  const isBareNameOfOwnAgent = !agent.includes(':') && hasAgentFile(agent);
  const isMissingOwnAgent = agent.startsWith(`${pluginName}:`) && !hasAgentFile(agent.slice(pluginName.length + 1));
  if (!isBareNameOfOwnAgent && !isMissingOwnAgent) {
    return [];
  }
  const expected = `${pluginName}:${agent.split(':').pop()}`;
  return [finding(file, 'SK11', `a forked skill must name an agent of its plugin as "${expected}", and the agent file must exist (found "${agent}"); a name that does not resolve falls back to a general-purpose agent`)];
}

/** @param {string} skillFile @param {string} skillName */
function checkEvals(skillFile, skillName) {
  const pluginRoot = pluginRootOf(skillFile);
  if (!pluginRoot) {
    return [];
  }
  const cases = listFiles(path.join(pluginRoot, 'evals')).filter((file) => path.basename(file) === 'case.yaml');
  const tag = new RegExp(`^tags:.*[\\[,\\s]${skillName}[\\],\\s]`, 'm');
  const isCovered = cases.some((file) => tag.test(readFileSync(file, 'utf8')));
  return isCovered ? [] : [finding(skillFile, 'SK10', `no eval case is tagged "${skillName}"; a skill without an eval is an untested claim`)];
}

/** @param {string} file absolute path to a SKILL.md @param {KitConfig} config @returns {Finding[]} */
export function checkSkill(file, config) {
  const raw = readFileSync(file, 'utf8');
  const { data, body, error } = parseFrontmatter(raw);
  if (!data) {
    return [finding(file, 'SK01', error ?? 'frontmatter must open on line 1 with ---')];
  }
  const skillName = path.basename(path.dirname(file));
  const findings = [
    ...checkName(file, data, skillName, 'SK02'),
    ...checkDescription(file, String(data.description ?? ''), config, 'SK03'),
    ...checkDescriptionSyntax(file, raw, 'SK03'),
    ...checkLinks(file, body),
    ...checkReferences(file, config),
    ...checkAutonomy(file, data),
    ...checkForkAgent(file, data),
    ...(config.requireEvals ? checkEvals(file, skillName) : []),
  ];
  if (body.length > config.budgets.skillEntryChars) {
    findings.push(finding(file, 'SK04', `entry has ${body.length} chars; budget is ${config.budgets.skillEntryChars}. Move detail to references/`));
  }
  if (MACHINE_PATH.test(body)) {
    findings.push(finding(file, 'SK07', 'machine-specific path; use a relative link or ${CLAUDE_SKILL_DIR}'));
  }
  if (ROLE_PLAY.test(body)) {
    findings.push(finding(file, 'SK09', 'role-play opener ("You are a ..."); give instructions and reasons instead'));
  }
  return findings;
}

/** @param {string} file absolute path to an agent file @param {KitConfig} config @returns {Finding[]} */
export function checkAgent(file, config) {
  const raw = readFileSync(file, 'utf8');
  const { data, body, error } = parseFrontmatter(raw);
  if (!data) {
    return [finding(file, 'AG01', error ?? 'an agent needs frontmatter with name and description')];
  }
  const findings = [
    ...checkName(file, data, path.basename(file, '.md'), 'AG01'),
    ...checkDescription(file, String(data.description ?? ''), config, 'AG01'),
    ...checkDescriptionSyntax(file, raw, 'AG01'),
  ];
  if (!data.tools) {
    findings.push(finding(file, 'AG02', 'declare tools: an agent without an allowlist inherits every tool'));
  }
  if (body.length > config.budgets.agentChars) {
    findings.push(finding(file, 'AG03', `agent has ${body.length} chars; budget is ${config.budgets.agentChars}`));
  }
  const ignored = pluginRootOf(file) ? IGNORED_IN_PLUGIN_AGENTS.filter((field) => field in data) : [];
  return ignored.length > 0 ? [...findings, finding(file, 'AG04', `Claude Code ignores ${ignored.join(', ')} on a plugin agent; the field would do nothing`)] : findings;
}

/** @param {string} file @param {string} root @param {KitConfig} config @returns {Finding[]} */
function checkRule(file, root, config) {
  const { data, body, error } = parseFrontmatter(readFileSync(file, 'utf8'));
  if (error) {
    return [finding(file, 'RU01', error)];
  }
  const isAlwaysOn = config.alwaysOnRules.includes(path.relative(root, file));
  const hasPaths = Array.isArray(data?.paths) && data.paths.length > 0;
  const budget = isAlwaysOn ? config.budgets.alwaysOnRuleChars : config.budgets.scopedRuleChars;
  /** @type {Finding[]} */
  const findings = [];
  if (isAlwaysOn === hasPaths) {
    findings.push(finding(file, 'RU01', isAlwaysOn ? 'an always-on rule must not declare paths' : 'a scoped rule must declare paths, or be listed in alwaysOnRules'));
  }
  if (body.length > budget) {
    findings.push(finding(file, 'RU01', `rule has ${body.length} chars; budget is ${budget}`));
  }
  if (!/why this exists/i.test(body)) {
    findings.push(finding(file, 'RU02', 'state why the rule exists ("Why this exists: ...")'));
  }
  if (!isAlwaysOn && !/^## Exceptions/m.test(body)) {
    findings.push(finding(file, 'RU03', 'a scoped rule needs an "## Exceptions" section'));
  }
  return findings;
}

/** @param {string[]} files @param {string} root @param {KitConfig} config @returns {Finding[]} */
export function checkRules(files, root, config) {
  const findings = files.flatMap((file) => checkRule(file, root, config));
  /** @type {Map<string, string>} */
  const seen = new Map();
  for (const file of files) {
    const paths = parseFrontmatter(readFileSync(file, 'utf8')).data?.paths;
    const key = Array.isArray(paths) ? [...paths].sort().join('|') : '';
    if (key && seen.has(key)) {
      findings.push(finding(file, 'RU04', `same paths as ${path.basename(seen.get(key) ?? '')}; two rules on one glob load together and end up contradicting each other`));
    }
    seen.set(key, file);
  }
  return findings;
}

/** @param {string} pluginRoot @returns {Finding[]} */
export function checkPlugin(pluginRoot) {
  const manifestFile = path.join(pluginRoot, '.claude-plugin', 'plugin.json');
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  /** @type {Finding[]} */
  const findings = [];
  const missing = ['name', 'version', 'description'].filter((field) => !manifest[field]);
  if (missing.length > 0 || manifest.name !== path.basename(pluginRoot)) {
    findings.push(finding(manifestFile, 'PL01', `plugin.json needs name (equal to the directory), version and description; missing or wrong: ${missing.join(', ') || 'name'}`));
  }
  const hooksFile = path.join(pluginRoot, 'hooks', 'hooks.json');
  const hooksText = existsSync(hooksFile) ? readFileSync(hooksFile, 'utf8') : '';
  for (const match of hooksText.matchAll(PLUGIN_SCRIPT)) {
    if (!existsSync(path.join(pluginRoot, match[1]))) {
      findings.push(finding(hooksFile, 'PL02', `hook script does not exist: ${match[1]}`));
    }
  }
  return findings;
}

/** @param {string} root @param {string[]} pluginRoots @returns {Finding[]} */
export function checkMarketplace(root, pluginRoots) {
  const file = path.join(root, '.claude-plugin', 'marketplace.json');
  if (!existsSync(file)) {
    return [];
  }
  const listed = new Set(JSON.parse(readFileSync(file, 'utf8')).plugins.map((/** @type {{ source: string }} */ plugin) => path.resolve(root, plugin.source)));
  const unlisted = pluginRoots.filter((pluginRoot) => !listed.has(pluginRoot)).map((pluginRoot) => finding(file, 'PL03', `plugin is not listed in the marketplace: ${path.relative(root, pluginRoot)}`));
  const missing = [...listed].filter((source) => !existsSync(source)).map((source) => finding(file, 'PL03', `marketplace lists a plugin that does not exist: ${path.relative(root, source)}`));
  return [...unlisted, ...missing];
}
