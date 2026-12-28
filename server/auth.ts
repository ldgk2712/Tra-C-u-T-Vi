import { createPublicKey, verify, type JsonWebKey } from 'node:crypto';

const GOOGLE_JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const MIN_TTL_MS = 300_000;
const MAX_TTL_MS = 21_600_000;
const DEFAULT_TTL_MS = 3_600_000;
const MAX_TOKEN_LENGTH = 4096;
const EMAIL_CACHE_TTL_MS = 600_000;

export type KeyLoader = () => Promise<Record<string, JsonWebKey>>;

function parseMaxAge(header: string | null): number {
  const match = header ? /\bmax-age=(\d+)\b/i.exec(header) : null;
  if (!match) return DEFAULT_TTL_MS;
  return Math.min(MAX_TTL_MS, Math.max(MIN_TTL_MS, Number(match[1]) * 1000));
}

export function jwksLoader(url: string, headers: Record<string, string> = {}): KeyLoader {
  let cache: { keys: Record<string, JsonWebKey>; expires: number } | null = null;
  let inflight: Promise<Record<string, JsonWebKey>> | null = null;
  return async () => {
    if (cache && cache.expires > Date.now()) return cache.keys;
    if (!inflight) {
      inflight = (async () => {
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error(`JWK ${response.status}`);
        const body = (await response.json()) as { keys: (JsonWebKey & { kid: string })[] };
        const keys = Object.fromEntries(body.keys.map((k) => [k.kid, k]));
        cache = { keys, expires: Date.now() + parseMaxAge(response.headers.get('cache-control')) };
        return keys;
      })().finally(() => {
        inflight = null;
      });
    }
    return inflight;
  };
}

export function googleKeys(): KeyLoader {
  return jwksLoader(GOOGLE_JWK_URL);
}

/** Giải mã Frontend API domain từ Clerk Publishable Key (`pk_test_...` / `pk_live_...`). */
export function clerkDomainFromPublishableKey(publishableKey: string | undefined): string | null {
  if (!publishableKey) return null;
  const match = /^pk_(?:test|live)_([A-Za-z0-9+/=_-]+)$/.exec(publishableKey.trim());
  if (!match) return null;
  try {
    const decoded = Buffer.from(match[1], 'base64').toString('utf8').replace(/\$$/, '').trim();
    return /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function clerkKeys(options: { publishableKey?: string; secretKey?: string; jwksUrl?: string }): KeyLoader {
  const url = options.jwksUrl?.trim();
  if (url) return jwksLoader(url);
  const domain = clerkDomainFromPublishableKey(options.publishableKey);
  if (domain) return jwksLoader(`https://${domain}/.well-known/jwks.json`);
  if (options.secretKey) {
    return jwksLoader('https://api.clerk.com/v1/jwks', { Authorization: `Bearer ${options.secretKey}` });
  }
  return googleKeys();
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const decode = (part: string): unknown => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/** Token kiểm thử không có chữ ký. `server/main.ts` chỉ bật giá trị này ngoài production. */
export const EMULATOR = 'emulator';

export interface Identity { uid: string; email: string | null }

export interface VerifyOptions {
  /** Giá trị `iss` mong đợi (ví dụ `https://xxx.clerk.accounts.dev` hoặc `https://securetoken.google.com/<id>`). */
  issuer?: string;
  /** Tra email từ Clerk Backend API khi JWT session mặc định chưa đính kèm claim `email`. */
  clerkSecretKey?: string;
}

const emailCache = new Map<string, { email: string | null; expires: number }>();

async function fetchClerkEmail(uid: string, secretKey: string): Promise<string | null> {
  const cached = emailCache.get(uid);
  if (cached && cached.expires > Date.now()) return cached.email;
  try {
    const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      primary_email_address_id?: string;
      email_addresses?: Array<{ id?: string; email_address?: string; verification?: { status?: string } }>;
    };
    const primary = data.email_addresses?.find((e) => e.id === data.primary_email_address_id) ?? data.email_addresses?.[0];
    const verified = !primary?.verification?.status || primary.verification.status === 'verified';
    const email = verified && typeof primary?.email_address === 'string' ? primary.email_address.toLowerCase() : null;
    emailCache.set(uid, { email, expires: Date.now() + EMAIL_CACHE_TTL_MS });
    return email;
  } catch {
    return null;
  }
}

/**
 * Kiểm tra JWT (Clerk RS256 JWKS, Google/Firebase RS256, hoặc token giả lập ngoài production).
 * Trả về `null` nếu token không hợp lệ.
 */
export async function verifyIdToken(
  token: string,
  expectedIssuerOrProjectId: string,
  loadKeys: KeyLoader | typeof EMULATOR,
  options: VerifyOptions = {},
): Promise<Identity | null> {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [head, body, signature] = parts;
    const header = decode(head);
    const claims = decode(body);
    if (!isPlainObject(header) || !isPlainObject(claims)) return null;
    const now = Date.now() / 1000;
    if (loadKeys !== EMULATOR && header.alg !== 'RS256') return null;

    if (loadKeys === EMULATOR) {
      if (typeof claims.sub !== 'string' || !claims.sub) return null;
      if (typeof claims.exp === 'number' && !(claims.exp > now)) return null;
      const email = claims.email_verified === true && typeof claims.email === 'string' ? claims.email.toLowerCase() : null;
      return { uid: claims.sub, email };
    }

    const expectedIss = options.issuer ?? (
      expectedIssuerOrProjectId.startsWith('https://')
        ? expectedIssuerOrProjectId
        : `https://securetoken.google.com/${expectedIssuerOrProjectId}`
    );
    if (claims.iss !== expectedIss) return null;
    // Firebase ID token bắt buộc kiểm `aud`; Clerk session token mặc định dùng `iss` (và tùy chọn `azp`).
    if (expectedIss.startsWith('https://securetoken.google.com/') && claims.aud !== expectedIssuerOrProjectId) {
      return null;
    }
    if (typeof claims.exp !== 'number' || !(claims.exp > now)) return null;
    if (typeof claims.nbf === 'number' && claims.nbf > now + 60) return null;
    if (typeof claims.iat === 'number' && claims.iat > now + 60) return null;
    if (typeof claims.sub !== 'string' || !claims.sub) return null;
    if (!signature || typeof header.kid !== 'string' || !header.kid) return null;

    const keys = await loadKeys();
    const jwk = Object.hasOwn(keys, header.kid) ? keys[header.kid] : undefined;
    if (!jwk) return null;
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    const valid = verify('RSA-SHA256', Buffer.from(`${head}.${body}`), key, Buffer.from(signature, 'base64url'));
    if (!valid) return null;

    let email: string | null =
      (claims.email_verified === true || claims.email_verified === undefined) &&
      typeof claims.email === 'string' &&
      claims.email.includes('@')
        ? claims.email.toLowerCase()
        : null;
    if (!email && options.clerkSecretKey) {
      email = await fetchClerkEmail(claims.sub, options.clerkSecretKey);
    }
    return { uid: claims.sub, email };
  } catch {
    return null;
  }
}
