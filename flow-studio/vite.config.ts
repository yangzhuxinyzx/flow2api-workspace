import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { flow2apiPlugin } from './flow2apiPlugin.ts';

// flow-studio 自带 flow2api 代理（Vite plugin），不再依赖 codex server.mjs
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      flow2apiPlugin(
        env.FLOW2API_BASE_URL || 'http://156.226.174.161:38000',
        env.FLOW2API_API_KEY || '',
      ),
    ],
  };
});
