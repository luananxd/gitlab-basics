import type { MeasurementSystem, MeasurementUnit } from '@/types/units';

type NumberFormatOptions = {
  value: number;
  language: string;
  fractionDigits: number;
};

type UnitFormatOptions = NumberFormatOptions & { unit: MeasurementUnit };

export const isValidMeasurementSystem = (value: string): value is MeasurementSystem => {
  if (value !== 'international' && value !== 'imperial') return false
  return true
}

/** Checks whether a string names a supported measurement system. */
export function isMeasurementSystem(value: string): value is MeasurementSystem {
  return value === 'international' || value === 'imperial';
}

/** Converts Celsius to Fahrenheit without rounding. */
function celsiusToFahrenheit(value: number): number {
  return value * 1.8 + 32;
}

/** Converts Fahrenheit to Kelvin without rounding. */
export function fahrenheitToKelvin(value: number): number {
  return (value - 32) / 1.8 + 273.15;
}

/** Converts Kelvin to Celsius without rounding. */
export function kelvinToCelsius(value: number): number {
  return value - 273.15;
}

/** Converts Kelvin to Fahrenheit without rounding. */
export function kelvinToFahrenheit(value: number): number {
  return celsiusToFahrenheit(kelvinToCelsius(value));
}

/** Converts meters per second to miles per hour without rounding. */
export function metersPerSecondToMilesPerHour(value: number): number {
  return value * 2.2369362920544;
}

/** Converts meters to kilometers without rounding. */
export function metersToKilometers(value: number): number {
  return value / 1000;
}

/** Converts meters to miles without rounding. */
export function metersToMiles(value: number): number {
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
export function formatUnit({ value, unit, language, fractionDigits }: UnitFormatOptions): string {
  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: fractionDigits,
  }).format(value);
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
