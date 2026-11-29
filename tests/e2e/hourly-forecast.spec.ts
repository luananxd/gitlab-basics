import { expect, test } from '@playwright/test';

import english from '../../public/locale/en.json' with { type: 'json' };

import { celsius, dateLabel, day, expectPeriods, expectTooltip, forecastURL, readForecast } from './support/hourly.js';
import {
  expectLiveReading,
  expectToday,
  holdRequest,
  openWeather,
  temperature,
  tomorrowButton,
} from './support/weather.js';

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

test('HOUR-01 · сверить карточки и подсказки каждого трёхчасового интервала с прогнозом Парижа', async ({ page }) => {
  const now = new Date();
  await page.clock.setFixedTime(now);
  const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
  await expectToday(page, 'Paris, FR');
  await tomorrowButton(page).click();

  const offset = forecast.city.timezone;
  const tomorrow = dateLabel(now.getTime() / 1000 + day, offset);
  const periods = forecast.list.filter(({ dt }) => dateLabel(dt, offset) === tomorrow);
  expect(periods).toHaveLength(8);
  await expectPeriods(page, periods, offset);
  // The final interval of the selected day ends at a point on the following date.
  for (const period of periods) {
    const next = forecast.list[forecast.list.indexOf(period) + 1];
    await expectTooltip(page, period, next, offset);
  }
});

test('HOUR-02 · перейти со сводки без сегодняшних периодов к завтрашним карточкам и графику', async ({ page }) => {
  const sendCurrent = await holdRequest(page, `${openWeather}/data/2.5/weather?*`);
  const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
  expect(forecast.list.length).toBeGreaterThan(0);
  const offset = forecast.city.timezone;
  const firstMidnight = Math.floor((forecast.list[0].dt + offset) / day) * day - offset;
  await page.clock.setFixedTime(new Date((firstMidnight - 1) * 1000));
  await expectLiveReading(page, 'FR', sendCurrent);
  await expectToday(page, 'Paris, FR');
  const [first, next] = forecast.list;
  const chart = page.getByRole('region', { name: /hourly forecast.*interactive chart/i });
  await expectPeriods(page, [], offset);
  await expect(chart).toHaveCount(0);

  await tomorrowButton(page).click();
  await expect(page.getByText(english.weather.noHourlyForecast)).toBeHidden();
  await expect(page.getByRole('article', { name: /^tomorrow/i })).toBeVisible();
  const tomorrow = dateLabel(first.dt, offset);
  await expectPeriods(
    page,
    forecast.list.filter(({ dt }) => dateLabel(dt, offset) === tomorrow),
    offset,
  );
  await expectTooltip(page, first, next, offset);
});

test('HOUR-03 · показать сводку и единственную карточку без полного интервала графика', async ({ page }) => {
  await page.route(
    forecastURL,
    (route) => {
      const url = new URL(route.request().url());
      url.searchParams.set('cnt', '1');
      return route.continue({ url: url.href });
    },
    { times: 1 },
  );
  // The single returned point must belong to a future day, even if it starts today in Paris.
  await page.clock.setFixedTime(new Date(Date.now() - day * 1000));
  const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
  expect(forecast.list).toHaveLength(1);
  await expectToday(page, 'Paris, FR');
  const [only] = forecast.list;
  const selectedDate = new RegExp(dateLabel(only.dt, forecast.city.timezone));
  await page.getByRole('group', { name: 'Daily forecast' }).getByRole('button', { name: selectedDate }).click();

  const summary = page.getByRole('article', { name: selectedDate });
  await expect(summary.getByText(temperature)).toHaveText(new RegExp(`^${celsius(only.main.temp)}\\s*°C$`));
  await expectPeriods(page, forecast.list, forecast.city.timezone);
  await expect(page.getByText(english.weather.noChartIntervals)).toBeVisible();
  await expect(page.getByText(english.weather.noHourlyForecast)).toBeHidden();
  await expect(page.getByRole('region', { name: /hourly forecast.*interactive chart/i })).toHaveCount(0);
});
