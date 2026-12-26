import type { Language } from '@/types/language';

export const LOCALE_TO_DATE_FORMAT: Record<Language, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
  ar: 'ar',
  zh: 'zh-CN',
  ko: 'ko-KR',
  de: 'de-DE',
};

export const SUPPORTED_LANGUAGES: Language[] = ['en', 'fr', 'es', 'ar', 'zh', 'ko', 'de'];
