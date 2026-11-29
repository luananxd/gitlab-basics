import { describe, expect, it, vi } from 'vitest';

import { getWeatherIcon, getWeatherIllustration } from '@/libs/weather-assets';

import type { ResponsiveImage } from '@/types/images';

const { dayRain, nightRain, dayHaze } = vi.hoisted(() => {
  function image(file: string): ResponsiveImage {
    return { sources: { jpeg: file }, img: { src: file, w: 480, h: 240 } };
  }

  return { dayRain: image('day-rain.jpg'), nightRain: image('night-rain.jpg'), dayHaze: image('day-daze.jpg') };
});

vi.mock('@/libs/weather-illustrations', () => ({
  illustrations: {
    '/src/assets/images/weather/day-rain.png': dayRain,
    '/src/assets/images/weather/night-rain.png': nightRain,
    '/src/assets/images/weather/day-daze.png': dayHaze,
  },
}));

describe('getWeatherIcon', () => {
  it.each([
    { id: 501, main: 'Rain', icon: '10d', expected: 'weather-rain' },
    { id: 501, main: 'Rain', icon: '10n', expected: 'weather-rain' },
    { id: 601, main: 'Snow', icon: '13n', expected: 'weather-snow' },
  ] as const)('maps the OpenWeather icon $icon to $expected', ({ id, main, icon, expected }) => {
    expect(getWeatherIcon({ id, main, icon })).toBe(expected);
  });
});

describe('getWeatherIllustration', () => {
  it.each([
    { weather: 'Rain', period: 'day', expected: dayRain },
    { weather: 'Rain', period: 'night', expected: nightRain },
    { weather: 'Haze', period: 'day', expected: dayHaze },
  ] as const)('returns the $period illustration for $weather', ({ weather, period, expected }) => {
    expect(getWeatherIllustration(weather, period)).toBe(expected);
  });

  it('returns undefined when the catalog has no nighttime snow illustration', () => {
    expect(getWeatherIllustration('Snow', 'night')).toBeUndefined();
  });
});
