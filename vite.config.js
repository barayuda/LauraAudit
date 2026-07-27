import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { auditHistoryPlugin } from './vite-plugins/laura-audit-history.js';
import { agentProxyPlugin } from './vite-plugins/laura-agent-proxy.js';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Third arg '' loads all env vars (not just VITE_-prefixed ones) so
  // ANTHROPIC_API_KEY can stay server-side only, never exposed to the client bundle.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      vue(),
      auditHistoryPlugin(),
      agentProxyPlugin({ apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL }),
    ],
    server: {
      port: 14024,
      open: true
    }
  };
});
