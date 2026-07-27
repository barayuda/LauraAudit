import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { auditHistoryPlugin } from './vite-plugins/laura-audit-history.js';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), auditHistoryPlugin()],
  server: {
    port: 14024,
    open: true
  }
});
