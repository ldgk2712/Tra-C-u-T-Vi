import compression from 'compression';
import express, { type Express } from 'express';
import path from 'node:path';

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' data: https://*.googleapis.com",
  "frame-src https://*.firebaseapp.com https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Google AI Studio hiển thị ứng dụng trong khung.
  "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  // Đăng nhập Google mở cửa sổ riêng nên cần allow-popups.
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

/** Phục vụ bản build. Tệp có mã băm được cache lâu dài, index.html thì không. */
export function serveBuild(app: Express, dist: string) {
  app.use((_req, res, next) => {
    res.set(SECURITY_HEADERS);
    next();
  });
  app.use(compression());
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html'));
  });
}
