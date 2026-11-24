import { createI18n } from 'vue-i18n';

export const SUPPORTED_LANGUAGES = ['en', 'fr', 'de', 'ru', 'ar', 'zh'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {},
});

/**
 * Выбирает первый поддерживаемый язык из списка предпочтений пользователя.
 * Региональные теги приводятся к базовому языку, например fr-FR → fr.
 *
 * @param languages Языки в порядке приоритета, например navigator.languages.
 * @returns Первый поддерживаемый язык либо en, если совпадений нет.
 */
export function getLanguage(languages: readonly string[]): Language {
  for (const language of languages) {
    const code = language.toLowerCase().split('-')[0];
    const supported = SUPPORTED_LANGUAGES.find((language) => language === code);
    if (supported) return supported;
  }

  return 'en';
}

/**
 * Загружает переводы из public/locale/{language}.json с учётом базового пути приложения.
 * Повторно не загружает язык, сообщения которого уже зарегистрированы в Vue I18n.
 *
 * @param language Поддерживаемый язык переводов.
 * @returns Промис, завершающийся после регистрации сообщений в Vue I18n.
 * @throws Если запрос завершился сетевой или HTTP-ошибкой либо ответ не является JSON.
 */
async function loadMessages(language: Language): Promise<void> {
  if (i18n.global.availableLocales.includes(language)) return;

  const response = await fetch(`${import.meta.env.BASE_URL}locale/${language}.json`);
  if (!response.ok) {
    throw new Error(`Cannot load ${language} translations: HTTP ${String(response.status)}`);
  }

  i18n.global.setLocaleMessage(language, await response.json());
}

/**
 * Загружает английские резервные переводы и переводы выбранного языка, затем включает его.
 * Обновляет язык и направление текста корневого HTML-элемента после загрузки сообщений.
 *
 * @param language Поддерживаемый язык приложения.
 * @returns Промис, завершающийся после переключения Vue I18n и обновления html.lang.
 * @throws Если загрузка резервных или выбранных переводов завершилась ошибкой.
 */
export async function setLanguage(language: Language): Promise<void> {
  await loadMessages('en');
  await loadMessages(language);
  i18n.global.locale.value = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
}
