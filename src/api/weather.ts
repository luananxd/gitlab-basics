import { getCityDayStart } from '@/libs/dates';
import { estimateSunTimes } from '@/libs/sun';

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

  for (const [index, entry] of forecast.list.entries()) {
    const date = new Date(entry.dt * 1000);
    const midnight = getCityDayStart(date, utcOffset);
    if (midnight < today) {
      continue;
    }

    const periods = byDay.get(midnight) ?? [];
    const period: WeatherForecastPeriod = {
      date,
      readings: getReadings(entry),
      precipitationProbability: entry.pop * 100,
    };
    const next = forecast.list.at(index + 1);
    if (next && next.dt - entry.dt === 3 * 3600) {
      // OpenWeather reports the preceding three hours of rain and snow at the end of the interval.
      period.interval = {
        endDate: new Date(next.dt * 1000),
        averageTemperature: (entry.main.temp + next.main.temp) / 2,
        precipitationMm: (next.rain?.['3h'] ?? 0) + (next.snow?.['3h'] ?? 0),
      };
    }
    periods.push(period);
    byDay.set(midnight, periods);
  }

  const days = [...byDay].slice(0, 5).map(([midnight, periods]) => {
    const apiTime = (timestamps: (number | undefined)[]) => {
      for (const seconds of timestamps) {
        if (seconds === undefined || seconds <= 0) {
          continue;
        }
        const date = new Date(seconds * 1000);
        if (getCityDayStart(date, utcOffset) === midnight) return date;
      }
    };
    const sunrise = apiTime([current.sys?.sunrise, forecast.city.sunrise]);
    const sunset = apiTime([current.sys?.sunset, forecast.city.sunset]);
    const estimate = sunrise && sunset ? undefined : estimateSunTimes(midnight, city.lat, city.lon);
    return {
      date: new Date(midnight),
      sunrise: sunrise ?? estimate?.sunrise,
      sunset: sunset ?? estimate?.sunset,
      summary: midnight === today ? getReadings(current) : nearestToNoon(periods, midnight),
      periods,
    };
  });
  return { utcOffset, days };
}
