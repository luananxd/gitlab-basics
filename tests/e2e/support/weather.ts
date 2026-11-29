import { expect } from '@playwright/test';

import type { Page, Route } from '@playwright/test';

export const openWeather = 'https://api.openweathermap.org';
export const temperature = /^-?\d+\s*°C$/;

// Hold only the first matching request. Subsequent requests, including a new city's, pass through.
export async function holdRequest(page: Page, url: string | ((url: URL) => boolean)) {
  let capture!: (route: Route) => void;
  const intercepted = new Promise<Route>((resolve) => {
    capture = resolve;
  });
  await page.route(url, capture, { times: 1 });
  return async (outcome: 'success' | 'disconnect' = 'success') => {
    const route = await intercepted;
    const request = route.request();
    if (outcome === 'disconnect') {
      await Promise.all([
        page.waitForEvent('requestfailed', (failed) => failed === request),
        route.abort('connectionreset'),
      ]);
      return;
    }
    const [response] = await Promise.all([
      page.waitForResponse((reply) => reply.request() === request),
      route.continue(),
    ]);
    expect(response.status()).toBe(200);
    await response.finished();
  };
}

export async function expectToday(page: Page, city: string) {
  await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue(city);
  await expect(page.getByRole('button', { name: /^Today,/, pressed: true })).toBeVisible();
  await expect(page.getByRole('article', { name: /^today/i }).getByText(temperature)).toBeVisible();
}

export async function expectLiveReading(page: Page, country: string, action: () => Promise<unknown>) {
  const [response] = await Promise.all([page.waitForResponse(`${openWeather}/data/2.5/weather?*`), action()]);
  expect(response.status()).toBe(200);
  const reading = (await response.json()) as {
    sys: { country: string };
    main: { temp: number };
  };
  expect(reading.sys.country).toBe(country);
  const degrees = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(reading.main.temp - 273.15);
  await expect(
    page.getByRole('article', { name: /^today/i }).getByText(new RegExp(`^${degrees}\\s*°C$`)),
  ).toBeVisible();
}

export async function chooseCity(page: Page, query: string, name: string) {
  await page.getByRole('textbox', { name: 'Location' }).fill(query);
  await page.getByRole('option', { name, exact: true }).first().click();
}

export const tomorrowButton = (page: Page) =>
  page.getByRole('group', { name: 'Daily forecast' }).getByRole('button').nth(1);
