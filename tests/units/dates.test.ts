import { describe, expect, it } from 'vitest';

import {
  formatDayOfMonthAndMonth,
  formatHour,
  formatISODateTime,
  formatRelativeDayOrWeekday,
  formatShortWeekday,
  getCityDayStart,
} from '@/libs/dates';

describe('getCityDayStart', () => {
  it.each([
    { instant: '2024-12-31T18:30Z', utcOffset: 19800, midnight: '2024-12-31T18:30Z' },
    { instant: '2025-01-01T04:59Z', utcOffset: -18000, midnight: '2024-12-31T05:00Z' },
  ])('returns city midnight in UTC for $instant with offset $utcOffset', ({ instant, utcOffset, midnight }) => {
    expect(getCityDayStart(new Date(instant), utcOffset)).toBe(Date.parse(midnight));
  });
});

describe('formatRelativeDayOrWeekday', () => {
  it.each([
    { instant: '2024-12-30T12:00Z', label: 'yesterday' },
    { instant: '2024-12-31T18:29Z', label: 'today' },
    { instant: '2024-12-31T18:29:59Z', label: 'today' },
    { instant: '2024-12-31T18:30Z', label: 'tomorrow' },
    { instant: '2025-01-01T18:30Z', label: 'Thursday' },
  ])('labels $instant as $label across the local new year', ({ instant, label }) => {
    const result = formatRelativeDayOrWeekday({
      date: new Date(instant),
      referenceDate: new Date('2024-12-31T18:29Z'),
      language: 'en',
      utcOffset: 19800,
    });

    expect(result).toBe(label);
  });
});

describe('localized city date and time', () => {
  const instant = '2025-01-01T23:00Z';

  it.each([
    { utcOffset: 0, english: '11PM', french: '23:00' },
    { utcOffset: 5400, english: '12:30AM', french: '00:30' },
  ])('formats the city clock in English and French with offset $utcOffset', ({ utcOffset, english, french }) => {
    const date = new Date(instant);

    expect(formatHour(date, 'en', utcOffset)).toBe(english);
    expect(formatHour(date, 'fr', utcOffset)).toBe(french);
  });

  it('displays the next calendar day and preserves the original ISO timestamp', () => {
    const date = new Date(instant);
    const utcOffset = 5400;

    expect(formatDayOfMonthAndMonth(date, 'en', utcOffset)).toBe('January 2');
    expect(formatShortWeekday(date, 'en', utcOffset)).toBe('Thu');
    expect(formatISODateTime(date)).toBe('2025-01-01T23:00:00.000Z');
  });
});
