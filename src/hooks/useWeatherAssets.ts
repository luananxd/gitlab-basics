import { computed } from 'vue';

import { getWeatherIcon, getWeatherIllustration } from '@/libs/weather-assets';

import type { DayPeriod, WeatherCondition } from '@/types/weather';

/** Derives the icon and illustration reactively from the current weather condition and explicit day or night period. */
export function useWeatherAssets(weather: () => { condition: WeatherCondition; period: DayPeriod }) {
  const illustration = computed(() => getWeatherIllustration(weather().condition.main, weather().period));
  const weatherIcon = computed(() => getWeatherIcon(weather().condition));

  return { illustration, weatherIcon };
}
