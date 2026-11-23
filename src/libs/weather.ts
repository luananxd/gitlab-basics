import type { Icons } from '@/types/icons';
import type { WeatherCondition } from '@/types/weather';

const illustrations = import.meta.glob<string>('/src/assets/images/weather/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

/**
 * Выбирает локальное изображение по группе погоды и суффиксу d/n кода иконки OpenWeather.
 * Использует файлы day-{тип}.png или night-{тип}.png из assets/images/weather;
 * группа Clear соответствует имени sun, остальные группы переводятся в нижний регистр.
 *
 * @param condition Основное погодное состояние OpenWeather.
 * @returns URL изображения, включённого Vite в сборку, либо undefined, если файла пока нет.
 */
export function getWeatherIllustration(condition: WeatherCondition): string | undefined {
  const period = condition.icon.endsWith('d') ? 'day' : 'night';
  const type = condition.main === 'Clear' ? 'sun' : condition.main.toLowerCase();

  return illustrations[`/src/assets/images/weather/${period}-${type}.png`];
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
