import { verify as verifySignature } from 'node:crypto';
import { X509Certificate } from 'node:crypto';

/**
 * Checks a Firebase ID token without a service account.
 *
 * The token is signed by Google with RS256. We fetch Google's public
 * certificates, check the signature, then check that the token was issued for
 * this Firebase project and has not expired. No secret is stored on the server.
 */
const CERTIFICATES_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ONE_HOUR = 60 * 60 * 1000;
// A slow local clock can make a fresh token look like it comes from the future.
const CLOCK_SKEW_MS = 5 * 60 * 1000;

interface TokenHeader {
  alg?: string;
  kid?: string;
}

interface TokenPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  user_id?: string;
  exp?: number;
  iat?: number;
  email?: string;
  name?: string;
}

let cache: { loadedAt: number; certificates: Record<string, string> } | null = null;

async function certificates(): Promise<Record<string, string>> {
  if (cache && Date.now() - cache.loadedAt < ONE_HOUR) return cache.certificates;
  const response = await fetch(CERTIFICATES_URL);
  if (!response.ok) {
    throw new Error(`Could not load Google signing keys (${response.status})`);
  }
  const body = (await response.json()) as Record<string, string>;
  cache = { loadedAt: Date.now(), certificates: body };
  return body;
}

function decode<T>(part: string): T {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as T;
}

export interface GoogleTokenUser {
  uid: string;
  email: string | null;
  name: string | null;
}

export async function verifyFirebaseIdToken(
  token: string,
  projectId: string,
): Promise<GoogleTokenUser> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed authentication token');

  const [rawHeader, rawPayload, rawSignature] = parts;
  const header = decode<TokenHeader>(rawHeader);
  const payload = decode<TokenPayload>(rawPayload);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token signature');
  }

  const publicKeys = await certificates();
  const certificate = publicKeys[header.kid];
  if (!certificate) throw new Error('Unknown token signing key');

  const publicKey = new X509Certificate(certificate).publicKey;
  const signatureOk = verifySignature(
    'RSA-SHA256',
    Buffer.from(`${rawHeader}.${rawPayload}`),
    publicKey,
    Buffer.from(rawSignature, 'base64url'),
  );
  if (!signatureOk) throw new Error('Invalid token signature');

  const now = Date.now();
  if (payload.aud !== projectId) throw new Error('Token is for another project');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token issuer does not match this project');
  }
  if (!payload.sub || payload.user_id !== payload.sub) throw new Error('Token has no user');
  if (!payload.exp || payload.exp * 1000 <= now) throw new Error('Token has expired');
  if (!payload.iat || payload.iat * 1000 > now + CLOCK_SKEW_MS) {
    throw new Error('Token was issued in the future');
  }

  return {
    uid: payload.sub,
    email: payload.email ?? null,
    name: payload.name ?? null,
  };
}
