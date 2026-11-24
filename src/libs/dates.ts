export const MILLISECONDS_PER_DAY = 86_400_000;

export type DateFormats = Record<'calendar' | 'weekday', Intl.DateTimeFormatOptions>;

export const DATE_LOCALES: Record<string, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  fr: 'fr-FR',
  de: 'de-DE',
  ar: 'ar',
  zh: 'zh-CN',
};

export const DATE_FORMATS = {
  calendar: {
    day: 'numeric',
    month: 'long',
  },
  weekday: {
    weekday: 'long',
  },
} satisfies DateFormats;

/**
 * Сериализует дату и время в UTC для атрибута datetime элемента time.
 *
 * @param date Дата для преобразования.
 * @returns Дата и время в ISO 8601, например `2026-11-23T04:00:00.000Z`.
 */
export function formatISODateTime(date: Date): string {
  return date.toISOString();
}

/**
 * Форматирует час по правилам локали: `11AM` для en и `11:00` для ru.
 * Убирает только пробел между часом и обозначением AM/PM.
 *
 * @param date Дата и время в часовом поясе пользователя.
 * @param language Код языка или тег локали BCP 47.
 * @returns Локализованная подпись часа.
 */
export function formatHour(date: Date, language: string): string {
  const locale = DATE_LOCALES[language] ?? language;
  const hour12 = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12;

  return new Intl.DateTimeFormat(locale, {
    hour: hour12 ? 'numeric' : '2-digit',
    minute: hour12 ? undefined : '2-digit',
  })
    .formatToParts(date)
    .filter((part) => part.type !== 'literal' || part.value.trim() !== '')
    .map((part) => part.value)
    .join('');
}

/**
 * Возвращает порядковый номер локального календарного дня относительно эпохи Unix.
 * UTC используется для расчёта разницы дней без влияния переходов летнего времени.
 *
 * @param date Дата, календарный день которой определяется в часовом поясе пользователя.
 * @returns Число календарных дней с 1 января 1970 года.
 */
function getCalendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MILLISECONDS_PER_DAY;
}

/**
 * Форматирует число и полное название месяца с учётом языка.
 *
 * @param date Дата для отображения в часовом поясе пользователя.
 * @param language Код языка или тег локали BCP 47, например `en` или `ru-RU`.
 * @returns Локализованная дата, например `November 21` или `21 ноября`.
 */
export function formatDate(date: Date, language: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[language] ?? language, DATE_FORMATS.calendar).format(date);
}

/**
 * Форматирует короткое название дня недели для карточки прогноза.
 *
 * @param date Дата в часовом поясе пользователя.
 * @param language Код языка или тег локали BCP 47.
 * @returns Локализованный день недели с заглавной буквы, например `Thu` или `Чт`.
 */
export function formatWeekday(date: Date, language: string): string {
  const locale = DATE_LOCALES[language] ?? language;
  const label = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);

  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

/**
 * Возвращает относительное название соседнего дня или название дня недели.
 * Сравнивает календарные дни, поэтому переходы летнего времени не меняют результат.
 *
 * @param date Дата, для которой нужна подпись.
 * @param referenceDate Дата, относительно которой определяются вчера, сегодня и завтра.
 * @param language Код языка или тег локали BCP 47.
 * @returns Локализованная относительная подпись либо полное название дня недели.
 */
export function formatDayLabel(date: Date, referenceDate: Date, language: string): string {
  const difference = getCalendarDay(date) - getCalendarDay(referenceDate);
  const locale = DATE_LOCALES[language] ?? language;

  if (Math.abs(difference) <= 1)
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(difference, 'day');

  return new Intl.DateTimeFormat(locale, DATE_FORMATS.weekday).format(date);
}
