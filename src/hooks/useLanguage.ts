import { createI18n } from 'vue-i18n';

import { SUPPORTED_LANGUAGES } from '@/constants/language';
import arJSON from '@/locale/ar.json';
import deJSON from '@/locale/de.json';
import enJSON from '@/locale/en.json';
import esJSON from '@/locale/es.json';
import frJSON from '@/locale/fr.json';
import koJSON from '@/locale/ko.json';
import zhJSON from '@/locale/zh.json';

import type { Language } from '@/types/language';

export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en: enJSON,
    fr: frJSON,
    es: esJSON,
    ar: arJSON,
    zh: zhJSON,
    ko: koJSON,
    de: deJSON,
  },
});

export const getUserPreferredLanguage = (): Language => {
  for (const language of navigator.languages) {
    const code = language.toLowerCase().split('-')[0];
    const supported = SUPPORTED_LANGUAGES.find((language) => language === code);
    if (supported) return supported;
  }

  return 'en';
};

export const setLanguage = (language: string) => {
  const supported = SUPPORTED_LANGUAGES.find((code) => code === language);
  if (!supported) return;

  i18n.global.locale.value = supported;
  document.documentElement.lang = supported;
  document.documentElement.dir = supported === 'ar' ? 'rtl' : 'ltr';
};

export function useLanguage() {
  return {
    locale: i18n.global.locale,
    setLanguage,
  };
}
