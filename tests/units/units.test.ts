import { describe, expect, it } from 'vitest';

import {
  formatNumber,
  formatPercentage,
  formatTemperature,
  formatVisibility,
  formatWindSpeed,
  splitTemperature,
} from '@/libs/units';

describe('formatTemperature', () => {
  it.each([
    { kelvin: 273.15, celsius: /^0\p{Zs}?°C$/u, fahrenheit: /^32\p{Zs}?°F$/u },
    { kelvin: 233.15, celsius: /^[-−]40\p{Zs}?°C$/u, fahrenheit: /^[-−]40\p{Zs}?°F$/u },
  ])('converts $kelvin K to Celsius and Fahrenheit', ({ kelvin, celsius, fahrenheit }) => {
    expect(formatTemperature(kelvin, 'international', 'en')).toMatch(celsius);
    expect(formatTemperature(kelvin, 'imperial', 'en')).toMatch(fahrenheit);
  });

  it('rounds the converted Celsius temperature to one decimal place when requested', () => {
    expect(formatTemperature(274.4, 'international', 'en', 1)).toMatch(/^1\.3\p{Zs}?°C$/u);
  });
});

describe('formatWindSpeed', () => {
  it('keeps meters per second in the international system and rounds miles per hour in the imperial system', () => {
    expect(formatWindSpeed(10, 'international', 'en')).toMatch(/^10\p{Zs}?m\/s$/u);
    expect(formatWindSpeed(10, 'imperial', 'en')).toMatch(/^22\.4\p{Zs}?mph$/u);
  });
});

describe('formatVisibility', () => {
  it('converts meters to whole kilometers and miles', () => {
    expect(formatVisibility(1609.344, 'international', 'en')).toMatch(/^2\p{Zs}?km$/u);
    expect(formatVisibility(1609.344, 'imperial', 'en')).toMatch(/^1\p{Zs}?mi$/u);
  });

  it('shows zero visibility with the distance unit of each system', () => {
    expect(formatVisibility(0, 'international', 'en')).toMatch(/^0\p{Zs}?km$/u);
    expect(formatVisibility(0, 'imperial', 'en')).toMatch(/^0\p{Zs}?mi$/u);
  });

  it.each([NaN, Infinity])('shows a dash for non-finite visibility (%s) in both systems', (meters) => {
    expect(formatVisibility(meters, 'international', 'en')).toBe('—');
    expect(formatVisibility(meters, 'imperial', 'en')).toBe('—');
  });
});

describe('formatPercentage', () => {
  it.each([
    { value: 0, expected: '0%' },
    { value: 35.6, expected: '36%' },
    { value: 100, expected: '100%' },
  ])('formats $value as the rounded percentage $expected in English', ({ value, expected }) => {
    expect(formatPercentage(value, 'en')).toBe(expected);
  });
});

describe('formatNumber', () => {
  it('rounds to one decimal place with the French decimal comma', () => {
    expect(formatNumber({ value: 12.34, language: 'fr', fractionDigits: 1 })).toBe('12,3');
  });
});

describe('splitTemperature', () => {
  it.each([
    { input: '32°F', value: '32', unit: '°F' },
    { input: '12\u202F°C', value: '12', unit: '\u202F°C' },
    { input: '٢٣ °م', value: '٢٣', unit: ' °م' },
    { input: '٤٠ °ف', value: '٤٠', unit: ' °ف' },
    { input: '273 K', value: '273', unit: ' K' },
  ])('preserves the digits and unit spacing when splitting "$input"', ({ input, value, unit }) => {
    const parts = splitTemperature(input);

    expect(parts).toEqual({ value, unit });
    expect(parts.value + parts.unit).toBe(input);
  });

  it('keeps the missing-temperature dash as the value with an empty unit', () => {
    expect(splitTemperature('—')).toEqual({ value: '—', unit: '' });
  });
});
