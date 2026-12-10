/**
 * Configuration for the collaboration server.
 *
 * Three authentication modes:
 * - `emulator`: Firebase emulators are running (set FIREBASE_AUTH_EMULATOR_HOST).
 * - `admin`: a service account is available (GOOGLE_APPLICATION_CREDENTIALS or
 *   FIREBASE_SERVICE_ACCOUNT_JSON), so the Admin SDK reads Firestore.
 * - `token`: no secret at all. The user's Firebase ID token is checked against
 *   Google's public signing keys, and Firestore is read with that same token
 *   through its REST API, so the security rules decide what the user may see.
 */
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Hosted platforms pass secrets as environment variables. The Admin SDK reads
 * Application Default Credentials from a file path, so write the service
 * account JSON once at boot. Accepts raw JSON or base64.
 */
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (serviceAccountJson && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  const text = serviceAccountJson.trim();
  const decoded = text.startsWith('{') ? text : Buffer.from(text, 'base64').toString('utf8');
  const dir = mkdtempSync(join(tmpdir(), 'folio-credentials-'));
  const file = join(dir, 'service-account.json');
  writeFileSync(file, decoded, { mode: 0o600 });
  chmodSync(file, 0o600);
  process.env.GOOGLE_APPLICATION_CREDENTIALS = file;
}

const emulatorRequested = Boolean(
  process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST,
);

if (emulatorRequested) {
  process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
}

const hasAdminCredentials = Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);

export type AuthMode = 'emulator' | 'admin' | 'token';

const authMode: AuthMode = emulatorRequested
  ? 'emulator'
  : hasAdminCredentials
    ? 'admin'
    : 'token';

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  production: process.env.NODE_ENV === 'production',
  authMode,
  port: intFromEnv('PORT', 1234),
  host: process.env.HOST ?? '127.0.0.1',
  projectId:
    process.env.FIREBASE_PROJECT_ID ?? (emulatorRequested ? 'demo-folio' : 'folio-8f5c4'),
  databaseFile: process.env.COLLAB_DB_FILE ?? './data/collaboration.sqlite',
  dbSyncUrl: process.env.DATABASE_SYNC_URL ?? '',
  auditLog: process.env.AUDIT_LOG !== 'false',
};

export function log(...parts: unknown[]): void {
  // eslint-disable-next-line no-console
  console.log('[folio-collab]', ...parts);
}
