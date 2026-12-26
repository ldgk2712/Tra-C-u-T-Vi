import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Không đưa biến môi trường nào của máy chủ (như GEMINI_API_KEY) vào bản build phía trình duyệt.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022' },
});
