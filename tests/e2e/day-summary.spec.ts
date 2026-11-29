import { expect, test } from '@playwright/test';

import english from '../../public/locale/en.json' with { type: 'json' };

import {
  celsius,
  dateLabel,
  day,
  expectPeriods,
  expectTooltip,
  hour,
  nearestToNoon,
  periodsForDate,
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
  const future = periodsForDate(forecast, tomorrow);
  expect(future).toHaveLength(8);
  const midday = nearestToNoon(future, offset);

  await tomorrowButton(page).click();
  await expectSummary(page, 'tomorrow', tomorrow, midday);
  await expectPeriods(page, future, offset);
  await expectTooltip(page, future[0], future[1], offset);

  await page.getByRole('button', { name: /^Today,/ }).click();
  await expectSummary(page, 'today', today, current);
  const periods = periodsForDate(forecast, today);
  await expectPeriods(page, periods, offset);
  // The end of today's last interval can be the first point of tomorrow.
  const first = forecast.list.findIndex(
    (period, index) => periods.includes(period) && forecast.list[index + 1]?.dt === period.dt + 3 * hour,
  );
  if (first >= 0) {
    await expectTooltip(page, forecast.list[first], forecast.list[first + 1], offset);
  } else {
    await expect(page.getByRole('region', { name: /hourly forecast.*interactive chart/i })).toHaveCount(0);
    await expect(
      page.getByText(periods.length ? english.weather.noChartIntervals : english.weather.noHourlyForecast),
    ).toBeVisible();
  }
});

test('DAY-02 · показать дату, восход и границу суток Токио в браузере с часовым поясом UTC', async ({ page }) => {
  const tokyoOffset = 9 * hour;
  const now = Date.now() / 1000;
  const midnight = Math.floor((now + tokyoOffset) / day) * day - tokyoOffset;
  // At 08:30 in Tokyo the UTC browser is still on the previous calendar date.
  await page.clock.setFixedTime(new Date((midnight + 8.5 * hour) * 1000));
  await page.goto('/');
  await expectToday(page, 'Paris, FR');
  const sunrise = midnight + 6 * hour + 17 * 60;
  await page.route(
    `${openWeather}/data/2.5/weather?*`,
    (route) =>
      route.fulfill({
        json: {
          weather: [{ id: 800, main: 'Clear', icon: '01d' }],
          main: { temp: 285, feels_like: 284, humidity: 60, pressure: 1012 },
          wind: { speed: 2 },
          sys: { sunrise },
        },
      }),
    { times: 1 },
  );
  const { current, forecast } = await readWeather(page, () => chooseCity(page, 'Tokyo,JP', 'Tokyo, JP'));
  const today = dateLabel(midnight, tokyoOffset);
  const summary = await expectSummary(page, 'today', today, current);
  await expect(
    summary
      .locator('dl > div')
      .filter({ has: page.getByText('Sunrise', { exact: true }) })
      .getByRole('definition'),
  ).toHaveText(timeLabel(sunrise, tokyoOffset));
  await expectPeriods(page, periodsForDate(forecast, today), tokyoOffset);

  await tomorrowButton(page).click();
  const tomorrow = dateLabel(midnight + day, tokyoOffset);
  const periods = periodsForDate(forecast, tomorrow);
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
