import { fileURLToPath, URL } from 'node:url';
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    vue(),
    // Traductions précompilées à la construction : pas de compilateur de messages dans le bundle, et une langue = un fichier chargé à la demande.
    VueI18nPlugin({ include: fileURLToPath(new URL('./src/locales/**', import.meta.url)), runtimeOnly: true, compositionOnly: true, fullInstall: false }),
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
