import { createApp } from 'vue';

import App from './App.vue';

import { getLanguage, i18n, setLanguage } from '@/libs/i18n';

import '@/assets/styles/style.css';

async function bootstrap(): Promise<void> {
  try {
    await setLanguage(getLanguage(navigator.languages));
  } catch (error: unknown) {
    console.error('Failed to load preferred language; using English', error);
    await setLanguage('en');
  }
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument -- ESLint cannot infer Vue SFC imports; vue-tsc checks App.
  createApp(App).use(i18n).mount('#app');
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to initialize the application', error);
});
