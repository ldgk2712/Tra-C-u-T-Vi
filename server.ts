import dotenv from 'dotenv';
import path from 'node:path';
import { buildApp } from './server/main';
import { serveBuild } from './server/static';

// .env.override thắng cả biến môi trường có sẵn (cần cho Google AI Studio); .env.local và .env chỉ bổ sung.
dotenv.config({ path: '.env.override', override: true, quiet: true });
dotenv.config({ path: ['.env.local', '.env'], quiet: true });

const PORT = Number(process.env.PORT) || 3000;
const app = buildApp(process.env);

if (process.env.NODE_ENV === 'production') {
  serveBuild(app, path.resolve('dist'));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => console.log(`AstroTuVi: http://localhost:${PORT}`));
