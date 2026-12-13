import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { i18n, initI18n } from './i18n';
import { router } from './router';
import { registerServiceWorker } from './services/pwa';
import './styles/main.css';
import './styles/modern.css';

// La langue est chargée avant le premier rendu pour éviter un flash de clés non traduites.
try {
  await initI18n();
} catch (e) {
  console.error(e); // l'app démarre quand même, en français
}
createApp(App).use(createPinia()).use(router).use(i18n).mount('#app');
registerServiceWorker();
