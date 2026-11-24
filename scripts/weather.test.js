import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { createServer } from 'vite';

let server;
let weather;
let localization;
before(async () => {
  server = await createServer({ server: { watch: null }, appType: 'custom' });
  weather = await server.ssrLoadModule('/src/libs/weather.ts');
  localization = await server.ssrLoadModule('/src/libs/i18n.ts');
});
after(async () => {
  await server?.close();
});

test('weather illustrations resolve existing day and night assets with responsive candidates', () => {
  const names = {
    Clear: ['day-clear', 'day-night'],
    Clouds: ['day-cloud', 'night-cloud'],
    Rain: ['day-rain', 'night-rain'],
    Drizzle: ['day-drizzle', 'night-drizzle'],
    Snow: ['day-snow', 'night-snow'],
    Thunderstorm: ['day-thunderstorm', 'night-thunderstorm'],
    Fog: ['day-fog', 'night-fog'],
  };
  for (const [main, stems] of Object.entries(names)) {
    for (const [index, period] of ['d', 'n'].entries()) {
      const image = weather.getWeatherIllustration({ main, icon: `01${period}` });
      assert.ok(image, `${main}/${period}`);
      assert.ok(image.src.endsWith(`${stems[index]}-480.jpg`));
      assert.deepEqual(
        image.srcset.split(', ').map((candidate) => candidate.slice(candidate.lastIndexOf('/') + 1)),
        [480, 960, 1200].map((width) => `${stems[index]}-${String(width)}.jpg ${String(width)}w`),
      );
    }
  }
  assert.equal(weather.getWeatherIllustration({ main: 'Tornado', icon: '50d' }), undefined);
});

test('English fallback is bundled and remains available when a preferred locale fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Unavailable', { status: 503 }));
  assert.ok(localization.i18n.global.availableLocales.includes('en'));
  assert.equal(localization.i18n.global.t('weather.hourlyForecast'), 'Hourly Forecast');
  await assert.rejects(localization.setLanguage('ru'), /HTTP 503/);
  assert.equal(localization.i18n.global.locale.value, 'en');
  assert.equal(localization.i18n.global.t('weather.hourlyForecast'), 'Hourly Forecast');
});
