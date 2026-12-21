import { expect, test } from '@playwright/test';

import {
  chooseCity,
  expectLiveReading,
  expectToday,
  holdRequest,
  openWeather,
  temperature,
  tomorrowButton,
} from './support/weather.js';

const reverseGeocoding = `${openWeather}/geo/1.0/reverse?*`;
const forecast = `${openWeather}/data/2.5/forecast?*`;

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

test('GEO-01 · show current weather and a three-hourly forecast for Paris', async ({ page }) => {
  const sendForecast = await holdRequest(page, forecast);
  await expectLiveReading(page, 'FR', async () => {
    await page.goto('/');
    await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue('Paris, FR');
    await expect(page.getByRole('status').filter({ hasText: 'Loading forecast…' })).toBeVisible();
    await sendForecast();
  });
  await expectToday(page, 'Paris, FR');

  // Tomorrow has forecast periods even after today's last three-hour interval.
  await tomorrowButton(page).click();
  await expect(page.getByRole('article', { name: /^tomorrow/i })).toBeVisible();
  const period = page.getByRole('listitem').filter({ hasText: /\d+%/ }).first();
  await expect(period.getByText(temperature)).toBeVisible();
});

test.describe('Geolocation denied', () => {
  test.use({ permissions: [] });

  test('GEO-02 · show London and allow manual selection of Paris', async ({ page }) => {
    await expectLiveReading(page, 'GB', () => page.goto('/'));
    await expectToday(page, 'London, GB');
    await expectLiveReading(page, 'FR', () => chooseCity(page, 'Paris,FR', 'Paris, FR'));
    await expectToday(page, 'Paris, FR');
  });
});

test('GEO-03 · fall back to London when Pacific Ocean coordinates match no city', async ({ context, page }) => {
  await context.setGeolocation({ latitude: 0, longitude: -140 });
  const [response] = await Promise.all([page.waitForResponse(reverseGeocoding), page.goto('/')]);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual([]);
  await expectToday(page, 'London, GB');
});

test('GEO-03 · fall back to London when the device cannot determine its location', async ({ context, page }) => {
  await context.setGeolocation(null);
  await page.goto('/');
  await expectToday(page, 'London, GB');
});

test('GEO-03 · fall back to London after ten seconds and keep it after a late response', async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  const sendLookup = await holdRequest(page, reverseGeocoding);
  await Promise.all([page.waitForRequest(reverseGeocoding), page.goto('/')]);
  await page.clock.fastForward(9_999);
  await expect(page.getByRole('textbox', { name: 'Location' })).toBeEmpty();
  await page.clock.fastForward(1);
  await expectToday(page, 'London, GB');
  await sendLookup();
  await expectToday(page, 'London, GB');
});

test('GEO-04 · keep the selected city and day after geolocation completes', async ({ page }) => {
  const sendLookup = await holdRequest(page, reverseGeocoding);
  await page.goto('/');
  await chooseCity(page, 'London,GB', 'London, GB');
  await expectToday(page, 'London, GB');
  const tomorrow = tomorrowButton(page);
  await tomorrow.click();
  const overview = page.getByRole('article', { name: /^tomorrow/i });
  const reading = await overview.getByText(temperature).innerText();
  await sendLookup();
  await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue('London, GB');
  await expect(tomorrow).toHaveAttribute('aria-pressed', 'true');
  await expect(overview.getByText(temperature)).toHaveText(reading);
});

test('GEO-04 · complete a search already in progress after geolocation returns', async ({ page }) => {
  const sendLookup = await holdRequest(page, reverseGeocoding);
  await page.goto('/');
  const location = page.getByRole('textbox', { name: 'Location' });
  await location.fill('London,GB');
  const london = page.getByRole('option', { name: 'London, GB', exact: true }).first();
  await expect(london).toBeVisible();
  await expectLiveReading(page, 'FR', sendLookup);
  await expect(location).toHaveValue('London,GB');
  await expectLiveReading(page, 'GB', () => london.click());
  await expectToday(page, 'London, GB');
});
