import { expect } from '@playwright/test';

import english from '../../../public/locale/en.json' with { type: 'json' };

import { openWeather, temperature } from './weather.js';

import type { Page } from '@playwright/test';

export type CurrentWeatherResponse = {
  weather: { main: keyof typeof english.weather.conditions }[];
  main: { temp: number; humidity: number; pressure: number };
  sys?: { sunrise?: number };
  visibility?: number;
};

type Period = Pick<CurrentWeatherResponse, 'main' | 'weather'> & {
  dt: number;
  wind: { speed: number };
  visibility?: number;
  pop: number;
  rain?: { '3h': number };
  snow?: { '3h': number };
};
export type ForecastResponse = { city: { timezone: number; sunrise?: number }; list: Period[] };

export const day = 86_400;
export const hour = 3600;

export const forecastURL = `${openWeather}/data/2.5/forecast?*`;

export async function readForecast(page: Page) {
  const response = await page.waitForResponse(forecastURL);
  expect(response.status()).toBe(200);
  return (await response.json()) as ForecastResponse;
}

export function dateLabel(seconds: number, offset: number, locale = 'en-US') {
  return new Date((seconds + offset) * 1000).toLocaleDateString(locale, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function periodsForDate(forecast: ForecastResponse, date: string) {
  return forecast.list.filter(({ dt }) => dateLabel(dt, forecast.city.timezone) === date);
}

export function nearestToNoon(periods: Period[], offset: number) {
  const distance = (dt: number) => Math.abs(((dt + offset) % day) - 12 * hour);
  return periods.reduce((nearest, period) => (distance(period.dt) < distance(nearest.dt) ? period : nearest));
}

export function timeLabel(seconds: number, offset: number, locale = 'en-US') {
  const date = new Date((seconds + offset) * 1000);
  return date
    .toLocaleTimeString(locale, {
      timeZone: 'UTC',
      hour: 'numeric',
      minute: date.getUTCMinutes() ? '2-digit' : undefined,
    })
    .replace(/\s/g, '');
}

export function celsius(kelvin: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(kelvin - 273.15);
}

export async function expectPeriods(page: Page, periods: Period[], offset: number) {
  const cards = page.getByRole('region', { name: 'Hourly Forecast', exact: true }).getByRole('listitem');
  await expect(cards).toHaveCount(periods.length);
  if (!periods.length) {
    await expect(page.getByText(english.weather.noHourlyForecast)).toBeVisible();
  }
  for (const [index, { dt, main, pop }] of periods.entries()) {
    const card = cards.nth(index);
    await expect(card.getByRole('time')).toHaveText([timeLabel(dt, offset), timeLabel(dt + 2 * hour, offset)]);
    await expect(
      card.getByText(new Intl.NumberFormat('en-US', { style: 'percent' }).format(pop), { exact: true }),
    ).toBeVisible();
    await expect(card.getByText(temperature)).toHaveText(`${celsius(main.temp)}°C`);
  }
}

export async function expectTooltip(
  page: Page,
  first: Period,
  next: Period,
  offset: number,
  system: 'international' | 'imperial' = 'international',
) {
  expect(next.dt - first.dt).toBe(3 * hour);
  const interval = `${timeLabel(first.dt, offset)} – ${timeLabel(next.dt, offset)}`;
  const chart = page.getByRole('region', { name: /hourly forecast.*interactive chart/i });
  await chart
    .getByRole('img', { name: new RegExp(`^Precipitation, ${interval},`) })
    .hover({ position: { x: 3, y: 3 } });

  const tooltip = chart.locator('.forecast-tooltip');
  await expect(tooltip.getByText(interval, { exact: true })).toBeVisible();
  const imperial = system === 'imperial';
  const meanKelvin = (first.main.temp + next.main.temp) / 2;
  const average = imperial
    ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format((meanKelvin - 273.15) * 1.8 + 32)
    : celsius(meanKelvin, 1);
  const precipitation = (next.rain?.['3h'] ?? 0) + (next.snow?.['3h'] ?? 0);
  const amount = new Intl.NumberFormat('en-US', {
    style: 'unit',
    unit: imperial ? 'inch' : 'millimeter',
    maximumFractionDigits: imperial ? 3 : 2,
  }).format(imperial ? precipitation / 25.4 : precipitation);
  await expect(tooltip.getByText(`${average}°${imperial ? 'F' : 'C'}`, { exact: true })).toBeVisible();
  await expect(tooltip.getByText(amount, { exact: true })).toBeVisible();
}
