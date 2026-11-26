import type { Language } from "@/types/language";

export const LOCALE_TO_DATE_FORMAT: Record<Language, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  fr: 'fr-FR',
  de: 'de-DE',
  ar: 'ar',
  zh: 'zh-CN',
}

export const SUPPORTED_LANGUAGES: Language[] = [
  'en',
  'fr',
  'de',
  'ru',
  'ar',
  'zh',
];
