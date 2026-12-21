import { expect, test } from '@playwright/test';

import { forecastURL } from './support/hourly.js';
import { expectLiveReading, expectToday, holdRequest, openWeather, tomorrowButton } from './support/weather.js';

function searchFor(query: string) {
  return (url: URL) =>
    url.origin === openWeather && url.pathname === '/geo/1.0/direct' && url.searchParams.get('q') === query;
}

test.use({ geolocation: { latitude: 48.8566, longitude: 2.3522 }, permissions: ['geolocation'] });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expectToday(page, 'Paris, FR');
});

test('CITY-01 · select the second Springfield, US result and see today’s weather', async ({ page }) => {
  await tomorrowButton(page).click();
  await expect(page.getByRole('article', { name: /^tomorrow/i })).toBeVisible();

  const first = { name: 'Springfield', country: 'US', lat: 39.798976, lon: -89.644368 };
  const second = { name: 'Springfield', country: 'US', lat: 42.101483, lon: -72.589811 };
  await page.route(searchFor('Springfield'), (route) => route.fulfill({ json: [first, second] }));
  await page.getByRole('textbox', { name: 'Location' }).fill('Springfield');
  const options = page.getByRole('option', { name: 'Springfield, US', exact: true });
  await expect(options).toHaveCount(2);

  const [current, forecast] = await Promise.all([
    page.waitForRequest(`${openWeather}/data/2.5/weather?*`),
    page.waitForRequest(forecastURL),
    expectLiveReading(page, 'US', () => options.nth(1).click()),
  ]);
  for (const request of [current, forecast]) {
    const params = new URL(request.url()).searchParams;
    expect(params.get('lat')).toBe(String(second.lat));
    expect(params.get('lon')).toBe(String(second.lon));
  }
  await expectToday(page, 'Springfield, US');
});

test('CITY-02 · close an empty search and return to the Paris forecast', async ({ page }) => {
  const location = page.getByRole('textbox', { name: 'Location' });
  const overview = page.getByRole('article', { name: /^today/i });
  const parisForecast = await overview.innerText();
  const noMatches = page.getByText('No matching cities', { exact: true });

  await location.fill('QzxvnoSuchCity');
  await expect(noMatches).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(0);
  await location.press('Tab');

  await expect(location).not.toBeFocused();
  await expect(noMatches).toBeHidden();
  await expectToday(page, 'Paris, FR');
  await expect(overview).toHaveText(parisForecast, { useInnerText: true });
});

test('CITY-03 · resume typing after a network interruption and open the London forecast', async ({ context, page }) => {
  const location = page.getByRole('textbox', { name: 'Location' });
  const overview = page.getByRole('article', { name: /^today/i });
  const parisForecast = await overview.innerText();
  const error = page.getByText('Could not search for cities.', { exact: true });

  await context.setOffline(true);
  await location.fill('Lond');
  await expect(error).toBeVisible();
  await expect(overview).toHaveText(parisForecast, { useInnerText: true });

  await context.setOffline(false);
  await location.pressSequentially('on');
  const london = page.getByRole('option', { name: 'London, GB', exact: true }).first();
  await expect(london).toBeVisible();
  await expect(error).toBeHidden();
  await expectLiveReading(page, 'GB', () => london.click());
  await expectToday(page, 'London, GB');
});

test('CITY-04 · select London after a late result from the previous search', async ({ page }) => {
  const location = page.getByRole('textbox', { name: 'Location' });
  const firstSearch = searchFor('Paris,FR');
  const sendFirstSearch = await holdRequest(page, firstSearch);
  await Promise.all([page.waitForRequest((request) => firstSearch(new URL(request.url()))), location.fill('Paris,FR')]);

  await location.fill('London,GB');
  const london = page.getByRole('option', { name: 'London, GB', exact: true }).first();
  await expect(london).toBeVisible();
  await sendFirstSearch();

  await expect(location).toHaveValue('London,GB');
  await expect(page.getByRole('option', { name: 'Paris, FR', exact: true })).toHaveCount(0);
  await expectLiveReading(page, 'GB', () => london.click());
  await expectToday(page, 'London, GB');
});
