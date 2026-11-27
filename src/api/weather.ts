import { getCityDayStart } from '@/libs/dates';
import { WEATHER_TYPES, WeatherConditionId, WeatherIconCode } from '@/types/weather';

import { isNumber, isRecord, requestOpenWeather } from './openweather';

import type { City } from './cities';
import type { WeatherCondition, WeatherReadings } from '@/types/weather';

function isCondition(value: unknown): value is WeatherCondition {
  return (
    isRecord(value) &&
    Object.values(WeatherConditionId).some((id) => id === value.id) &&
    WEATHER_TYPES.some((group) => group === value.main) &&
    Object.values(WeatherIconCode).some((icon) => icon === value.icon)
  );
}

function readWeather(value: unknown): WeatherReadings {
  if (
    !isRecord(value) ||
    !Array.isArray(value.weather) ||
    !isCondition(value.weather[0]) ||
    !isRecord(value.main) ||
    !isNumber(value.main.temp) ||
    !isNumber(value.main.feels_like) ||
    !isNumber(value.main.pressure) ||
    !isNumber(value.main.humidity) ||
    !isRecord(value.wind) ||
    !isNumber(value.wind.speed)
  ) {
    throw new Error('Invalid OpenWeather readings');
  }

  const condition = value.weather[0];
  return {
    condition,
    period: condition.icon.endsWith('n') ? 'night' : 'day',
    temperature: value.main.temp,
    feelsLike: value.main.feels_like,
    pressure: value.main.pressure,
    humidity: value.main.humidity,
    windSpeed: value.wind.speed,
    visibility: isNumber(value.visibility) ? value.visibility : undefined,
  };
}

function readPeriod(value: unknown) {
  if (!isRecord(value) || !isNumber(value.dt) || !isNumber(value.pop)) {
    throw new Error('Invalid OpenWeather forecast period');
  }
  return {
    date: new Date(value.dt * 1000),
    readings: readWeather(value),
    precipitationProbability: value.pop * 100,
  };
}

type ForecastPeriod = ReturnType<typeof readPeriod>;

function nearestToNoon(periods: ForecastPeriod[], midnight: number) {
  const noon = midnight + 12 * 3_600_000;
  return periods.reduce((nearest, period) =>
    Math.abs(period.date.getTime() - noon) < Math.abs(nearest.date.getTime() - noon) ? period : nearest,
  ).readings;
}

export async function getWeather(city: City, signal: AbortSignal) {
  const params = { lat: String(city.lat), lon: String(city.lon), units: 'standard' };
  const [current, forecast] = await Promise.all([
    requestOpenWeather('/data/2.5/weather', params, signal),
    requestOpenWeather('/data/2.5/forecast', params, signal),
  ]);
  if (
    !isRecord(forecast) ||
    !isRecord(forecast.city) ||
    !isNumber(forecast.city.timezone) ||
    !Array.isArray(forecast.list)
  ) {
    throw new Error('Invalid OpenWeather forecast');
  }

  const utcOffset = forecast.city.timezone;
  const today = getCityDayStart(new Date(), utcOffset);
  const currentWeather = readWeather(current);
  const byDay = new Map<number, ForecastPeriod[]>([[today, []]]);

  for (const entry of forecast.list) {
    const period = readPeriod(entry);
    const midnight = getCityDayStart(period.date, utcOffset);
    if (midnight < today) {
      continue;
    }
    const periods = byDay.get(midnight);
    if (periods) {
      periods.push(period);
    } else {
      byDay.set(midnight, [period]);
    }
  }

  const days = [...byDay].slice(0, 5).map(([midnight, periods]) => ({
    date: new Date(midnight),
    summary: midnight === today ? currentWeather : nearestToNoon(periods, midnight),
    periods,
  }));
  return { utcOffset, days };
}
