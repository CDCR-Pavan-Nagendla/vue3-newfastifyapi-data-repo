import dotenv from 'dotenv';
import analyze from 'rollup-plugin-analyzer';
dotenv.config(); // Load environment variables from .env file
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import IconsResolver from 'unplugin-icons/resolver';
import Icons from 'unplugin-icons/vite';
import { PrimeVueResolver } from '@primevue/auto-import-resolver';
import Components from 'unplugin-vue-components/vite';
import { defineConfig } from 'vite';
import removeConsole from 'vite-plugin-remove-console';
import packageJson from './package.json';

// https://vitejs.dev/config/
export default defineConfig({
  optimizeDeps: {
    noDiscovery: true,
  },
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(`${packageJson.version}`),
  },
  plugins: [
    vue(),
    removeConsole(),
    AutoImport({
      dts: false,
      imports: [
        'vue',
        'pinia',
        { '@/stores/app': ['useAppStore'] },
        { '@/stores/device': ['useDeviceStore'] },
        { '@/stores/userInfo': ['useUserInfoStore'] },
        { '@/stores/userPreference': ['useUserPreferenceStore'] },
        { '@/stores/alerts': ['useAlertsStore'] },
      ],
      resolvers: [
        IconsResolver({
          componentPrefix: 'icon',
          enabledCollections: ['mdi'],
        }),
      ],
      eslintrc: {
        enabled: true,
      },
    }),
    Components({
      dts: false,
      dirs: ['src/layout', 'src/pages', 'src/composables', 'src/components'],
      types: [
        {
          from: 'vue-router',
          names: ['RouterLink', 'RouterView'],
        },
      ],
      resolvers: [IconsResolver(), PrimeVueResolver()],
    }),
    Icons({
      compiler: 'vue3',
    }),
  ],
  base: '/',
  build: {
    target: 'esnext',
    rollupOptions: {
      plugins: [analyze({ summaryOnly: true, limit: 5, hideDeps: true })],
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
    proxy: {
      '^/api': {
        changeOrigin: true,
        // eslint-disable-next-line no-undef
        target: process.env.VITE_APP_PROXY_TARGET,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
    socket: false,
    hmr: false,
  },
});
