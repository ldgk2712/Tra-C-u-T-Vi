import { createPublicKey, verify, type JsonWebKey } from 'node:crypto';

const JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export type KeyLoader = () => Promise<Record<string, JsonWebKey>>;

export function googleKeys(): KeyLoader {
  let cache: { keys: Record<string, JsonWebKey>; expires: number } | null = null;
  return async () => {
    if (cache && cache.expires > Date.now()) return cache.keys;
    const response = await fetch(JWK_URL, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`JWK ${response.status}`);
    const body = (await response.json()) as { keys: (JsonWebKey & { kid: string })[] };
    cache = { keys: Object.fromEntries(body.keys.map((k) => [k.kid, k])), expires: Date.now() + 3_600_000 };
    return cache.keys;
  };
}

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/** Kiểm tra Firebase ID token. Trả về uid, hoặc null nếu token không hợp lệ. */
export async function verifyIdToken(token: string, projectId: string, loadKeys: KeyLoader): Promise<string | null> {
  try {
    const [head, body, signature] = token.split('.');
    const header = decode(head);
    const claims = decode(body);
    const now = Date.now() / 1000;
    if (header.alg !== 'RS256') return null;
    if (claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!(claims.exp > now) || !(claims.iat <= now + 60) || typeof claims.sub !== 'string' || !claims.sub) return null;
    const jwk = (await loadKeys())[header.kid];
    if (!jwk) return null;
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    const valid = verify('RSA-SHA256', Buffer.from(`${head}.${body}`), key, Buffer.from(signature, 'base64url'));
    return valid ? claims.sub : null;
  } catch {
    return null;
  }
}
