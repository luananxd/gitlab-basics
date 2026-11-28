import { getCityDayStart } from '@/libs/dates';

import { requestOpenWeatherAPI } from './openweather';

import type { City } from '@/types/cities';
import type { CurrentWeatherResponse, ForecastResponse, WeatherForecastPeriod, WeatherReadings } from '@/types/weather';

function getReadings({ weather: [condition], main, wind, visibility }: CurrentWeatherResponse): WeatherReadings {
  return {
    condition,
    period: condition.icon.endsWith('n') ? 'night' : 'day',
    temperature: main.temp,
    feelsLike: main.feels_like,
    pressure: main.pressure,
    humidity: main.humidity,
    windSpeed: wind.speed,
    visibility,
  };
}

function nearestToNoon(periods: WeatherForecastPeriod[], midnight: number) {
  const noon = midnight + 12 * 3_600_000;
  return periods.reduce((nearest, period) =>
    Math.abs(period.date.getTime() - noon) < Math.abs(nearest.date.getTime() - noon) ? period : nearest,
  ).readings;
}

export async function getForecast(city: City) {
  const params = { lat: String(city.lat), lon: String(city.lon), units: 'standard' };
  const [current, forecast] = await Promise.all([
    requestOpenWeatherAPI<CurrentWeatherResponse>('/data/2.5/weather', params),
    requestOpenWeatherAPI<ForecastResponse>('/data/2.5/forecast', params),
  ]);

  const utcOffset = forecast.city.timezone;
  const today = getCityDayStart(new Date(), utcOffset);
  const byDay = new Map<number, WeatherForecastPeriod[]>([[today, []]]);

  for (const entry of forecast.list) {
    const date = new Date(entry.dt * 1000);
    const midnight = getCityDayStart(date, utcOffset);
    if (midnight < today) {
      continue;
    }

    const periods = byDay.get(midnight) ?? [];
    periods.push({ date, readings: getReadings(entry), precipitationProbability: entry.pop * 100 });
    byDay.set(midnight, periods);
  }

  const days = [...byDay].slice(0, 5).map(([midnight, periods]) => ({
    date: new Date(midnight),
    summary: midnight === today ? getReadings(current) : nearestToNoon(periods, midnight),
    periods,
  }));
  return { utcOffset, days };
}
