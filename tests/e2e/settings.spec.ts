import { expect, test } from '@playwright/test';

import {
  dateLabel,
  day,
  expectTooltip,
  forecastURL,
  hour,
  nearestToNoon,
  periodsForDate,
  readForecast,
  timeLabel,
} from './support/hourly.js';
import { chooseCity, expectToday, holdRequest, openWeather, tomorrowButton } from './support/weather.js';

import type { ForecastResponse } from './support/hourly.js';
import type { Page } from '@playwright/test';

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

async function selectOption(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).press('Enter');
  await page.getByRole('option', { name: option, exact: true }).click();
}

function unit(value: number, name: string, maximumFractionDigits = 0, locale = 'en-US') {
  return new Intl.NumberFormat(locale, { style: 'unit', unit: name, maximumFractionDigits }).format(value);
}

function degrees(kelvin: number, imperial: boolean) {
  const celsius = kelvin - 273.15;
  return imperial ? unit(celsius * 1.8 + 32, 'fahrenheit') : unit(celsius, 'celsius');
}

test('UNIT-01 · update units in the summary, lists, and chart for the selected day, then restore International', async ({
  page,
}) => {
  const now = new Date();
  await page.clock.setFixedTime(now);
  const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
  await expectToday(page, 'Paris, FR');
  await tomorrowButton(page).click();
  const offset = forecast.city.timezone;
  const date = dateLabel(now.getTime() / 1000 + day, offset);
  const periods = periodsForDate(forecast, date);
  expect(periods).toHaveLength(8);
  const midday = nearestToNoon(periods, offset);
  // Prefer a wet interval when the live forecast contains precipitation.
  const wetEnd = periods.findIndex((point, i) => i > 0 && (point.rain?.['3h'] || point.snow?.['3h']));
  const start = Math.max(0, wetEnd - 1);

  for (const system of ['Imperial', 'International'] as const) {
    await selectOption(page, 'Measurement system', system);
    const imperial = system === 'Imperial';
    const expected = degrees(midday.main.temp, imperial);
    const summary = page.getByRole('article', { name: new RegExp(`^tomorrow.*${date}`, 'i') });
    const active = page.getByRole('button', { name: new RegExp(date), pressed: true });
    await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue('Paris, FR');
    await expect(active.getByText(expected, { exact: true })).toBeVisible();
    await expect(summary.getByText(/^[-\d]+\s*°[CF]$/)).toHaveText(expected.replace('°', ' °'));
    const wind = imperial
      ? unit((midday.wind.speed * 3600) / 1609.344, 'mile-per-hour', 1)
      : unit(midday.wind.speed, 'meter-per-second', 1);
    const visibility =
      midday.visibility === undefined
        ? '—'
        : unit(midday.visibility / (imperial ? 1609.344 : 1000), imperial ? 'mile' : 'kilometer');
    for (const [label, value] of [
      ['Wind', wind],
      ['Visibility', visibility],
    ]) {
      const row = summary.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) });
      await expect(row.getByRole('definition')).toHaveText(value);
    }

    const cards = page.getByRole('region', { name: 'Hourly Forecast', exact: true }).getByRole('listitem');
    await expect(cards).toHaveCount(periods.length);
    for (const [i, period] of periods.entries()) {
      await expect(cards.nth(i).getByText(degrees(period.main.temp, imperial), { exact: true })).toBeVisible();
    }
    await expectTooltip(page, periods[start], periods[start + 1], offset, imperial ? 'imperial' : 'international');
  }
});

test('LANG · switch to German from the language menu', async ({ page }) => {
  await page.route(`${openWeather}/**`, (route) => route.abort());
  await page.goto('/');
  await selectOption(page, 'Language', 'Deutsch');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('combobox', { name: 'Sprache' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Stündliche Vorhersage' })).toBeVisible();
});

for (const scenario of [
  { languages: ['it-IT', 'fr-FR'], lang: 'fr', selected: 'Français', heading: 'Prévisions horaires' },
  { languages: ['it-IT'], lang: 'en', selected: 'English', heading: 'Hourly Forecast' },
]) {
  test(`LANG-01 · use ${scenario.lang} on first load with browser preferences ${scenario.languages.join(', ')}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (languages) => Object.defineProperty(navigator, 'languages', { get: () => languages }),
      scenario.languages,
    );
    await Promise.all([readForecast(page), page.goto('/')]);
    await expect(page.locator('html')).toHaveAttribute('lang', scenario.lang);
    await expect(page.getByRole('article')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: scenario.heading })).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: scenario.lang === 'fr' ? 'Paramètres météo' : 'Weather settings' })
        .getByText(scenario.selected, { exact: true }),
    ).toBeVisible();
  });
}

async function expectChartDirection(
  page: Page,
  forecast: ForecastResponse,
  now: Date,
  daysAhead: number,
  locale: 'ar' | 'en',
) {
  const rtl = locale === 'ar';
  const offset = forecast.city.timezone;
  const periods = periodsForDate(forecast, dateLabel(now.getTime() / 1000 + daysAhead * day, offset));
  expect(periods).toHaveLength(8);
  const date = dateLabel(periods[0].dt, offset, locale);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('html')).toHaveAttribute('dir', rtl ? 'rtl' : 'ltr');
  await expect(page.getByRole('textbox', { name: rtl ? 'الموقع' : 'Location' })).toHaveValue('Paris, FR');
  await expect(page.getByRole('button', { pressed: true, name: new RegExp(date) })).toBeVisible();
  await expect(page.getByRole('article').getByRole('time')).toHaveText(date);
  await expect(
    page.getByRole('heading', { level: 2, name: rtl ? 'التوقعات بالساعة' : 'Hourly Forecast' }),
  ).toBeVisible();

  const positions = [];
  for (const { dt } of [periods[0], periods[periods.length - 1]]) {
    const interval = `${timeLabel(dt, offset, locale)} – ${timeLabel(dt + 3 * hour, offset, locale)}`;
    const bar = page.getByRole('img', { name: new RegExp(`^${rtl ? 'كمية الهطول' : 'Precipitation'}, ${interval},`) });
    await bar.hover({ position: { x: 3, y: 3 } });
    await expect(page.locator('.forecast-tooltip').getByText(interval, { exact: true })).toBeVisible();
    const bounds = await bar.boundingBox();
    if (!bounds) {
      throw new Error(`No visible bar for ${interval}`);
    }
    positions.push(bounds.x);
  }
  const [early, late] = positions;
  expect(rtl ? early - late : late - early).toBeGreaterThan(0);
}

test('LANG-02 · show a right-to-left chart in Arabic, select another day, and switch back to English', async ({
  page,
}) => {
  const now = new Date();
  await page.clock.setFixedTime(now);
  const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
  await expectToday(page, 'Paris, FR');
  await tomorrowButton(page).click();
  await selectOption(page, 'Language', 'العربية');
  await expectChartDirection(page, forecast, now, 1, 'ar');
  await page.getByRole('group', { name: 'التوقعات اليومية' }).getByRole('button').nth(2).click();
  await expectChartDirection(page, forecast, now, 2, 'ar');
  await selectOption(page, 'اللغة', 'English');
  await expectChartDirection(page, forecast, now, 2, 'en');
});

async function chooseFrenchImperial(page: Page) {
  await selectOption(page, 'Language', 'Français');
  await selectOption(page, 'Système de mesure', 'Impérial');
}

async function expectFrenchReading(page: Page, action: () => Promise<unknown>) {
  const [response] = await Promise.all([page.waitForResponse(`${openWeather}/data/2.5/weather?*`), action()]);
  expect(response.status()).toBe(200);
  const reading = (await response.json()) as { main: { temp: number }; sys: { country: string } };
  expect(reading.sys.country).toBe('FR');
  const value = unit((reading.main.temp - 273.15) * 1.8 + 32, 'fahrenheit', 0, 'fr');
  await expect(page.getByRole('article').getByText(value, { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Lieu' })).toHaveValue('Paris, FR');
}

test('Settings · retry in French and keep the selected units', async ({ page }) => {
  await page.route(forecastURL, (route) => route.abort('connectionreset'), { times: 1 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await chooseFrenchImperial(page);
  await expect(page.getByRole('status')).toHaveText('Impossible de charger les prévisions.');
  const retry = page.getByRole('button', { name: 'Réessayer' });
  await expectFrenchReading(page, () => retry.click());
  await expect(retry).toBeHidden();
});

test('Settings · keep the language, units, and day after a late response for the previous city', async ({ page }) => {
  await page.goto('/');
  await expectToday(page, 'Paris, FR');
  const releaseLondon = await holdRequest(page, forecastURL);
  const [london] = await Promise.all([
    page.waitForResponse(`${openWeather}/data/2.5/weather?*`),
    page.waitForRequest(forecastURL),
    chooseCity(page, 'London,GB', 'London, GB'),
  ]);
  expect(london.status()).toBe(200);
  await chooseFrenchImperial(page);
  await expect(page.getByRole('status')).toHaveText('Chargement des prévisions…');
  await expectFrenchReading(page, async () => {
    await page.getByRole('textbox', { name: 'Lieu' }).fill('Paris,FR');
    await page.getByRole('option', { name: 'Paris, FR', exact: true }).first().click();
  });
  const tomorrow = page.getByRole('group', { name: 'Prévisions quotidiennes' }).getByRole('button').nth(1);
  await tomorrow.click();
  const summary = page.getByRole('article', { name: /^demain/i });
  const value = await summary.getByText(/^-?\d+\s*°F$/).innerText();
  await releaseLondon();
  await expect(tomorrow).toHaveAttribute('aria-pressed', 'true');
  await expect(summary.getByText(/^-?\d+\s*°F$/)).toHaveText(value);
  await expect(page.getByRole('textbox', { name: 'Lieu' })).toHaveValue('Paris, FR');
});
