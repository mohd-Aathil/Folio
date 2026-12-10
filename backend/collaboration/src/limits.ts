/**
 * Cheap in-memory guards for the WebSocket server.
 *
 * A free Render instance has 512 MB and one process, so a single client must
 * not be able to open unlimited sockets or retry authentication without end.
 * The counters live in this process; a restart starts them again.
 */

const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_PER_IP = 60;
/** Used when no client address is known, so a flood is still limited. */
const NO_IP_KEY = 'unknown';
const AUTH_MAX_NO_IP = 300;
const MAX_SESSIONS_PER_UID = 20;
const MAX_SESSIONS_PER_IP = 60;
const MAP_PRUNE_SIZE = 5_000;

interface Window {
  count: number;
  resetAt: number;
}

const authAttempts = new Map<string, Window>();
const sessionsByUid = new Map<string, number>();
const sessionsByIp = new Map<string, number>();

/** Behind Render the client address arrives in the forwarded headers. */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || null;
  const real = headers.get('x-real-ip');
  return real ? real.trim() : null;
}

function prune<T>(map: Map<string, T>, keep: (value: T) => boolean): void {
  if (map.size < MAP_PRUNE_SIZE) return;
  for (const [key, value] of map) if (!keep(value)) map.delete(key);
}

/** Counts one authentication attempt for the address. Throws when over quota. */
export function checkAuthAttempt(ip: string | null): void {
  const key = ip ?? NO_IP_KEY;
  const limit = ip ? AUTH_MAX_PER_IP : AUTH_MAX_NO_IP;
  const now = Date.now();
  const window = authAttempts.get(key);
  if (!window || window.resetAt <= now) {
    prune(authAttempts, (entry) => entry.resetAt > now);
    authAttempts.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return;
  }
  window.count += 1;
  if (window.count > limit) {
    throw new Error('Too many connection attempts. Wait a minute and try again.');
  }
}

/**
 * Counts an accepted session. Throws before counting when the account or the
 * address already holds too many open connections.
 */
export function noteSession(uid: string, ip: string | null): void {
  if ((sessionsByUid.get(uid) ?? 0) >= MAX_SESSIONS_PER_UID) {
    throw new Error('Too many open connections for this account.');
  }
  if (ip && (sessionsByIp.get(ip) ?? 0) >= MAX_SESSIONS_PER_IP) {
    throw new Error('Too many open connections from this network.');
  }
  sessionsByUid.set(uid, (sessionsByUid.get(uid) ?? 0) + 1);
  if (ip) sessionsByIp.set(ip, (sessionsByIp.get(ip) ?? 0) + 1);
}

/** Frees one counted session when a connection closes. */
export function releaseSession(uid: string, ip: string | null): void {
  const byUid = (sessionsByUid.get(uid) ?? 0) - 1;
  if (byUid > 0) sessionsByUid.set(uid, byUid);
  else sessionsByUid.delete(uid);

  if (!ip) return;
  const byIp = (sessionsByIp.get(ip) ?? 0) - 1;
  if (byIp > 0) sessionsByIp.set(ip, byIp);
  else sessionsByIp.delete(ip);
}
