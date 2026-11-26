import { MILLISECONDS_PER_DAY } from '@/constants/dates';
import { LOCALE_TO_DATE_FORMAT } from '@/constants/language';

import type { Language } from '@/types/language';

type DateFormats = Record<'calendar' | 'weekday', Intl.DateTimeFormatOptions>;

const DATE_FORMATS = {
  calendar: {
    day: 'numeric',
    month: 'long',
  },
  weekday: {
    weekday: 'long',
  },
} satisfies DateFormats;

/**
 * Serializes a date as UTC for the datetime attribute of a time element.
 *
 * @param date Date to serialize.
 * @returns ISO 8601 timestamp, such as `2026-11-23T04:00:00.000Z`.
 */
export function formatISODateTime(date: Date): string {
  return date.toISOString();
}

/**
 * Formats an hour according to the locale, such as `11AM` for en or `11:00` for ru.
 * Removes whitespace between the hour and the AM/PM marker.
 *
 * @param date Date and time in the user's time zone.
 * @param language Language code or BCP 47 locale tag.
 * @returns Localized hour label.
 */
export function formatHour(date: Date, language: Language): string {
  const locale = LOCALE_TO_DATE_FORMAT[language];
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
 * Returns the local calendar day's index relative to the Unix epoch.
 * Uses UTC arithmetic so daylight saving transitions do not affect day differences.
 *
 * @param date Date whose calendar day is interpreted in the user's time zone.
 * @returns Number of calendar days since January 1, 1970.
 */
function getLocalDayIndexSinceEpoch(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MILLISECONDS_PER_DAY;
}

/**
 * Formats the day of the month and full month name for the selected language.
 *
 * @param date Date to display in the user's time zone.
 * @param language Language code or BCP 47 locale tag, such as `en` or `ru-RU`.
 * @returns Localized date, such as `November 21`.
 */
export function formatDayOfMonthAndMonth(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TO_DATE_FORMAT[language], DATE_FORMATS.calendar).format(date);
}

/**
 * Formats a short weekday name for a forecast card.
 *
 * @param date Date in the user's time zone.
 * @param language Language code or BCP 47 locale tag.
 * @returns Localized weekday with an initial capital, such as `Thu`.
 */
export function formatShortWeekday(date: Date, language: Language): string {
  const locale = LOCALE_TO_DATE_FORMAT[language];
  const label = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);

  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

type RelativeDayOrWeekdayOptions = {
  date: Date;
  referenceDate: Date;
  language: Language;
};

/**
 * Returns a relative label for an adjacent day, or its full weekday name.
 * Compares calendar days so daylight saving transitions do not affect the result.
 *
 * @param options Date to label, reference date for relative days, and language tag.
 * @returns Localized relative day label or full weekday name.
 */
export function formatRelativeDayOrWeekday({ date, referenceDate, language }: RelativeDayOrWeekdayOptions): string {
  const difference = getLocalDayIndexSinceEpoch(date) - getLocalDayIndexSinceEpoch(referenceDate);
  const locale = LOCALE_TO_DATE_FORMAT[language];

  if (Math.abs(difference) <= 1)
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(difference, 'day');

  return new Intl.DateTimeFormat(locale, DATE_FORMATS.weekday).format(date);
}
