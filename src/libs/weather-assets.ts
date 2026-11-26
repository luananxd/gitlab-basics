import { WeatherIconCode } from '@/types/weather';

import type { Icons } from '@/types/icons';
import type { ResponsiveImage } from '@/types/images';
import type { DayPeriod, WeatherCondition, WeatherType } from '@/types/weather';

const illustrations = import.meta.glob<ResponsiveImage>('/src/assets/images/weather/*.png', {
  eager: true,
  import: 'default',
  query: '?responsive',
});

const ILLUSTRATION_NAMES: Record<WeatherType, Record<DayPeriod, string>> = {
  Thunderstorm: { day: 'day-thunderstorm', night: 'night-thunderstorm' },
  Drizzle: { day: 'day-drizzle', night: 'night-drizzle' },
  Rain: { day: 'day-rain', night: 'night-rain' },
  Snow: { day: 'day-snow', night: 'night-snow' },
  Mist: { day: 'day-mist', night: 'night-mist' },
  Smoke: { day: 'day-smoke', night: 'night-smoke' },
  Haze: { day: 'day-daze', night: 'night-daze' },
  Dust: { day: 'day-dust', night: 'night-dust' },
  Fog: { day: 'day-fog', night: 'night-fog' },
  Sand: { day: 'day-sand', night: 'night-sand' },
  Ash: { day: 'day-ash', night: 'night-ash' },
  Squall: { day: 'day-squall', night: 'night-squall' },
  Tornado: { day: 'day-tornado', night: 'night-tornado' },
  Clear: { day: 'day-clear', night: 'night-clear' },
  Clouds: { day: 'day-clouds', night: 'night-clouds' },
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
  const name = ILLUSTRATION_NAMES[weatherType][period];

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
