import { describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';

import { useWeatherAssets } from '@/hooks/useWeatherAssets';

import type { ResponsiveImage } from '@/types/images';
import type { DayPeriod, WeatherCondition } from '@/types/weather';

function image(src: string): ResponsiveImage {
  return { sources: { jpeg: src }, img: { src, w: 480, h: 240 } };
}

const rainImages = { day: image('day-rain.jpg'), night: image('night-rain.jpg') };

vi.mock(import('@/libs/weather-assets'), () => ({
  getWeatherIllustration(weather, period) {
    if (weather === 'Rain') return rainImages[period];
    if (weather === 'Snow' && period === 'night') return undefined;
    throw new Error(`Unexpected illustration: ${weather}/${period}`);
  },
  getWeatherIcon({ icon }) {
    if (icon === '10d' || icon === '10n') return 'weather-rain';
    if (icon === '13n') return 'weather-snow';
    throw new Error(`Unexpected icon: ${icon}`);
  },
}));

type Weather = { condition: WeatherCondition; period: DayPeriod };

describe('useWeatherAssets', () => {
  it('switches to the nighttime rain illustration and keeps the rain icon when only the period changes', () => {
    const weather = reactive<Weather>({ condition: { id: 501, main: 'Rain', icon: '10d' }, period: 'day' });
    const { illustration, weatherIcon } = useWeatherAssets(() => weather);
    expect(illustration.value).toBe(rainImages.day);
    expect(weatherIcon.value).toBe('weather-rain');

    weather.period = 'night';

    expect(illustration.value).toBe(rainImages.night);
    expect(weatherIcon.value).toBe('weather-rain');
  });

  it('clears the rain illustration and selects the snow icon when nighttime rain changes to snow', () => {
    const weather = reactive<Weather>({ condition: { id: 501, main: 'Rain', icon: '10n' }, period: 'night' });
    const { illustration, weatherIcon } = useWeatherAssets(() => weather);
    expect(illustration.value).toBe(rainImages.night);
    expect(weatherIcon.value).toBe('weather-rain');

    weather.condition = { id: 601, main: 'Snow', icon: '13n' };

    expect(illustration.value).toBeUndefined();
    expect(weatherIcon.value).toBe('weather-snow');
  });
});
