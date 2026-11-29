import { expect, test } from '@playwright/test';

import {
  dateLabel,
  day,
  expectPeriods,
  expectTooltip,
  forecastURL,
  periodsForDate,
  readForecast,
} from './support/hourly.js';
import {
  chooseCity,
  expectLiveReading,
  expectToday,
  holdRequest,
  openWeather,
  tomorrowButton,
} from './support/weather.js';

import type { ForecastResponse } from './support/hourly.js';
import type { Page } from '@playwright/test';

const currentWeather = `${openWeather}/data/2.5/weather?*`;
const loadError = 'Could not load the forecast.';

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

// Tomorrow has a complete three-hour forecast even after today's last interval.
async function expectTomorrowForecast(page: Page, forecast: ForecastResponse, now: Date) {
  const offset = forecast.city.timezone;
  const tomorrow = dateLabel(now.getTime() / 1000 + day, offset);
  const periods = periodsForDate(forecast, tomorrow);
  expect(periods).toHaveLength(8);
  await expect(page.getByRole('article', { name: /^tomorrow/i })).toBeVisible();
  await expectPeriods(page, periods, offset);
  await expectTooltip(page, periods[0], periods[1], offset);
}

for (const [description, interrupted, available] of [
  ['текущей погоды', currentWeather, forecastURL],
  ['пятидневного прогноза', forecastURL, currentWeather],
]) {
  test(`LOAD-01 · восстановить прогноз Парижа кнопкой Retry после обрыва запроса ${description}`, async ({ page }) => {
    const now = new Date();
    await page.clock.setFixedTime(now);
    await page.route(interrupted, (route) => route.abort('connectionreset'), { times: 1 });
    const [otherResponse] = await Promise.all([page.waitForResponse(available), page.goto('/')]);
    expect(otherResponse.status()).toBe(200);
    const error = page.getByRole('status').filter({ hasText: loadError });
    const retry = page.getByRole('button', { name: 'Retry', exact: true });
    await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue('Paris, FR');
    await expect(error).toBeVisible();
    await expect(retry).toBeVisible();

    const [forecast] = await Promise.all([readForecast(page), expectLiveReading(page, 'FR', () => retry.click())]);
    await expectToday(page, 'Paris, FR');
    await expect(error).toBeHidden();
    await expect(retry).toBeHidden();
    await tomorrowButton(page).click();
    await expectTomorrowForecast(page, forecast, now);
  });
}

for (const [description, outcome] of [
  ['Лондон ответил позже', 'success'],
  ['соединение с Лондоном оборвалось позже', 'disconnect'],
] as const) {
  test(`LOAD-02 · сохранить прогноз Парижа, если ${description}`, async ({ page }) => {
    const now = new Date();
    await page.clock.setFixedTime(now);
    await page.goto('/');
    await expectToday(page, 'Paris, FR');
    const finishLondon = await holdRequest(page, forecastURL);
    const [londonWeather] = await Promise.all([
      page.waitForResponse(currentWeather),
      page.waitForRequest(forecastURL),
      chooseCity(page, 'London,GB', 'London, GB'),
    ]);
    expect(londonWeather.status()).toBe(200);
    const location = page.getByRole('textbox', { name: 'Location' });
    await expect(location).toHaveValue('London, GB');
    await expect(page.getByRole('status').filter({ hasText: 'Loading forecast…' })).toBeVisible();

    const [paris] = await Promise.all([
      readForecast(page),
      expectLiveReading(page, 'FR', () => chooseCity(page, 'Paris,FR', 'Paris, FR')),
    ]);
    await expectToday(page, 'Paris, FR');
    await tomorrowButton(page).click();
    await expectTomorrowForecast(page, paris, now);

    await finishLondon(outcome);
    await expect(location).toHaveValue('Paris, FR');
    await expect(tomorrowButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expectTomorrowForecast(page, paris, now);
    await expect(page.getByText(loadError, { exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeHidden();
  });
}
