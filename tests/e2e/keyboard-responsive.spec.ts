import { expect, test } from '@playwright/test';

import { celsius, dateLabel, day, forecastURL, hour, readForecast, timeLabel } from './support/hourly.js';
import { expectLiveReading, expectToday, holdRequest, openWeather, tomorrowButton } from './support/weather.js';

import type { Locator, Page } from '@playwright/test';

const currentWeather = `${openWeather}/data/2.5/weather?*`;
const daily = (page: Page) => page.getByRole('group', { name: 'Daily forecast' });
const chart = (page: Page) => page.getByRole('region', { name: /hourly forecast.*interactive chart/i });

async function tabTo(page: Page, target: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab') {
  // Allow the chart's keyboard controls to participate in the normal tab order.
  for (let i = 0; i < 30 && !(await target.and(page.locator(':focus')).count()); i++) {
    await page.keyboard.press(key);
  }
  await expect(target).toBeFocused();
}

// Send touch input to Chromium's native scroller, including overflow clipping and hit testing.
async function swipeLeft(page: Page, strip: Locator) {
  await strip.scrollIntoViewIfNeeded();
  const box = await strip.boundingBox();
  if (!box) {
    throw new Error('The forecast strip must be visible before swiping');
  }
  const session = await page.context().newCDPSession(page);
  try {
    const y = box.y + box.height / 2;
    const start = box.x + box.width * 0.88;
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] });
    for (let step = 1; step <= 6; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start - box.width * 0.12 * step, y }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}

test('KEY-01 · клавиатурой повторить загрузку, выбрать Париж и открыть завтра', async ({ page }) => {
  await page.route(forecastURL, (route) => route.abort('connectionreset'), { times: 1 });
  await Promise.all([page.waitForResponse(currentWeather), page.goto('/')]);
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(page.getByRole('status')).toHaveText('Could not load the forecast.');
  await tabTo(page, retry);
  await expectLiveReading(page, 'GB', () => page.keyboard.press('Enter'));
  await expectToday(page, 'London, GB');

  const location = page.getByRole('textbox', { name: 'Location' });
  await tabTo(page, location);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Paris,FR');
  await expect(page.getByRole('option', { name: 'Paris, FR', exact: true }).first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expectLiveReading(page, 'FR', () => page.keyboard.press('Enter'));
  await expectToday(page, 'Paris, FR');

  const tomorrow = tomorrowButton(page);
  await tabTo(page, tomorrow, 'Shift+Tab');
  await expect(tomorrow).toHaveCSS('outline-style', 'solid');
  await expect(tomorrow).toHaveCSS('outline-width', /^(?!0px)\d+(?:\.\d+)?px$/);
  await expect(tomorrow).toBeInViewport();
  const selectedDate = await tomorrow.getByRole('time').getAttribute('datetime');
  if (!selectedDate) {
    throw new Error('Missing date on the focused day');
  }
  await page.keyboard.press('Space');
  await expect(daily(page).getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(tomorrow).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('article', { name: /^tomorrow/i }).getByRole('time')).toHaveAttribute(
    'datetime',
    selectedDate,
  );
  const firstPoint = chart(page)
    .getByRole('img', { name: /^Precipitation,/ })
    .first();
  await tabTo(page, firstPoint);
  expect(await page.pageErrors()).toEqual([]);
  await expect(firstPoint).not.toHaveCSS('outline-style', 'none');
});

test.describe('Узкий сенсорный экран', () => {
  test.use({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });

  test('VIEW-01 · свайпом открыть пятый день и сменить единицы графика', async ({ page }) => {
    const now = new Date();
    await page.clock.setFixedTime(now);
    const [forecast] = await Promise.all([readForecast(page), page.goto('/')]);
    await expectToday(page, 'London, GB');
    const buttons = daily(page).getByRole('button');
    await expect(buttons).toHaveCount(5);
    const last = buttons.last();
    await expect(last).not.toBeInViewport();
    await swipeLeft(page, daily(page));
    await expect(last).toBeInViewport({ ratio: 0.95 });
    await last.tap();

    const offset = forecast.city.timezone;
    const date = dateLabel(now.getTime() / 1000 + 4 * day, offset);
    const [first, next] = forecast.list.filter(({ dt }) => dateLabel(dt, offset) === date);
    await expect(last).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('article').getByRole('time')).toHaveText(date);
    const graph = chart(page);
    await graph.scrollIntoViewIfNeeded();
    await expect(graph).toBeInViewport();
    const interval = `${timeLabel(first.dt, offset)} – ${timeLabel(next.dt, offset)}`;
    const mean = (first.main.temp + next.main.temp) / 2;
    const bar = graph.getByRole('img', { name: new RegExp(`^Precipitation, ${interval},`) });
    const tooltip = graph.locator('.forecast-tooltip');
    await bar.tap({ position: { x: 3, y: 3 } });
    await expect(tooltip.getByText(`${celsius(mean, 1)}°C`, { exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Hourly Forecast', exact: true }).getByRole('list')).toBeHidden();

    const settings = page.getByRole('region', { name: 'Weather settings' });
    await settings.scrollIntoViewIfNeeded();
    await expect(settings).toBeInViewport({ ratio: 1 });
    await settings.getByText('International', { exact: true }).tap();
    await page.getByRole('option', { name: 'Imperial' }).tap();
    await graph.scrollIntoViewIfNeeded();
    const fahrenheit = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format((mean - 273.15) * 1.8 + 32);
    await bar.tap({ position: { x: 3, y: 3 } });
    await expect(tooltip.getByText(`${fahrenheit}°F`, { exact: true })).toBeVisible();
    await expect(last).toHaveAttribute('aria-pressed', 'true');
    const session = await page.context().newCDPSession(page);
    const { cssContentSize, cssLayoutViewport } = await session.send('Page.getLayoutMetrics');
    await session.detach();
    expect(cssLayoutViewport.clientWidth).toBe(360);
    expect(cssContentSize.width).toBeLessThanOrEqual(360);
  });
});

test.describe('Сенсорный планшет', () => {
  const landscape = { width: 1024, height: 768 };
  test.use({ viewport: landscape, isMobile: true, hasTouch: true });

  test('VIEW-02 · сменить город во время загрузки и сохранить день при поворотах планшета', async ({ page }) => {
    const now = new Date();
    await page.clock.setFixedTime(now);
    const finishLondon = await holdRequest(page, forecastURL);
    await Promise.all([page.waitForRequest(forecastURL), page.waitForResponse(currentWeather), page.goto('/')]);
    const location = page.getByRole('textbox', { name: 'Location' });
    await expect(location).toHaveValue('London, GB');
    await expect(page.getByRole('status')).toHaveText('Loading forecast…');
    await location.tap();
    await location.fill('Tokyo,JP');
    const [forecast] = await Promise.all([
      readForecast(page),
      expectLiveReading(page, 'JP', () => page.getByRole('option', { name: 'Tokyo, JP', exact: true }).first().tap()),
    ]);
    await expectToday(page, 'Tokyo, JP');
    const tomorrow = tomorrowButton(page);
    await tomorrow.tap();
    const date = dateLabel(now.getTime() / 1000 + day, forecast.city.timezone);
    const periods = forecast.list.filter(({ dt }) => dateLabel(dt, forecast.city.timezone) === date);
    expect(periods).toHaveLength(8);
    const lastPeriod = periods[7];
    const strip = page
      .getByRole('region', { name: 'Hourly Forecast', exact: true })
      .filter({ has: page.getByRole('list') })
      .last();
    const lastCard = strip.getByRole('listitem').last();
    const summaryDate = page.getByRole('article', { name: /^tomorrow/i }).getByRole('time');

    await expect(summaryDate).toHaveText(date);
    await finishLondon();
    await expect(location).toHaveValue('Tokyo, JP');
    await strip.scrollIntoViewIfNeeded();
    await swipeLeft(page, strip);
    await expect(lastCard).toBeInViewport({ ratio: 0.95 });
    await expect(lastCard.getByRole('time')).toHaveText([
      timeLabel(lastPeriod.dt, forecast.city.timezone),
      timeLabel(lastPeriod.dt + 2 * hour, forecast.city.timezone),
    ]);
    await expect(lastCard.getByText(`${celsius(lastPeriod.main.temp)}°C`, { exact: true })).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await chart(page).scrollIntoViewIfNeeded();
    await expect(chart(page)).toBeInViewport();
    await expect(lastCard).toBeHidden();
    await expect(tomorrow).toHaveAttribute('aria-pressed', 'true');
    await expect(summaryDate).toHaveText(date);

    await page.setViewportSize(landscape);
    await expect(tomorrow).toHaveAttribute('aria-pressed', 'true');
    await expect(summaryDate).toHaveText(date);
    await expect(strip.getByRole('listitem')).toHaveCount(8);
    await swipeLeft(page, strip);
    await expect(lastCard).toBeInViewport({ ratio: 0.95 });
    await expect(lastCard.getByText(`${celsius(lastPeriod.main.temp)}°C`, { exact: true })).toBeVisible();
  });
});
