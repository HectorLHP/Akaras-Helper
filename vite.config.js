import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { licenseInventory } from './license-inventory.js';
import {seoPagesPlugin} from './seo-build.js';
import vuetify from 'vite-plugin-vuetify'; // Import the Vuetify plugin

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    licenseInventory(),
    seoPagesPlugin(),
    vuetify({ autoImport: true }), // Enable Vuetify auto-import
  ],
  server: {
    port: 8000,
    host: '127.0.0.1',
    strictPort: true,
  },
  preview: {host: '127.0.0.1', strictPort: true},
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
