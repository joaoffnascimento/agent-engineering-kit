// @ts-check
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runHook } from '../helpers/run-hook.mjs';

const HOOK = 'plugins/engineering-flow/hooks/guard-secrets.mjs';

// Built at runtime so that no file in this repository contains a secret-shaped literal.
const FAKE_AWS_KEY = `AKIA${'ABCDEFGHIJKLMNOP'}`;
const FAKE_GITHUB_TOKEN = `ghp_${'a'.repeat(36)}`;
const FAKE_KEY_HEADER = `-----BEGIN ${'RSA'} PRIVATE KEY-----`;
const FAKE_URL = `mongodb://admin:${'s3cr3tValue9'}@db.example.com:27017/app`;

/** @param {string} toolName @param {Record<string, unknown>} toolInput @param {Record<string, string>} [env] */
function guard(toolName, toolInput, env) {
  return runHook(HOOK, { tool_name: toolName, tool_input: toolInput }, env);
}

describe('guard-secrets', () => {
  it('should deny a Write that carries an AWS key, without repeating it', () => {
    const result = guard('Write', { file_path: 'config.ts', content: `const key = '${FAKE_AWS_KEY}';` });
    assert.equal(result.decision, 'deny');
    assert.match(result.reason, /AWS access key id/);
    assert.ok(!result.reason.includes(FAKE_AWS_KEY));
  });

  it('should deny an Edit whose new text carries a private key', () => {
    const result = guard('Edit', { file_path: 'id', old_string: 'x', new_string: FAKE_KEY_HEADER });
    assert.equal(result.decision, 'deny');
  });

  it('should read every edit of a MultiEdit', () => {
    const edits = [{ old_string: 'a', new_string: 'b' }, { old_string: 'c', new_string: FAKE_GITHUB_TOKEN }];
    assert.equal(guard('MultiEdit', { file_path: 'a', edits }).decision, 'deny');
  });

  it('should deny a password embedded in a URL', () => {
    assert.equal(guard('Write', { file_path: '.env', content: `DATABASE_URL=${FAKE_URL}` }).decision, 'deny');
  });

  it('should allow a URL with a placeholder password', () => {
    const content = 'DATABASE_URL=mongodb://admin:<password>@db.example.com/app\nOTHER=postgres://user:${DB_PASSWORD}@host/db';
    assert.equal(guard('Write', { file_path: '.env.example', content }).decision, null);
  });

  it('should allow ordinary code', () => {
    const content = 'export const apiKey = process.env.API_KEY;\nconst password = input.password;';
    assert.equal(guard('Write', { file_path: 'a.ts', content }).decision, null);
  });

  it('should do nothing when switched off', () => {
    const result = guard('Write', { file_path: 'a', content: FAKE_AWS_KEY }, { AEK_SECRET_GUARD: 'off' });
    assert.equal(result.decision, null);
  });
});
