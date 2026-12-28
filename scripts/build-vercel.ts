/**
 * Đóng gói cho Vercel theo Build Output API: dist thành tệp tĩnh, máy chủ thành một hàm.
 * https://vercel.com/docs/build-output-api
 */
import { build } from 'esbuild';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { SECURITY_HEADERS } from '../server/static';

const OUT = '.vercel/output';
const FUNCTION = `${OUT}/functions/api.func`;
const json = (file: string, value: unknown) => writeFile(file, JSON.stringify(value, null, 2));

await rm(OUT, { recursive: true, force: true });
await mkdir(FUNCTION, { recursive: true });
await cp('dist', `${OUT}/static`, { recursive: true });
await build({
  entryPoints: ['server/vercel.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['node:sqlite'],
  outfile: `${FUNCTION}/index.js`,
});
await json(`${FUNCTION}/package.json`, { type: 'commonjs' });
await json(`${FUNCTION}/.vc-config.json`, {
  runtime: 'nodejs22.x',
  handler: 'index.js',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  // Dài hơn trần 170 giây của một lượt luận giải.
  maxDuration: 200,
  regions: ['sin1'],
});
await json(`${OUT}/config.json`, {
  version: 3,
  routes: [
    { src: '/.*', headers: SECURITY_HEADERS, continue: true },
    { src: '/(?:api|mcp)(?:/.*)?', dest: '/api' },
    { src: '/assets/.*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    { handle: 'filesystem' },
    { src: '/assets/.*', status: 404, headers: { 'Cache-Control': 'no-store' } },
    { src: '/.*', dest: '/index.html' },
  ],
});
