import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // 如果您的 GitHub Pages 路徑是 /circadian-pulse/，請保持此設定
  // 如果您的 GitHub Pages 是根路徑（例如使用自訂網域），請改為 base: '/'
  base: '/circadian-pulse/',
});
