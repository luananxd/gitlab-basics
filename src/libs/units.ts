export type TemperatureUnit = 'celsius' | 'fahrenheit' | 'kelvin';
export type SpeedUnit = 'meter-per-second' | 'kilometer-per-hour' | 'mile-per-hour';
export type DistanceUnit = 'meter' | 'kilometer' | 'mile';
export type PressureUnit = 'hectopascal' | 'millimeter-of-mercury';
export type MeasurementUnit = Exclude<TemperatureUnit, 'kelvin'> | SpeedUnit | DistanceUnit;

export const MEASUREMENT_SYSTEMS = {
  international: { temperature: 'celsius', windSpeed: 'meter-per-second', distance: 'kilometer' },
  imperial: { temperature: 'fahrenheit', windSpeed: 'mile-per-hour', distance: 'mile' },
} as const;

export type MeasurementSystem = keyof typeof MEASUREMENT_SYSTEMS;

const SPEED_FACTORS: Record<SpeedUnit, number> = {
  'meter-per-second': 1,
  'kilometer-per-hour': 3.6,
  'mile-per-hour': 2.2369362920544,
};

const DISTANCE_FACTORS: Record<DistanceUnit, number> = {
  meter: 1,
  kilometer: 0.001,
  mile: 1 / 1609.344,
};

const PRESSURE_FACTORS: Record<PressureUnit, number> = {
  hectopascal: 1,
  'millimeter-of-mercury': 0.750061683,
};

/**
 * Переводит температуру между шкалами Цельсия, Фаренгейта и Кельвина без округления.
 *
 * @param value Температура в исходной шкале.
 * @param from Исходная шкала температуры.
 * @param to Целевая шкала температуры.
 * @returns Температура в целевой шкале.
 */
export function convertTemperature(value: number, from: TemperatureUnit, to: TemperatureUnit): number {
  const celsius = from === 'kelvin' ? value - 273.15 : from === 'fahrenheit' ? (value - 32) / 1.8 : value;

  return to === 'kelvin' ? celsius + 273.15 : to === 'fahrenheit' ? celsius * 1.8 + 32 : celsius;
}

/**
 * Переводит скорость между м/с, км/ч и милями в час без округления.
 *
 * @param value Скорость в исходных единицах.
 * @param from Исходная единица измерения скорости.
 * @param to Целевая единица измерения скорости.
 * @returns Скорость в целевых единицах.
 */
export function convertSpeed(value: number, from: SpeedUnit, to: SpeedUnit): number {
  return (value / SPEED_FACTORS[from]) * SPEED_FACTORS[to];
}

/**
 * Переводит расстояние между метрами, километрами и милями без округления.
 *
 * @param value Расстояние в исходных единицах.
 * @param from Исходная единица измерения расстояния.
 * @param to Целевая единица измерения расстояния.
 * @returns Расстояние в целевых единицах.
 */
export function convertDistance(value: number, from: DistanceUnit, to: DistanceUnit): number {
  return (value / DISTANCE_FACTORS[from]) * DISTANCE_FACTORS[to];
}

/**
 * Переводит давление между гектопаскалями и миллиметрами ртутного столба без округления.
 *
 * @param value Давление в исходных единицах.
 * @param from Исходная единица измерения давления.
 * @param to Целевая единица измерения давления.
 * @returns Давление в целевых единицах.
 */
export function convertPressure(value: number, from: PressureUnit, to: PressureUnit): number {
  return (value / PRESSURE_FACTORS[from]) * PRESSURE_FACTORS[to];
}

/**
 * Форматирует число с разделителями выбранной локали и округлением дробной части.
 *
 * @param value Число для отображения.
 * @param language Код языка или тег локали BCP 47.
 * @param fractionDigits Максимальное количество знаков после десятичного разделителя.
 * @returns Локализованная строка числа без единиц измерения.
 * @throws {RangeError} Если тег локали или количество дробных знаков недопустимы.
 */
export function formatNumber(value: number, language: string, fractionDigits: number): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: fractionDigits }).format(value);
}

/**
 * Форматирует число с локализованным кратким обозначением единицы измерения.
 * Конвертация не выполняется: значение должно быть передано в указанной единице.
 *
 * @param value Значение в единице `unit`.
 * @param unit Единица измерения, поддерживаемая Intl.NumberFormat.
 * @param language Код языка или тег локали BCP 47.
 * @param fractionDigits Максимальное количество знаков после десятичного разделителя.
 * @returns Готовая строка с единицей измерения, например `92°F` или `1,4 м/с`.
 * @throws {RangeError} Если локаль, единица измерения или количество дробных знаков недопустимы.
 */
export function formatUnit(value: number, unit: MeasurementUnit, language: string, fractionDigits: number): string {
  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/**
 * Форматирует процентное значение с округлением до целого по правилам локали.
 *
 * @param value Процентное значение: `91` означает 91%, а не долю 0,91.
 * @param language Код языка или тег локали BCP 47.
 * @returns Локализованная строка с символом процента.
 * @throws {RangeError} Если тег локали недопустим.
 */
export function formatPercentage(value: number, language: string): string {
  return new Intl.NumberFormat(language, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(value / 100);
}

/**
 * Разделяет готовую строку температуры для раздельного оформления числа и единицы.
 * Сохраняет исходные символы и пробелы; конвертация и округление не выполняются.
 *
 * @param temperature Готовая строка с суффиксом °C, °F, °م, °ف или K либо текстовая заглушка.
 * @returns Числовая часть и суффикс с пробелами перед ним. Если суффикс не распознан,
 * вся строка возвращается в `value`, а `unit` остаётся пустой строкой.
 */
export function splitTemperature(temperature: string): { value: string; unit: string } {
  const match = /^(.*?)(\s*(?:°[CFمف]|K))$/u.exec(temperature);

  return match ? { value: match[1], unit: match[2] } : { value: temperature, unit: '' };
}
