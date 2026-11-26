import { WeatherIconCode } from '@/types/weather';

import type { Icons } from '@/types/icons';
import type { ResponsiveImage } from '@/types/images';
import type { DayPeriod, WeatherCondition, WeatherType } from '@/types/weather';

const illustrations = import.meta.glob<ResponsiveImage>('/src/assets/images/weather/*.png', {
  eager: true,
  import: 'default',
  query: '?responsive',
});

const ILLUSTRATION_NAMES: Record<WeatherType, string> = {
  Thunderstorm: 'thunderstorm',
  Drizzle: 'drizzle',
  Rain: 'rain',
  Snow: 'snow',
  Mist: 'mist',
  Smoke: 'smoke',
  Haze: 'daze',
  Dust: 'dust',
  Fog: 'fog',
  Sand: 'sand',
  Ash: 'ash',
  Squall: 'squall',
  Tornado: 'tornado',
  Clear: 'clear',
  Clouds: 'clouds',
};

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

const WEATHER_ICONS = {
  [WeatherIconCode.ClearSkyDay]: 'weather-clear-sky',
  [WeatherIconCode.ClearSkyNight]: 'weather-clear-sky',
  [WeatherIconCode.FewCloudsDay]: 'weather-few-clouds',
  [WeatherIconCode.FewCloudsNight]: 'weather-few-clouds',
  [WeatherIconCode.ScatteredCloudsDay]: 'weather-scattered-clouds',
  [WeatherIconCode.ScatteredCloudsNight]: 'weather-scattered-clouds',
  [WeatherIconCode.BrokenCloudsDay]: 'weather-broken-clouds',
  [WeatherIconCode.BrokenCloudsNight]: 'weather-broken-clouds',
  [WeatherIconCode.ShowerRainDay]: 'weather-shower-rain',
  [WeatherIconCode.ShowerRainNight]: 'weather-shower-rain',
  [WeatherIconCode.RainDay]: 'weather-rain',
  [WeatherIconCode.RainNight]: 'weather-rain',
  [WeatherIconCode.ThunderstormDay]: 'weather-thunderstorm',
  [WeatherIconCode.ThunderstormNight]: 'weather-thunderstorm',
  [WeatherIconCode.SnowDay]: 'weather-snow',
  [WeatherIconCode.SnowNight]: 'weather-snow',
  [WeatherIconCode.MistDay]: 'weather-mist',
  [WeatherIconCode.MistNight]: 'weather-mist',
} satisfies Record<WeatherIconCode, Icons>;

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
