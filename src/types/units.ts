import type { MEASUREMENT_SYSTEMS } from '@/constants/units';

type TemperatureUnit = 'celsius' | 'fahrenheit';
type SpeedUnit = 'meter-per-second' | 'kilometer-per-hour' | 'mile-per-hour';
type DistanceUnit = 'meter' | 'kilometer' | 'mile';

type MeasurementUnit = TemperatureUnit | SpeedUnit | DistanceUnit;
export type MeasurementSystem = keyof typeof MEASUREMENT_SYSTEMS;

export type NumberFormatOptions = {
  value: number;
  language: string;
  fractionDigits: number;
};

export type UnitFormatOptions = NumberFormatOptions & { unit: MeasurementUnit };
