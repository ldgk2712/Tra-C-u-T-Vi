import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Chỉ đưa biến tiền tố VITE_ và khóa công khai Clerk (NEXT_PUBLIC_CLERK_) vào trình duyệt; tuyệt đối không lộ khóa máy chủ.
export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_CLERK_'],
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022' },
});
