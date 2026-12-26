import { defineConfig } from '@playwright/test';

const account = process.argv.some((a) => a.includes('account'));

/** `web` chạy trên bản build production với máy chủ Gemini giả lập; `account` cần Firebase Emulator (npm run test:account). */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: 'list',
  use: { trace: 'off', locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' },
  projects: [
    { name: 'web', testMatch: 'web.spec.ts', use: { baseURL: 'http://127.0.0.1:3100' } },
    { name: 'account', testMatch: 'account.spec.ts', use: { baseURL: 'http://127.0.0.1:3101' } },
  ],
  webServer: account
    ? [{ command: 'tsx server.ts', url: 'http://127.0.0.1:3101/api/health', env: { PORT: '3101', VITE_FIREBASE_EMULATOR: '1', AI_CACHE: 'firestore', OPERATOR_EMAILS: 'chutrang@example.com', MCP_SECRET: 'bi-mat-thu-nghiem-dai-hon-32-ky-tu', GEMINI_API_KEY: '', GROQ_API_KEY: '', OPENROUTER_API_KEY: '' } }]
    : [
      { command: 'node tests/e2e/fake-gemini.mjs', url: 'http://127.0.0.1:9090', reuseExistingServer: true },
      {
        command: 'npm run build && node dist-server/server.js', url: 'http://127.0.0.1:3100/api/health', timeout: 120_000,
        env: { NODE_ENV: 'production', PORT: '3100', GEMINI_API_KEY: 'e2e-secret-key', AI_FREE_ACCOUNTS: 'gemini', GROQ_API_KEY: '', OPENROUTER_API_KEY: '', OLLAMA_BASE_URL: '', GEMINI_BASE_URL: 'http://127.0.0.1:9090', AI_GUEST_PER_HOUR: '500' },
      },
    ],
});
