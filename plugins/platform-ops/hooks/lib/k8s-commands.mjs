// @ts-check
/**
 * Classifies kubectl and helm invocations for the cluster guard.
 *
 * A mutating command and its dry-run share a signature: the same arguments,
 * minus the dry-run and output flags. That signature is how a recorded
 * dry-run unlocks exactly one command and no other.
 */
import { invocationOf } from './shell.mjs';

/**
 * @typedef {{ kind: 'read' } | { kind: 'client-dry-run' }
 *   | { kind: 'dry-run', unlocks: string }
 *   | { kind: 'mutation', label: string, signature: string }
 *   | { kind: 'interactive', label: string }
 *   | { kind: 'unknown', label: string }} Classification
 */

const KUBECTL = new Set(['kubectl']);
const HELM = new Set(['helm']);

const KUBECTL_GLOBAL_VALUE_FLAGS = new Set([
  '-n', '--namespace', '--context', '--cluster', '--user', '--kubeconfig', '-s', '--server', '--as', '--as-group',
  '--as-uid', '--token', '--request-timeout', '--cache-dir', '--certificate-authority', '--client-certificate',
  '--client-key', '--tls-server-name', '--profile', '--profile-output', '-v', '--v',
]);
const HELM_GLOBAL_VALUE_FLAGS = new Set([
  '-n', '--namespace', '--kube-context', '--kubeconfig', '--kube-apiserver', '--kube-as-user', '--kube-as-group',
  '--kube-token', '--kube-ca-file', '--kube-tls-server-name', '--registry-config', '--repository-cache',
  '--repository-config', '--burst-limit', '--qps',
]);

const KUBECTL_READ = new Set([
  'get', 'describe', 'logs', 'top', 'explain', 'api-resources', 'api-versions', 'version', 'cluster-info', 'diff',
  'events', 'wait', 'completion', 'kustomize', 'options', 'help', 'port-forward', 'proxy',
]);
const KUBECTL_INTERACTIVE = new Set(['edit', 'exec', 'cp', 'debug', 'attach']);
const KUBECTL_MUTATING = new Set([
  'apply', 'create', 'delete', 'patch', 'replace', 'scale', 'autoscale', 'set', 'label', 'annotate', 'taint',
  'cordon', 'uncordon', 'drain', 'expose', 'run', 'certificate',
]);
const KUBECTL_WITH_SUBVERB = new Set(['rollout', 'config', 'auth']);
const ROLLOUT_READ = new Set(['status', 'history']);
const ROLLOUT_WITHOUT_DRY_RUN = new Set(['restart', 'pause', 'resume']);
const CONFIG_READ = new Set(['view', 'current-context', 'get-contexts', 'get-clusters', 'get-users']);
const AUTH_READ = new Set(['can-i', 'whoami']);

const HELM_READ = new Set([
  'list', 'ls', 'get', 'status', 'history', 'hist', 'show', 'inspect', 'template', 'lint', 'search', 'env',
  'version', 'verify', 'dependency', 'dep', 'repo', 'pull', 'fetch', 'package', 'completion', 'help', 'create',
]);
const HELM_MUTATING = new Set(['install', 'upgrade', 'uninstall', 'delete', 'del', 'un', 'rollback']);

const IGNORED_IN_SIGNATURE = /^(?:--dry-run(?:=.*)?|--output=.*|-o.+)$/;

/** First two positional arguments, skipping global flags and their values. */
function positionals(/** @type {string[]} */ args, /** @type {Set<string>} */ valueFlags) {
  /** @type {string[]} */
  const found = [];
  for (let index = 0; index < args.length && found.length < 2; index += 1) {
    const arg = args[index];
    if (!arg.startsWith('-')) {
      found.push(arg);
    } else if (valueFlags.has(arg)) {
      index += 1;
    }
  }
  return found;
}

/** @param {string[]} args @returns {string | null} 'server', 'client', or null when it is not a dry-run */
function dryRunValue(args) {
  const flag = args.find((arg) => arg === '--dry-run' || arg.startsWith('--dry-run='));
  if (!flag) {
    return null;
  }
  const value = flag.includes('=') ? flag.split('=')[1] : 'client';
  return value === 'none' || value === 'false' ? null : value;
}

/** @param {string} tool @param {string[]} args */
function signature(tool, args) {
  /** @type {string[]} */
  const kept = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '-o' || arg === '--output') {
      index += 1;
    } else if (!IGNORED_IN_SIGNATURE.test(arg)) {
      kept.push(arg);
    }
  }
  return `${tool} ${kept.sort().join(' ')}`;
}

/** @param {string} verb @param {string | undefined} subverb @returns {'read' | 'interactive' | 'mutation' | 'unknown'} */
function kubectlKind(verb, subverb = '') {
  if (verb === 'rollout') {
    if (ROLLOUT_READ.has(subverb)) {
      return 'read';
    }
    return ROLLOUT_WITHOUT_DRY_RUN.has(subverb) ? 'interactive' : 'mutation';
  }
  if (verb === 'config') {
    return CONFIG_READ.has(subverb) ? 'read' : 'interactive';
  }
  if (verb === 'auth') {
    return AUTH_READ.has(subverb) ? 'read' : 'mutation';
  }
  if (KUBECTL_READ.has(verb)) {
    return 'read';
  }
  if (KUBECTL_INTERACTIVE.has(verb)) {
    return 'interactive';
  }
  return KUBECTL_MUTATING.has(verb) ? 'mutation' : 'unknown';
}

/** @param {string[]} args arguments after `kubectl` @returns {Classification} */
export function classifyKubectl(args) {
  const [verb, subverb] = positionals(args, KUBECTL_GLOBAL_VALUE_FLAGS);
  if (!verb) {
    return { kind: 'read' };
  }
  const label = KUBECTL_WITH_SUBVERB.has(verb) && subverb ? `kubectl ${verb} ${subverb}` : `kubectl ${verb}`;
  const kind = kubectlKind(verb, subverb);
  if (kind === 'read') {
    return { kind };
  }
  if (kind !== 'mutation') {
    return { kind, label };
  }
  const mode = dryRunValue(args);
  if (mode === 'server') {
    return { kind: 'dry-run', unlocks: signature('kubectl', args) };
  }
  return mode ? { kind: 'client-dry-run' } : { kind: 'mutation', label, signature: signature('kubectl', args) };
}

/** @param {string[]} args arguments after `helm` @returns {Classification} */
export function classifyHelm(args) {
  const [verb, subverb] = positionals(args, HELM_GLOBAL_VALUE_FLAGS);
  if (!verb || HELM_READ.has(verb)) {
    return { kind: 'read' };
  }
  if (verb === 'diff') {
    const target = args.filter((arg, index) => index !== args.indexOf('diff'));
    return HELM_MUTATING.has(subverb) ? { kind: 'dry-run', unlocks: signature('helm', target) } : { kind: 'read' };
  }
  if (!HELM_MUTATING.has(verb)) {
    return { kind: 'unknown', label: `helm ${verb}` };
  }
  const label = `helm ${verb}`;
  return dryRunValue(args)
    ? { kind: 'dry-run', unlocks: signature('helm', args) }
    : { kind: 'mutation', label, signature: signature('helm', args) };
}

/** @param {string[]} words one simple command @returns {Classification | null} null when it is neither kubectl nor helm */
export function classifyCommand(words) {
  const kubectlArgs = invocationOf(words, KUBECTL);
  if (kubectlArgs) {
    return classifyKubectl(kubectlArgs);
  }
  const helmArgs = invocationOf(words, HELM);
  return helmArgs ? classifyHelm(helmArgs) : null;
}
