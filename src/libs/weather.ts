import type { Icons } from '@/types/icons';
import type { WeatherCondition, WeatherType } from '@/types/weather';

const illustrations = import.meta.glob<string>('/src/assets/images/weather/*-*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

const ILLUSTRATION_NAMES: Partial<Record<WeatherType, { day: string; night: string }>> = {
  Clear: { day: 'day-clear', night: 'day-night' },
  Clouds: { day: 'day-cloud', night: 'night-cloud' },
  Rain: { day: 'day-rain', night: 'night-rain' },
  Drizzle: { day: 'day-drizzle', night: 'night-drizzle' },
  Snow: { day: 'day-snow', night: 'night-snow' },
  Thunderstorm: { day: 'day-thunderstorm', night: 'night-thunderstorm' },
  Fog: { day: 'day-fog', night: 'night-fog' },
};

/**
 * Выбирает локальное изображение по группе погоды и суффиксу d/n кода иконки OpenWeather.
 * Явно сопоставляет погодные группы с файлами; day-night содержит ясное ночное небо.
 *
 * @param condition Основное погодное состояние OpenWeather.
 * @returns Резервный URL и набор JPEG шириной 480, 960 и 1200 px; undefined для отсутствующих групп.
 */
export function getWeatherIllustration(condition: WeatherCondition): { src: string; srcset: string } | undefined {
  const period = condition.icon.endsWith('d') ? 'day' : 'night';
  const name = ILLUSTRATION_NAMES[condition.main]?.[period];

  if (!name) return;

  const src = illustrations[`/src/assets/images/weather/${name}-480.jpg`];
  if (!src) return;

  const srcset = [480, 960, 1200]
    .map((width) => `${illustrations[`/src/assets/images/weather/${name}-${String(width)}.jpg`]} ${String(width)}w`)
    .join(', ');

  return { src, srcset };
}

/**
 * Сопоставляет состояние OpenWeather с доступной иконкой проекта.
 * Отдельно учитывает ледяной дождь (511) и смешанные осадки; для атмосферных явлений
 * без отдельной иконки использует cloud.
 *
 * @param condition Основное погодное состояние OpenWeather.
 * @returns Имя иконки для BaseIcon.
 */
export function getWeatherIcon(condition: WeatherCondition): Icons {
  if (condition.id === 511) return 'snowflake';
  if ([611, 612, 613, 615, 616].includes(condition.id)) return 'weather-mixed';

  switch (condition.main) {
    case 'Thunderstorm':
    case 'Drizzle':
    case 'Rain':
      return 'weather-rainy';
    case 'Snow':
      return 'snowflake';
    case 'Clear':
      return 'sun';
    case 'Clouds':
      return 'weather-cloudy';
    case 'Squall':
    case 'Tornado':
      return 'wind';
    default:
      return 'cloud';
  }
}
