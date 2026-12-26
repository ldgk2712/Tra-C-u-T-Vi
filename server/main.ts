import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import { createApp } from './app';
import { EMULATOR, googleKeys } from './auth';
import { readConfig } from './ai/config';
import { AiGateway } from './ai/gateway';
import { routeId } from './ai/types';
import { firestore, memoryDocuments } from './firestore';
import { ReadingQueue, type Job } from './queue/queue';
import { firestoreCache, layeredCache, memoryCache } from './readingCache';

const number = (value: string | undefined, fallback: number) => Number(value) || fallback;

/** Lắp ứng dụng từ biến môi trường. Dùng chung cho máy chủ thường (server.ts) và Vercel (server/vercel.ts). */
export function buildApp(env: NodeJS.ProcessEnv) {
  const { routes, warnings } = readConfig(env);
  warnings.forEach((w) => console.warn(`[ai] ${w}`));
  for (const [task, list] of Object.entries(routes)) console.log(`[ai] ${task}: ${list.map(routeId).join(' → ') || 'tắt'}`);

  const AUTH_EMULATED = env.NODE_ENV !== 'production' && Boolean(env.FIREBASE_AUTH_EMULATOR_HOST);
  const EMULATED = Boolean(env.FIRESTORE_EMULATOR_HOST);
  const projectId = EMULATED ? 'demo-astrotuvi' : firebaseConfig.projectId;
  const documents = env.AI_CACHE === 'firestore'
    ? firestore({ projectId, databaseId: EMULATED ? '(default)' : firebaseConfig.firestoreDatabaseId, env })
    : null;
  const cache = documents ? layeredCache(memoryCache(), firestoreCache(documents('aiCache'))) : memoryCache();
  const ai = new AiGateway(routes);

  // Có email người quản lý thì bài luận đi qua hàng đợi, xem docs/HANG-DOI-AI.md.
  const operators = (env.OPERATOR_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  const mcpSecret = env.MCP_SECRET ?? '';
  const queue = operators.length
    ? new ReadingQueue({ jobs: documents?.<Job>('aiJobs') ?? memoryDocuments<Job>(), settings: documents?.('aiSettings') ?? memoryDocuments(), cache, ai })
    : undefined;
  if (queue) {
    console.log(`[queue] bật, kết nối MCP ${mcpSecret.length >= 32 ? 'bật' : 'tắt (cần MCP_SECRET từ 32 ký tự)'}`);
    if (!documents) console.warn('[queue] AI_CACHE chưa đặt là firestore: yêu cầu chỉ nằm trong bộ nhớ và mất khi máy chủ khởi động lại.');
  }

  return createApp({
    ai, cache, queue, operators,
    mcpSecret: mcpSecret.length >= 32 ? mcpSecret : undefined,
    projectId: AUTH_EMULATED ? 'demo-astrotuvi' : firebaseConfig.projectId,
    loadKeys: AUTH_EMULATED ? EMULATOR : googleKeys(),
    limits: {
      guest: number(env.AI_GUEST_PER_HOUR, 12),
      member: number(env.AI_MEMBER_PER_HOUR, 60),
      daily: number(env.AI_TOTAL_PER_DAY, 2000),
    },
  });
}
