// @ts-check
/**
 * Remembers which dry-runs succeeded in a session, for a short time.
 *
 * One small JSON file per session, readable only by the owner. A dry-run older
 * than the time-to-live unlocks nothing: the cluster may have changed since.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_TTL_MINUTES = 15;
const MS_PER_MINUTE = 60_000;
const OWNER_ONLY_DIR = 0o700;
const OWNER_ONLY_FILE = 0o600;

/** @typedef {{ signature: string, at: number }} DryRunEntry */

/** @param {unknown} sessionId */
function stateFile(sessionId) {
  const directory = process.env.AEK_STATE_DIR ?? path.join(os.tmpdir(), 'agent-engineering-kit');
  const name = String(sessionId || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_');
  return path.join(directory, `dry-runs-${name}.json`);
}

function ttlMinutes() {
  const raw = process.env.AEK_DRY_RUN_TTL_MINUTES;
  const parsed = raw === undefined || raw.trim() === '' ? Number.NaN : Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_TTL_MINUTES;
}

/** @param {DryRunEntry} entry */
function ageMinutes(entry) {
  return (Date.now() - entry.at) / MS_PER_MINUTE;
}

/**
 * A missing or corrupt file means no dry-run is on record, which is the safe
 * reading: the guard then denies.
 * @param {string} file @returns {DryRunEntry[]}
 */
function readEntries(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** @param {unknown} sessionId @param {string} signature */
export function recordDryRun(sessionId, signature) {
  const file = stateFile(sessionId);
  const limit = ttlMinutes();
  const kept = readEntries(file).filter((entry) => entry.signature !== signature && ageMinutes(entry) < limit);
  mkdirSync(path.dirname(file), { recursive: true, mode: OWNER_ONLY_DIR });
  writeFileSync(file, JSON.stringify([...kept, { signature, at: Date.now() }]), { mode: OWNER_ONLY_FILE });
}

/**
 * @param {unknown} sessionId @param {string} signature
 * @returns {number | null} minutes since the matching dry-run, or null when none is on record or it expired
 */
export function findDryRunAgeMinutes(sessionId, signature) {
  const entry = readEntries(stateFile(sessionId)).find((candidate) => candidate.signature === signature);
  if (!entry) {
    return null;
  }
  const age = ageMinutes(entry);
  return age < ttlMinutes() ? age : null;
}
