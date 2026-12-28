import { createApp } from './app';
import { EMULATOR, clerkDomainFromPublishableKey, clerkKeys } from './auth';
import { readConfig } from './ai/config';
import { AiGateway } from './ai/gateway';
import { routeId } from './ai/types';
import { lazySqlClientFromEnv, memoryDocuments, memoryProfileStore, sqlDocuments, sqlProfileStore } from './db';
import { ReadingQueue, type Job } from './queue/queue';
import { documentCache, layeredCache, memoryCache } from './readingCache';

const number = (value: string | undefined, fallback: number) => Number(value) || fallback;

/** Lắp ứng dụng từ biến môi trường. Dùng chung cho máy chủ thường (server.ts) và Vercel (server/vercel.ts). */
export function buildApp(env: NodeJS.ProcessEnv) {
  const { routes, warnings } = readConfig(env);
  warnings.forEach((w) => console.warn(`[ai] ${w}`));
  for (const [task, list] of Object.entries(routes)) console.log(`[ai] ${task}: ${list.map(routeId).join(' → ') || 'tắt'}`);

  const sql = lazySqlClientFromEnv(env);
  const documents = sql ? sqlDocuments(sql) : null;
  const profiles = sql ? sqlProfileStore(sql) : memoryProfileStore();
  const useDbCache = Boolean(documents) && env.AI_CACHE !== 'memory';
  const cache = useDbCache && documents ? layeredCache(memoryCache(), documentCache(documents('aiCache'))) : memoryCache();
  if (sql) console.log(`[db] đã bật ${env.TURSO_DATABASE_URL?.trim() ? 'Turso (libSQL)' : 'SQLite nội bộ'}`);
  const ai = new AiGateway(routes);

  const authEmulated = env.NODE_ENV !== 'production' && (env.AUTH_EMULATOR === '1' || Boolean(env.FIREBASE_AUTH_EMULATOR_HOST));
  const clerkPublishableKey =
    env.CLERK_PUBLISHABLE_KEY?.trim() ||
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ||
    '';
  const clerkSecretKey = env.CLERK_SECRET_KEY?.trim() || '';
  const clerkDomain = clerkDomainFromPublishableKey(clerkPublishableKey);
  const issuer = env.CLERK_ISSUER?.trim() || (clerkDomain ? `https://${clerkDomain}` : undefined);
  const loadKeys = authEmulated
    ? EMULATOR
    : clerkKeys({ publishableKey: clerkPublishableKey, secretKey: clerkSecretKey, jwksUrl: env.CLERK_JWKS_URL });
  if (authEmulated) console.log('[auth] chế độ kiểm thử cục bộ (EMULATOR)');
  else if (clerkPublishableKey) console.log(`[auth] Clerk đã bật (${clerkDomain ?? 'custom'})`);

  // Có email người quản lý thì bài luận đi qua hàng đợi, xem docs/HANG-DOI-AI.md.
  const operators = (env.OPERATOR_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  const mcpSecret = env.MCP_SECRET ?? '';
  const trustProxy = env.TRUST_PROXY === '0' || env.TRUST_PROXY === 'false' ? false : Number(env.TRUST_PROXY) || 1;
  const publicTuviMcp = env.MCP_TUVI_PUBLIC === '1' || env.MCP_TUVI_PUBLIC === 'true';
  const queue = operators.length
    ? new ReadingQueue({ jobs: documents?.<Job>('aiJobs') ?? memoryDocuments<Job>(), settings: documents?.('aiSettings') ?? memoryDocuments(), cache, ai })
    : undefined;
  if (queue) {
    console.log(`[queue] bật, kết nối MCP ${mcpSecret.length >= 32 ? 'bật' : 'tắt (cần MCP_SECRET từ 32 ký tự)'}`);
    if (!documents) console.warn('[queue] chưa cấu hình TURSO_DATABASE_URL/SQLITE_PATH: yêu cầu chỉ nằm trong bộ nhớ và mất khi máy chủ khởi động lại.');
  }

  return createApp({
    ai,
    cache,
    profiles,
    queue,
    operators,
    mcpSecret: mcpSecret.length >= 32 ? mcpSecret : undefined,
    trustProxy,
    publicTuviMcp,
    projectId: issuer ?? 'astrotuvi',
    issuer,
    clerkPublishableKey: authEmulated ? undefined : clerkPublishableKey || undefined,
    clerkSecretKey: clerkSecretKey || undefined,
    loadKeys,
    limits: {
      guest: number(env.AI_GUEST_PER_HOUR, 12),
      member: number(env.AI_MEMBER_PER_HOUR, 60),
      daily: number(env.AI_TOTAL_PER_DAY, 2000),
    },
  });
}
