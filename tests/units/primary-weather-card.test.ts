// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PrimaryWeatherCard from '@components/weather/PrimaryWeatherCard.vue';

import { i18n } from '@/hooks/useLanguage';

function mountCard(overrides: Partial<InstanceType<typeof PrimaryWeatherCard>['$props']> = {}) {
  const card = mount(PrimaryWeatherCard, {
    props: {
      period: 'day',
      condition: { id: 800, main: 'Clear', icon: '01d' },
      temperature: 273.15,
      feelsLike: 283.15,
      windSpeed: 3,
      humidity: 0,
      visibility: NaN,
      pressure: 1015,
      measurementSystem: 'international',
      date: new Date('2025-01-01T00:00Z'),
      utcOffset: 0,
      ...overrides,
    },
    global: { plugins: [i18n], stubs: { BaseImage: { template: '<img alt="" />' } } },
  });

  function stats() {
    return Object.fromEntries(card.findAll('dl > div').map((row) => [row.get('dt').text(), row.get('dd').text()]));
  }

  return { card, stats };
}

enableAutoUnmount(afterEach);

describe('PrimaryWeatherCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2025-01-01T08:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows sunrise and sunset in city time with a dash for the missing event', async () => {
    const { card, stats } = mountCard({ utcOffset: 2 * 3600, sunrise: new Date('2025-01-01T05:00Z') });
    expect(stats()).toMatchObject({ Sunrise: '7AM', Sunset: '—' });

    await card.setProps({ sunrise: undefined, sunset: new Date('2025-01-01T16:00Z') });
    expect(stats()).toMatchObject({ Sunrise: '—', Sunset: '6PM' });
  });

  it('updates both temperatures from Celsius to Fahrenheit while preserving missing visibility and zero humidity', async () => {
    const { card, stats } = mountCard();
    const temperature = card.get('.primary-weather-card__temperature');
    const feelsLike = card.get('.primary-weather-card__feels-like');

    expect(temperature.text()).toMatch(/^0\s*°C$/u);
    expect(feelsLike.text()).toMatch(/^Feels like 10\s*°C$/u);
    expect(stats()).toMatchObject({ Visibility: '—', Humidity: '0%' });

    await card.setProps({ measurementSystem: 'imperial' });
    expect(temperature.text()).toMatch(/^32\s*°F$/u);
    expect(feelsLike.text()).toMatch(/^Feels like 50\s*°F$/u);
    expect(stats()).toMatchObject({ Visibility: '—', Humidity: '0%' });
  });
});
