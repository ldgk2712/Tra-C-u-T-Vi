import dotenv from 'dotenv';
import path from 'node:path';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { createApp } from './server/app';
import { EMULATOR, googleKeys } from './server/auth';
import { readConfig } from './server/ai/config';
import { AiGateway } from './server/ai/gateway';
import { routeId } from './server/ai/types';
import { firestore, memoryDocuments } from './server/firestore';
import { ReadingQueue, type Job } from './server/queue/queue';
import { firestoreCache, layeredCache, memoryCache } from './server/readingCache';
import { serveBuild } from './server/static';

// .env.override thắng cả biến môi trường có sẵn (cần cho Google AI Studio); .env.local và .env chỉ bổ sung.
dotenv.config({ path: '.env.override', override: true, quiet: true });
dotenv.config({ path: ['.env.local', '.env'], quiet: true });

const PORT = Number(process.env.PORT) || 3000;
const number = (value: string | undefined, fallback: number) => Number(value) || fallback;

const { routes, warnings } = readConfig(process.env);
warnings.forEach((w) => console.warn(`[ai] ${w}`));
for (const [task, list] of Object.entries(routes)) console.log(`[ai] ${task}: ${list.map(routeId).join(' → ') || 'tắt'}`);

const AUTH_EMULATED = process.env.NODE_ENV !== 'production' && Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
const EMULATED = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const projectId = EMULATED ? 'demo-astrotuvi' : firebaseConfig.projectId;
const documents = process.env.AI_CACHE === 'firestore'
  ? firestore({ projectId, databaseId: EMULATED ? '(default)' : firebaseConfig.firestoreDatabaseId, env: process.env })
  : null;
const cache = documents ? layeredCache(memoryCache(), firestoreCache(documents('aiCache'))) : memoryCache();
const ai = new AiGateway(routes);

// Có email người quản lý thì bài luận đi qua hàng đợi, xem docs/HANG-DOI-AI.md.
const operators = (process.env.OPERATOR_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
const mcpSecret = process.env.MCP_SECRET ?? '';
const queue = operators.length
  ? new ReadingQueue({ jobs: documents?.<Job>('aiJobs') ?? memoryDocuments<Job>(), settings: documents?.('aiSettings') ?? memoryDocuments(), cache, ai })
  : undefined;
if (queue) {
  console.log(`[queue] bật, kết nối MCP ${mcpSecret.length >= 32 ? 'bật' : 'tắt (cần MCP_SECRET từ 32 ký tự)'}`);
  if (!documents) console.warn('[queue] AI_CACHE chưa đặt là firestore: yêu cầu chỉ nằm trong bộ nhớ và mất khi máy chủ khởi động lại.');
}

const app = createApp({
  ai, cache, queue, operators,
  mcpSecret: mcpSecret.length >= 32 ? mcpSecret : undefined,
  projectId: AUTH_EMULATED ? 'demo-astrotuvi' : firebaseConfig.projectId,
  loadKeys: AUTH_EMULATED ? EMULATOR : googleKeys(),
  limits: {
    guest: number(process.env.AI_GUEST_PER_HOUR, 12),
    member: number(process.env.AI_MEMBER_PER_HOUR, 60),
    daily: number(process.env.AI_TOTAL_PER_DAY, 2000),
  },
});

if (process.env.NODE_ENV === 'production') {
  serveBuild(app, path.resolve('dist'));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => console.log(`AstroTuVi: http://localhost:${PORT}`));
