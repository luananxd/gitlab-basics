import { ILLUSTRATION_NAMES, WEATHER_ICONS } from '@/constants/weather';

import type { Icons } from '@/types/icons';
import type { ResponsiveImage } from '@/types/images';
import type { DayPeriod, WeatherCondition, WeatherType } from '@/types/weather';

const illustrations = import.meta.glob<ResponsiveImage>('/src/assets/images/weather/*.png', {
  eager: true,
  import: 'default',
  query: '?responsive',
});

/**
 * Selects responsive image sources by weather group and explicit day or night period.
 * If the group or time of day has no image, the card keeps its background.
 *
 * @param weatherType Primary weather group.
 * @param period Day or night for the forecast.
 * @returns AVIF, WebP, and JPEG sources, or undefined if no matching image is available.
 */
export function getWeatherIllustration(weatherType: WeatherType, period: DayPeriod): ResponsiveImage | undefined {
  const name = `${period}-${ILLUSTRATION_NAMES[weatherType]}`;

  return illustrations[`/src/assets/images/weather/${name}.png`];
}

/**
 * Maps an OpenWeather icon code to a project SVG.
 * Day and night codes share the same drawing for their weather category.
 *
 * @param condition Primary OpenWeather condition.
 * @returns Icon name accepted by BaseIcon.
 */
export function getWeatherIcon(condition: WeatherCondition): Icons {
  return WEATHER_ICONS[condition.icon];
}
