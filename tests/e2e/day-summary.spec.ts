import { expect, test } from '@playwright/test';

import english from '../../public/locale/en.json' with { type: 'json' };

import {
  celsius,
  dateLabel,
  day,
  expectPeriods,
  expectTooltip,
  hour,
  readForecast,
  timeLabel,
} from './support/hourly.js';
import { chooseCity, expectToday, openWeather, temperature, tomorrowButton } from './support/weather.js';

import type { CurrentWeatherResponse } from './support/hourly.js';
import type { Page } from '@playwright/test';

async function readWeather(page: Page, action: () => Promise<unknown>) {
  const [current, forecast] = await Promise.all([
    page.waitForResponse(`${openWeather}/data/2.5/weather?*`),
    readForecast(page),
    action(),
  ]);
  expect(current.status()).toBe(200);
  return {
    current: (await current.json()) as CurrentWeatherResponse,
    forecast,
  };
}

async function expectSummary(
  page: Page,
  label: string,
  date: string,
  reading: Pick<CurrentWeatherResponse, 'main' | 'weather'>,
) {
  const group = page.getByRole('group', { name: 'Daily forecast' });
  const pressed = group.getByRole('button', { pressed: true });
  await expect(pressed).toHaveCount(1);
  await expect(pressed).toHaveAccessibleName(new RegExp(date));
  const summary = page.getByRole('article', { name: new RegExp(`^${label}.*${date}`, 'i') });
  await expect(summary.getByText(temperature)).toHaveText(new RegExp(`^${celsius(reading.main.temp)}\\s*°C$`));
  await expect(summary.getByText(english.weather.conditions[reading.weather[0].main], { exact: true })).toBeVisible();
  return summary;
}

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

test('DAY-01 · сверить сводку, карточки и график Парижа при выборе завтра и возврате на Today', async ({ page }) => {
  const now = new Date();
  await page.clock.setFixedTime(now);
  const { current, forecast } = await readWeather(page, () => page.goto('/'));
  await expectToday(page, 'Paris, FR');
  const offset = forecast.city.timezone;
  const today = dateLabel(now.getTime() / 1000, offset);
  const tomorrow = dateLabel(now.getTime() / 1000 + day, offset);
  const future = forecast.list.filter(({ dt }) => dateLabel(dt, offset) === tomorrow);
  expect(future).toHaveLength(8);
  const distanceToNoon = (dt: number) => Math.abs(((dt + offset) % day) - 12 * hour);
  const [midday] = future.toSorted((a, b) => distanceToNoon(a.dt) - distanceToNoon(b.dt));

  await tomorrowButton(page).click();
  await expectSummary(page, 'tomorrow', tomorrow, midday);
  await expectPeriods(page, future, offset);
  await expectTooltip(page, future[0], future[1], offset);

  await page.getByRole('button', { name: /^Today,/ }).click();
  await expectSummary(page, 'today', today, current);
  await expectPeriods(
    page,
    forecast.list.filter(({ dt }) => dateLabel(dt, offset) === today),
    offset,
  );
});

test('DAY-02 · показать дату, восход и границу суток Токио в браузере с часовым поясом UTC', async ({ page }) => {
  const tokyoOffset = 9 * hour;
  const now = Date.now() / 1000;
  const midnight = Math.floor((now + tokyoOffset) / day) * day - tokyoOffset;
  // At 08:30 in Tokyo the UTC browser is still on the previous calendar date.
  await page.clock.setFixedTime(new Date((midnight + 8.5 * hour) * 1000));
  await page.goto('/');
  await expectToday(page, 'Paris, FR');
  const { current, forecast } = await readWeather(page, () => chooseCity(page, 'Tokyo,JP', 'Tokyo, JP'));
  const today = dateLabel(midnight, tokyoOffset);
  const summary = await expectSummary(page, 'today', today, current);
  const sunrise = [current.sys?.sunrise, forecast.city.sunrise].find(
    (dt): dt is number => dt !== undefined && dateLabel(dt, tokyoOffset) === today,
  );
  if (sunrise === undefined) {
    throw new Error('OpenWeather did not report a sunrise for the current Tokyo date');
  }
  await expect(
    summary
      .locator('dl > div')
      .filter({ has: page.getByText('Sunrise', { exact: true }) })
      .getByRole('definition'),
  ).toHaveText(timeLabel(sunrise, tokyoOffset));
  await expectPeriods(
    page,
    forecast.list.filter(({ dt }) => dateLabel(dt, tokyoOffset) === today),
    tokyoOffset,
  );

  await tomorrowButton(page).click();
  const tomorrow = dateLabel(midnight + day, tokyoOffset);
  const periods = forecast.list.filter(({ dt }) => dateLabel(dt, tokyoOffset) === tomorrow);
  expect(periods[0].dt).toBe(midnight + day);
  await expect(page.getByRole('article', { name: new RegExp(`^tomorrow.*${tomorrow}`, 'i') })).toBeVisible();
  await expectPeriods(page, periods, tokyoOffset);
  await expectTooltip(page, periods[0], periods[1], tokyoOffset);
});

test('DAY-03 · сверить видимость, влажность и давление в сводке с текущими измерениями Парижа', async ({ page }) => {
  const { current } = await readWeather(page, () => page.goto('/'));
  await expectToday(page, 'Paris, FR');
  const summary = page.getByRole('article', { name: /^today/i });
  const visibility = current.visibility === undefined ? '—' : `${Math.round(current.visibility / 1000).toString()} km`;
  for (const [label, value] of [
    ['Visibility', visibility],
    ['Humidity', `${current.main.humidity.toString()}%`],
    ['Pressure', `${current.main.pressure.toLocaleString('en-US')} hPa`],
  ]) {
    const row = summary.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) });
    await expect(row.getByRole('definition')).toHaveText(value);
  }
});
