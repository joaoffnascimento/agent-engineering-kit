// @ts-check
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runHook } from '../helpers/run-hook.mjs';

const GUARD = 'plugins/platform-ops/hooks/guard-k8s.mjs';
const RECORDER = 'plugins/platform-ops/hooks/record-dry-run.mjs';
const SUCCESS = { stdout: 'deployment.apps/web configured (server dry run)', stderr: '', interrupted: false };

/** A session with its own state directory, so tests never share dry-runs. */
function makeSession() {
  const env = { AEK_STATE_DIR: mkdtempSync(path.join(os.tmpdir(), 'aek-k8s-')) };
  const base = { session_id: 'session-1', cwd: os.tmpdir(), tool_name: 'Bash' };
  return {
    /** @param {string} command @param {Record<string, string>} [extra] */
    guard: (command, extra = {}) => runHook(GUARD, { ...base, tool_input: { command } }, { ...env, ...extra }),
    /** @param {string} command @param {unknown} [response] */
    ran: (command, response = SUCCESS) => runHook(RECORDER, {
      ...base,
      hook_event_name: 'PostToolUse',
      tool_input: { command },
      tool_response: response,
    }, env),
  };
}

describe('guard-k8s: reads', () => {
  const session = makeSession();
  const reads = [
    'kubectl get pods -A',
    'kubectl -n web describe deploy/web',
    'kubectl logs web-1 --previous',
    'kubectl rollout status deploy/web',
    'kubectl config current-context',
    'kubectl auth can-i delete pods',
    'kubectl diff -f web.yaml',
    'helm list -A',
    'helm template web ./chart',
    'echo kubectl delete ns web',
    'grep -r kubectl docs/',
  ];
  for (const command of reads) {
    it(`should stay out of the way of: ${command}`, () => {
      assert.equal(session.guard(command).decision, null);
    });
  }
});

describe('guard-k8s: mutations', () => {
  it('should deny a mutation with no dry-run on record', () => {
    const result = makeSession().guard('kubectl apply -f web.yaml -n web');
    assert.equal(result.decision, 'deny');
    assert.match(result.reason, /--dry-run=server/);
  });

  it('should ask, not allow, once the same command passed a server dry-run', () => {
    const session = makeSession();
    session.ran('kubectl apply -f web.yaml -n web --dry-run=server');
    assert.equal(session.guard('kubectl apply -f web.yaml -n web').decision, 'ask');
  });

  it('should match the dry-run regardless of argument order and output flags', () => {
    const session = makeSession();
    session.ran('kubectl -n web apply --dry-run=server -o yaml -f web.yaml');
    assert.equal(session.guard('kubectl apply -f web.yaml -n web').decision, 'ask');
  });

  it('should not let one dry-run unlock a different command', () => {
    const session = makeSession();
    session.ran('kubectl apply -f web.yaml -n web --dry-run=server');
    assert.equal(session.guard('kubectl apply -f other.yaml -n web').decision, 'deny');
    assert.equal(session.guard('kubectl apply -f web.yaml -n production').decision, 'deny');
    assert.equal(session.guard('kubectl delete -f web.yaml -n web').decision, 'deny');
  });

  it('should not accept a client-side dry-run as proof', () => {
    const session = makeSession();
    assert.equal(session.guard('kubectl apply -f web.yaml --dry-run=client').decision, null);
    session.ran('kubectl apply -f web.yaml --dry-run=client');
    assert.equal(session.guard('kubectl apply -f web.yaml').decision, 'deny');
  });

  it('should not record a dry-run that failed or was interrupted', () => {
    const session = makeSession();
    session.ran('kubectl apply -f web.yaml --dry-run=server', 'error: the path "web.yaml" does not exist');
    session.ran('kubectl apply -f web.yaml --dry-run=server', { ...SUCCESS, interrupted: true });
    assert.equal(session.guard('kubectl apply -f web.yaml').decision, 'deny');
  });

  it('should expire a dry-run after the time-to-live', () => {
    const session = makeSession();
    session.ran('kubectl scale deploy/web --replicas=5 --dry-run=server');
    const result = session.guard('kubectl scale deploy/web --replicas=5', { AEK_DRY_RUN_TTL_MINUTES: '0' });
    assert.equal(result.decision, 'deny');
  });

  it('should keep dry-runs of one session away from another', () => {
    const session = makeSession();
    session.ran('kubectl delete pod web-1 --dry-run=server');
    const other = runHook(GUARD, { session_id: 'session-2', cwd: os.tmpdir(), tool_name: 'Bash', tool_input: { command: 'kubectl delete pod web-1' } });
    assert.equal(other.decision, 'deny');
  });
});

describe('guard-k8s: helm', () => {
  it('should deny an upgrade with no dry-run and ask after helm diff', () => {
    const session = makeSession();
    assert.equal(session.guard('helm upgrade web ./chart -n web -f values.yaml').decision, 'deny');
    session.ran('helm diff upgrade web ./chart -n web -f values.yaml');
    assert.equal(session.guard('helm upgrade web ./chart -n web -f values.yaml').decision, 'ask');
  });

  it('should accept helm --dry-run as the dry-run of the same command', () => {
    const session = makeSession();
    session.ran('helm uninstall web -n web --dry-run');
    assert.equal(session.guard('helm uninstall web -n web').decision, 'ask');
  });
});

describe('guard-k8s: commands with no dry-run', () => {
  const session = makeSession();
  for (const command of ['kubectl exec -it web-1 -- sh', 'kubectl edit deploy/web', 'kubectl rollout restart deploy/web', 'kubectl config use-context production', 'kubectl neat get pod web-1']) {
    it(`should ask before: ${command}`, () => {
      assert.equal(session.guard(command).decision, 'ask');
    });
  }

  it('should deny rollout undo, which does have a dry-run', () => {
    assert.equal(session.guard('kubectl rollout undo deploy/web').decision, 'deny');
  });
});

describe('guard-k8s: indirection', () => {
  const session = makeSession();
  const hidden = [
    'sudo kubectl delete ns web',
    'cd infra && kubectl apply -f web.yaml',
    'bash -c "kubectl delete pod web-1"',
    'echo "$(kubectl delete pod web-1)"',
    'timeout 30 helm upgrade web ./chart',
    'kubectl get pods && kubectl delete pod web-1',
  ];
  for (const command of hidden) {
    it(`should still deny: ${command}`, () => {
      assert.equal(session.guard(command).decision, 'deny');
    });
  }

  it('should do nothing when switched off', () => {
    assert.equal(session.guard('kubectl delete ns web', { AEK_K8S_GUARD: 'off' }).decision, null);
  });
});
