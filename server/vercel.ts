import { buildApp } from './main';

/** Hàm Vercel cho /api và /mcp. Trang tĩnh do Vercel phục vụ, xem scripts/build-vercel.ts. */
export default buildApp(process.env);
