import { createI18n } from 'vue-i18n';

import { SUPPORTED_LANGUAGES } from '@/constants/language';

import arJSON from '../../public/locale/ar.json';
import deJSON from '../../public/locale/de.json';
import enJSON from '../../public/locale/en.json';
import frJSON from '../../public/locale/fr.json';
import ruJSON from '../../public/locale/ru.json';
import zhJSON from '../../public/locale/zh.json';

import type { Language } from '@/types/language';

export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en: enJSON,
    fr: frJSON,
    de: deJSON,
    ru: ruJSON,
    ar: arJSON,
    zh: zhJSON,
  },
});

const isSupportedLanguage = (value: string): value is Language => {
  const set = new Set<string>(SUPPORTED_LANGUAGES);
  return set.has(value);
};

export const getUserPreferredLanguage = (): Language => {
  for (const language of navigator.languages) {
    const code = language.toLowerCase().split('-')[0];
    const supported = SUPPORTED_LANGUAGES.find((language) => language === code);
    if (supported) return supported;
  }

  return 'en';
};

function getWritingDirection(language: Language): 'rtl' | 'ltr' {
  if (language === 'ar') return 'rtl';
  return 'ltr';
}

export const setLanguage = (language: string) => {
  if (!isSupportedLanguage(language)) return;

  i18n.global.locale.value = language;
  document.documentElement.lang = language;
  document.documentElement.dir = getWritingDirection(language);
};

export function useLanguage() {
  return {
    locale: i18n.global.locale,
    setLanguage,
  };
}
