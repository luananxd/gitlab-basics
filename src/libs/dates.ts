import { MILLISECONDS_PER_DAY } from '@/constants/dates';
import { LOCALE_TO_DATE_FORMAT } from '@/constants/language';

import type { Language } from '@/types/language';

/** Shift only for calendar arithmetic and formatting with timeZone: 'UTC'. */
function cityClock(date: Date, utcOffset: number): Date {
  return new Date(date.getTime() + utcOffset * 1000);
}

/** UTC timestamp of midnight in the forecast city's local calendar. */
export function getCityDayStart(date: Date, utcOffset: number): number {
  const day = Math.floor(cityClock(date, utcOffset).getTime() / MILLISECONDS_PER_DAY);
  return day * MILLISECONDS_PER_DAY - utcOffset * 1000;
}

export function formatISODateTime(date: Date): string {
  return date.toISOString();
}

export function formatHour(date: Date, language: Language, utcOffset: number): string {
  const locale = LOCALE_TO_DATE_FORMAT[language];
  const hour12 = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12;
  const local = cityClock(date, utcOffset);
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    hour: hour12 ? 'numeric' : '2-digit',
    minute: hour12 && !local.getUTCMinutes() ? undefined : '2-digit',
  })
    .formatToParts(local)
    .filter((part) => part.type !== 'literal' || part.value.trim() !== '')
    .map((part) => part.value)
    .join('');
}

export function formatDayOfMonthAndMonth(date: Date, language: Language, utcOffset: number): string {
  return new Intl.DateTimeFormat(LOCALE_TO_DATE_FORMAT[language], {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(cityClock(date, utcOffset));
}

export function formatShortWeekday(date: Date, language: Language, utcOffset: number): string {
  const locale = LOCALE_TO_DATE_FORMAT[language];
  const label = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(
    cityClock(date, utcOffset),
  );
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

type RelativeDayOrWeekdayOptions = {
  date: Date;
  referenceDate: Date;
  language: Language;
  utcOffset: number;
};

export function formatRelativeDayOrWeekday({
  date,
  referenceDate,
  language,
  utcOffset,
}: RelativeDayOrWeekdayOptions): string {
  const difference =
    (getCityDayStart(date, utcOffset) - getCityDayStart(referenceDate, utcOffset)) / MILLISECONDS_PER_DAY;
  const locale = LOCALE_TO_DATE_FORMAT[language];
  if (Math.abs(difference) <= 1)
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(difference, 'day');

  return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(cityClock(date, utcOffset));
}
