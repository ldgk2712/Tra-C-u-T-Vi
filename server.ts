import dotenv from 'dotenv';
import path from 'node:path';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { createApp } from './server/app';
import { googleKeys } from './server/auth';
import { readConfig } from './server/ai/config';
import { AiGateway } from './server/ai/gateway';
import { routeId } from './server/ai/types';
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

const app = createApp({
  ai: new AiGateway(routes),
  cache: process.env.AI_CACHE === 'firestore'
    ? layeredCache(memoryCache(), firestoreCache({ projectId: firebaseConfig.projectId, databaseId: firebaseConfig.firestoreDatabaseId, env: process.env }))
    : memoryCache(),
  projectId: firebaseConfig.projectId,
  loadKeys: googleKeys(),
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
