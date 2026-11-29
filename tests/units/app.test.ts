// @vitest-environment jsdom
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DailyForecastList from '@components/weather/DailyForecastList.vue';
import ForecastChart from '@components/weather/ForecastChart.vue';
import HourlyForecastList from '@components/weather/HourlyForecastList.vue';
import PrimaryWeatherCard from '@components/weather/PrimaryWeatherCard.vue';

import { getCurrentCity } from '@/api/cities';
import { getForecast } from '@/api/weather';
import App from '@/App.vue';
import { i18n } from '@/hooks/useLanguage';

import type { City } from '@/types/cities';
import type { WeatherForecastPeriod, WeatherReadings } from '@/types/weather';
import type { ComponentPublicInstance } from 'vue';

vi.mock('@components/layouts/MainLayout.vue', () => ({ default: { name: 'MainLayout' } }));
vi.mock('@components/weather/WeatherSettings.vue', () => ({
  default: {
    name: 'WeatherSettings',
    props: ['location', 'measurementSystem'],
    emits: ['update:location', 'update:measurementSystem'],
  },
}));
vi.mock('@/api/cities', () => ({ getCurrentCity: vi.fn() }));
vi.mock('@/api/weather', () => ({ getForecast: vi.fn() }));

type Forecast = Awaited<ReturnType<typeof getForecast>>;

const london: City = { name: 'London', country: 'GB', lat: 51.51, lon: -0.13 };
const paris: City = { name: 'Paris', country: 'FR', lat: 48.86, lon: 2.35 };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function readings(temperature: number): WeatherReadings {
  return {
    temperature,
    feelsLike: temperature - 2,
    condition: { id: 800, main: 'Clear', icon: '01d' },
    period: 'day',
    humidity: 65,
    pressure: 1015,
    windSpeed: 3,
  };
}

function forecastDay(
  date: string,
  temperature: number,
  periods: WeatherForecastPeriod[] = [],
): Forecast['days'][number] {
  return {
    date: new Date(date),
    summary: readings(temperature),
    periods,
    sunrise: undefined,
    sunset: undefined,
  };
}

function forecastPeriod(date: string, temperature: number): WeatherForecastPeriod {
  return { date: new Date(date), precipitationProbability: 35, readings: readings(temperature) };
}

function mountApp({ renderSummary = false } = {}) {
  return shallowMount(App, {
    global: {
      plugins: [i18n],
      stubs: {
        PrimaryWeatherCard: !renderSummary,
        BaseImage: { template: '<img alt="" />' },
        IconText: { template: '<span><slot /></span>' },
        MainLayout: { template: '<main><slot /></main>' },
        BaseCard: { template: '<section><slot name="action" /><slot /></section>' },
      },
    },
  });
}

enableAutoUnmount(afterEach);

describe('App', () => {
  beforeEach(() => {
    vi.mocked(getCurrentCity).mockResolvedValue(london);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2025-01-01T08:00Z'));
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
  });

  it('shows loading and error states, then selects the first forecast day after a successful retry', async () => {
    const first = deferred<Forecast>();
    const retry = deferred<Forecast>();
    vi.mocked(getForecast).mockReturnValueOnce(first.promise).mockReturnValueOnce(retry.promise);
    const today = forecastDay('2025-01-01T00:00Z', 275);
    const tomorrow = forecastDay('2025-01-02T00:00Z', 280);
    const app = mountApp();
    await flushPromises();

    expect(app.get('[role="status"]').text()).toBe('Loading forecast…');
    expect(app.get('[aria-busy]').attributes('aria-busy')).toBe('true');
    expect(getForecast).toHaveBeenCalledExactlyOnceWith(london);

    first.reject(new Error('Forecast unavailable'));
    await flushPromises();
    expect(app.get('[role="status"]').text()).toBe('Could not load the forecast.');
    const retryButton = app.get('button');
    expect(retryButton.text()).toBe('Retry');

    await retryButton.trigger('click');
    expect(app.get('[role="status"]').text()).toBe('Loading forecast…');
    expect(app.get('[aria-busy]').attributes('aria-busy')).toBe('true');
    expect(getForecast).toHaveBeenCalledTimes(2);
    expect(getForecast).toHaveBeenLastCalledWith(london);

    retry.resolve({ utcOffset: 0, days: [today, tomorrow] });
    await flushPromises();
    expect(app.get('[aria-busy]').attributes('aria-busy')).toBe('false');
    expect(app.get('[role="status"]').text()).toBe('');
    expect(app.find('button').exists()).toBe(false);
    expect(app.getComponent(DailyForecastList).props('modelValue')).toEqual(today.date);
    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(275);
  });

  it('keeps the manually selected city when geolocation finishes later', async () => {
    const geolocation = deferred<City>();
    const request = deferred<Forecast>();
    vi.mocked(getCurrentCity).mockReturnValue(geolocation.promise);
    vi.mocked(getForecast).mockReturnValue(request.promise);
    const app = mountApp();
    const settings = app.getComponent<ComponentPublicInstance>({ name: 'WeatherSettings' });

    settings.vm.$emit('update:location', paris);
    await flushPromises();
    expect(getForecast).toHaveBeenCalledExactlyOnceWith(paris);
    request.resolve({ utcOffset: 0, days: [forecastDay('2025-01-01T00:00Z', 285)] });
    await flushPromises();
    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(285);

    geolocation.resolve(london);
    await flushPromises();
    expect(settings.props()).toMatchObject({ location: paris });
    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(285);
    expect(getForecast).toHaveBeenCalledExactlyOnceWith(paris);
  });

  it.each(['succeeds', 'fails'])('keeps the new forecast when the previous city request %s late', async (outcome) => {
    const oldRequest = deferred<Forecast>();
    const newRequest = deferred<Forecast>();
    vi.mocked(getForecast).mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(newRequest.promise);
    const parisDay = forecastDay('2024-12-31T23:00Z', 285);
    const app = mountApp();
    await flushPromises();
    expect(getForecast).toHaveBeenCalledExactlyOnceWith(london);

    app.getComponent<ComponentPublicInstance>({ name: 'WeatherSettings' }).vm.$emit('update:location', paris);
    await flushPromises();
    expect(getForecast).toHaveBeenNthCalledWith(2, paris);
    newRequest.resolve({ utcOffset: 3600, days: [parisDay] });
    await flushPromises();
    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(285);

    if (outcome === 'succeeds') {
      oldRequest.resolve({ utcOffset: 0, days: [forecastDay('2025-01-01T00:00Z', 275)] });
    } else {
      oldRequest.reject(new Error('Previous city unavailable'));
    }
    await flushPromises();

    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(285);
    expect(app.getComponent(DailyForecastList).props('modelValue')).toEqual(parisDay.date);
    expect(app.get('[role="status"]').text()).toBe('');
    expect(app.find('button').exists()).toBe(false);
  });

  it('updates the overview, chart and three-hour cards when another day is selected', async () => {
    const today = forecastDay('2025-01-01T00:00Z', 275, [forecastPeriod('2025-01-01T12:00Z', 278)]);
    const tomorrow = forecastDay('2025-01-02T00:00Z', 290, [forecastPeriod('2025-01-02T09:00Z', 287)]);
    vi.mocked(getForecast).mockResolvedValue({ utcOffset: 0, days: [today, tomorrow] });
    const app = mountApp();
    await flushPromises();
    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(275);

    app
      .getComponent<ComponentPublicInstance>({ name: 'DailyForecastList' })
      .vm.$emit('update:modelValue', tomorrow.date);
    await flushPromises();

    expect(app.getComponent(PrimaryWeatherCard).props()).toMatchObject({ date: tomorrow.date, temperature: 290 });
    expect(app.getComponent(ForecastChart).props('periods')).toEqual(tomorrow.periods);
    expect(app.getComponent(HourlyForecastList).props('hours')).toMatchObject([
      {
        date: new Date('2025-01-02T09:00Z'),
        endDate: new Date('2025-01-02T11:00Z'),
        weatherData: { precipitationProbability: '35%' },
      },
    ]);
  });

  it('DAY-03 · shows a dash for omitted visibility alongside zero humidity and the reported pressure', async () => {
    const today = forecastDay('2025-01-01T00:00Z', 275);
    today.summary.humidity = 0;
    today.summary.pressure = 1013;
    vi.mocked(getForecast).mockResolvedValue({ utcOffset: 0, days: [today] });

    const app = mountApp({ renderSummary: true });
    await flushPromises();

    const stats = Object.fromEntries(
      app.findAll('article dl > div').map((row) => [row.get('dt').text(), row.get('dd').text()]),
    );
    expect(stats).toMatchObject({ Visibility: '—', Humidity: '0%', Pressure: '1,013 hPa' });
  });

  it('shows the daily summary and an empty hourly forecast when the day has no periods', async () => {
    vi.mocked(getForecast).mockResolvedValue({ utcOffset: 0, days: [forecastDay('2025-01-01T00:00Z', 275)] });
    const app = mountApp();
    await flushPromises();

    expect(app.getComponent(PrimaryWeatherCard).props('temperature')).toBe(275);
    expect(app.get('section').text()).toBe('No three-hour forecasts remain for this day.');
    expect(app.findComponent(ForecastChart).exists()).toBe(false);
    expect(app.findComponent(HourlyForecastList).exists()).toBe(false);
    expect(app.find('button').exists()).toBe(false);
  });

  it('converts daily and hourly temperatures and updates the chart and overview without refetching', async () => {
    const today = forecastDay('2025-01-01T00:00Z', 273.15, [forecastPeriod('2025-01-01T09:00Z', 283.15)]);
    vi.mocked(getForecast).mockResolvedValue({ utcOffset: 0, days: [today] });
    const app = mountApp();
    await flushPromises();
    const daily = app.getComponent(DailyForecastList);
    const hourly = app.getComponent(HourlyForecastList);
    expect(daily.props('days')).toHaveProperty('0.weatherData.temperature', expect.stringMatching(/^0\s*°C$/u));
    expect(hourly.props('hours')).toHaveProperty('0.weatherData.temperature', expect.stringMatching(/^10\s*°C$/u));

    app
      .getComponent<ComponentPublicInstance>({ name: 'WeatherSettings' })
      .vm.$emit('update:measurementSystem', 'imperial');
    await flushPromises();

    expect(daily.props('days')).toHaveProperty('0.weatherData.temperature', expect.stringMatching(/^32\s*°F$/u));
    expect(hourly.props('hours')).toHaveProperty('0.weatherData.temperature', expect.stringMatching(/^50\s*°F$/u));
    expect(app.getComponent(PrimaryWeatherCard).props('measurementSystem')).toBe('imperial');
    expect(app.getComponent(ForecastChart).props('measurementSystem')).toBe('imperial');
    expect(getForecast).toHaveBeenCalledExactlyOnceWith(london);
  });
});
