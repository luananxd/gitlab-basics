import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { requestOpenWeatherAPI } from '@/api/openweather';
import { getForecast } from '@/api/weather';
import * as sun from '@/libs/sun';

import type { City } from '@/types/cities';
import type { CurrentWeatherResponse, ForecastResponse } from '@/types/weather';

vi.mock('@/api/openweather', () => ({ requestOpenWeatherAPI: vi.fn() }));

const city: City = { name: 'Test City', country: 'GB', lat: 10.5, lon: -20.25 };
const currentPath = '/data/2.5/weather';
const forecastPath = '/data/2.5/forecast';

function unixSeconds(time: string): number {
  return Date.parse(time) / 1000;
}

function currentWeather(temperature = 280): CurrentWeatherResponse {
  return {
    weather: [{ id: 800, main: 'Clear', icon: '01d' }],
    main: { temp: temperature, feels_like: temperature - 2, pressure: 1013, humidity: 60 },
    wind: { speed: 2 },
  };
}

function entry(time: string, temperature = 280): ForecastResponse['list'][number] {
  return { ...currentWeather(temperature), dt: unixSeconds(time), pop: 0 };
}

function respondWith(current: CurrentWeatherResponse | Error, forecast: ForecastResponse | Error) {
  const responses = new Map<string, CurrentWeatherResponse | ForecastResponse | Error>([
    [currentPath, current],
    [forecastPath, forecast],
  ]);
  vi.mocked(requestOpenWeatherAPI).mockImplementation((path) => {
    const response = responses.get(path);
    if (!response) return Promise.reject(new Error(`Unexpected OpenWeather endpoint: ${path}`));
    return response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
  });
}

describe('getForecast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2025-01-01T08:00Z'));
  });

  afterEach(() => {
    vi.mocked(requestOpenWeatherAPI).mockReset();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('groups periods at city midnight and keeps the first five local dates', async () => {
    vi.setSystemTime(new Date('2025-01-01T20:00Z'));
    const midnight = '2025-01-01T18:30Z';
    const list = [
      entry('2025-01-01T18:29Z'),
      entry(midnight),
      ...['02', '03', '04', '05', '06', '07'].map((day) => entry(`2025-01-${day}T12:00Z`)),
    ];
    respondWith(currentWeather(), { city: { timezone: 19800 }, list });

    const { days, utcOffset } = await getForecast(city);

    expect(utcOffset).toBe(19800);
    expect(days.map((day) => day.date)).toEqual(
      ['01', '02', '03', '04', '05'].map((day) => new Date(`2025-01-${day}T18:30Z`)),
    );
    expect(days.map((day) => day.periods.map((period) => period.date))).toEqual([
      [new Date(midnight), new Date('2025-01-02T12:00Z')],
      ...['03', '04', '05', '06'].map((day) => [new Date(`2025-01-${day}T12:00Z`)]),
    ]);
  });

  it.each([
    { scenario: 'local noon', noon: [entry('2025-01-02T09:00Z', 282)], expected: 282 },
    { scenario: 'the earlier of two equally close periods', noon: [], expected: 281 },
  ])('uses current readings for today and $scenario for tomorrow', async ({ noon, expected }) => {
    const list = [
      entry('2025-01-01T09:00Z', 290),
      entry('2025-01-02T06:00Z', 281),
      ...noon,
      entry('2025-01-02T12:00Z', 283),
    ];
    respondWith(currentWeather(280), { city: { timezone: 10800 }, list });

    const { days } = await getForecast(city);

    expect(days.map((day) => day.summary.temperature)).toEqual([280, expected]);
  });

  it.each([
    { scenario: 'rain and snow', precipitation: { rain: { '3h': 2 }, snow: { '3h': 0.5 } }, expectedMm: 2.5 },
    { scenario: 'no precipitation', precipitation: {}, expectedMm: 0 },
  ])('uses the next reading for a midnight interval with $scenario', async ({ precipitation, expectedMm }) => {
    const start = entry('2025-01-01T21:00Z', 278);
    start.weather = [{ id: 500, main: 'Rain', icon: '10n' }];
    start.pop = 0.35;
    start.rain = { '3h': 9 };
    const end = { ...entry('2025-01-02T00:00Z', 282), ...precipitation };
    respondWith(currentWeather(), { city: { timezone: 0 }, list: [start, end] });

    const { days } = await getForecast(city);

    expect(days[0].periods[0]).toMatchObject({
      date: new Date('2025-01-01T21:00Z'),
      readings: { period: 'night' },
      precipitationProbability: 35,
      interval: { endDate: new Date('2025-01-02T00:00Z'), averageTemperature: 280, precipitationMm: expectedMm },
    });
  });

  it('keeps both periods without an interval across a gap or after the last entry', async () => {
    const times = ['2025-01-01T09:00Z', '2025-01-01T15:00Z'];
    respondWith(currentWeather(), { city: { timezone: 0 }, list: times.map((time) => entry(time)) });

    const { days } = await getForecast(city);

    const { periods } = days[0];
    expect(periods.map((period) => period.date)).toEqual(times.map((time) => new Date(time)));
    for (const period of periods) {
      expect(period).not.toHaveProperty('interval');
    }
  });

  it('returns today with current conditions when there are no forecast periods', async () => {
    respondWith(currentWeather(284), { city: { timezone: 0 }, list: [] });

    const { days } = await getForecast(city);

    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({
      date: new Date('2025-01-01T00:00Z'),
      summary: { temperature: 284, period: 'day' },
      periods: [],
    });
  });

  it.each([
    { scenario: 'uses the forecast city sunset', reportedSunset: unixSeconds('2025-01-01T18:20Z'), expected: '18:20' },
    { scenario: 'estimates the missing sunset', reportedSunset: 0, expected: '18:30' },
  ])('keeps the current sunrise and $scenario', async ({ reportedSunset, expected }) => {
    const current = currentWeather();
    current.sys = { sunrise: unixSeconds('2025-01-01T06:10Z'), sunset: unixSeconds('2024-12-31T18:10Z') };
    respondWith(current, {
      city: { timezone: 0, sunrise: unixSeconds('2025-01-01T06:20Z'), sunset: reportedSunset },
      list: [],
    });
    const estimate = vi.spyOn(sun, 'estimateSunTimes').mockReturnValue({
      sunrise: new Date('2025-01-01T06:30Z'),
      sunset: new Date('2025-01-01T18:30Z'),
    });

    const { days } = await getForecast(city);

    expect(days[0].sunrise).toEqual(new Date('2025-01-01T06:10Z'));
    expect(days[0].sunset).toEqual(new Date(`2025-01-01T${expected}Z`));
    if (reportedSunset === 0) {
      expect(estimate).toHaveBeenCalledWith(Date.parse('2025-01-01T00:00Z'), city.lat, city.lon);
    }
  });

  it.each([currentPath, forecastPath])('propagates the error from %s', async (failedPath) => {
    const error = new Error(`Request failed: ${failedPath}`);
    respondWith(
      failedPath === currentPath ? error : currentWeather(),
      failedPath === forecastPath ? error : { city: { timezone: 0 }, list: [] },
    );

    await expect(getForecast(city)).rejects.toBe(error);

    const params = { lat: '10.5', lon: '-20.25', units: 'standard' };
    expect(requestOpenWeatherAPI).toHaveBeenCalledTimes(2);
    expect(requestOpenWeatherAPI).toHaveBeenCalledWith(currentPath, params);
    expect(requestOpenWeatherAPI).toHaveBeenCalledWith(forecastPath, params);
  });
});
