import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { i18n, initI18n } from './i18n';
import { router } from './router';
import './styles/main.css';

// La langue est chargée avant le premier rendu pour éviter un flash de clés non traduites.
initI18n().finally(() => createApp(App).use(createPinia()).use(router).use(i18n).mount('#app'));
