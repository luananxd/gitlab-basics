import { MEASUREMENT_SYSTEMS } from '@/constants/units';

import type { MeasurementSystem, NumberFormatOptions, UnitFormatOptions } from '@/types/units';

/** Converts Celsius to Fahrenheit without rounding. */
function celsiusToFahrenheit(value: number): number {
  return value * 1.8 + 32;
}

/** Converts Kelvin to Celsius without rounding. */
function kelvinToCelsius(value: number): number {
  return value - 273.15;
}

/** Converts Kelvin to Fahrenheit without rounding. */
function kelvinToFahrenheit(value: number): number {
  return celsiusToFahrenheit(kelvinToCelsius(value));
}

/** Converts meters per second to miles per hour without rounding. */
function metersPerSecondToMilesPerHour(value: number): number {
  return value * 2.2369362920544;
}

/** Converts meters to kilometers without rounding. */
function metersToKilometers(value: number): number {
  return value / 1000;
}

/** Converts meters to miles without rounding. */
function metersToMiles(value: number): number {
  return value / 1609.344;
}

/**
 * Formats a number with locale-specific separators and fractional rounding.
 *
 * @param options Number, language tag, and maximum fractional digits.
 * @returns Localized number without a unit.
 * @throws {RangeError} If the locale tag or fraction digit limit is invalid.
 */
export function formatNumber({ value, language, fractionDigits }: NumberFormatOptions): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: fractionDigits }).format(value);
}

/**
 * Formats a number with a localized short unit label.
 * Does not convert units: the value must already use the specified unit.
 *
 * @param options Value in the specified unit, language tag, and maximum fractional digits.
 * @returns Formatted value and unit, such as `92°F` or `1.4 m/s`.
 * @throws {RangeError} If the locale, unit, or fraction digit limit is invalid.
 */
function formatUnit({ value, unit, language, fractionDigits }: UnitFormatOptions): string {
  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatTemperature(
  kelvin: number,
  system: MeasurementSystem,
  language: string,
  fractionDigits = 0,
): string {
  return formatUnit({
    value: system === 'imperial' ? kelvinToFahrenheit(kelvin) : kelvinToCelsius(kelvin),
    unit: MEASUREMENT_SYSTEMS[system].temperature,
    fractionDigits,
    language,
  });
}

export function formatWindSpeed(metersPerSecond: number, system: MeasurementSystem, language: string): string {
  return formatUnit({
    value: system === 'imperial' ? metersPerSecondToMilesPerHour(metersPerSecond) : metersPerSecond,
    unit: MEASUREMENT_SYSTEMS[system].windSpeed,
    fractionDigits: 1,
    language,
  });
}

export function formatVisibility(meters: number, system: MeasurementSystem, language: string): string {
  if (!Number.isFinite(meters)) return '—';
  return formatUnit({
    value: system === 'imperial' ? metersToMiles(meters) : metersToKilometers(meters),
    unit: MEASUREMENT_SYSTEMS[system].distance,
    fractionDigits: 0,
    language,
  });
}

/**
 * Formats a percentage with locale-specific whole-number rounding.
 *
 * @param value Percentage: `91` means 91%, rather than the fraction 0.91.
 * @param language Language code or BCP 47 locale tag.
 * @returns Localized value with a percent sign.
 * @throws {RangeError} If the locale tag is invalid.
 */
export function formatPercentage(value: number, language: string): string {
  return new Intl.NumberFormat(language, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(value / 100);
}

/**
 * Separates a formatted temperature into its numeric text and unit for styling.
 * Preserves the original characters and spaces without conversion or rounding.
 *
 * @param temperature Formatted value ending in °C, °F, °م, °ف, or K, or a placeholder.
 * @returns Numeric text and unit including its preceding spaces. If the suffix is not
 * recognized, the entire input is returned in `value` and `unit` is empty.
 */
export function splitTemperature(temperature: string): { value: string; unit: string } {
  const match = /^(.*?)(\s*(?:°[CFمف]|K))$/u.exec(temperature);

  return match ? { value: match[1], unit: match[2] } : { value: temperature, unit: '' };
}
