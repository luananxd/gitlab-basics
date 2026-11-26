import { createApp } from 'vue';

import App from './App.vue';

import { getUserPreferredLanguage, i18n, setLanguage } from '@/hooks/useLanguage';

import '@/assets/styles/style.css';

function bootstrap() {
  try {
    const userLanguage = getUserPreferredLanguage();
    setLanguage(userLanguage);
  } catch (error: unknown) {
    console.error('Failed to load preferred language; using English', error);
    setLanguage('en');
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument -- ESLint cannot infer Vue SFC imports; vue-tsc checks App.
  createApp(App).use(i18n).mount('#app');
}

bootstrap();
