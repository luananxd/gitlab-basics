import type { WEATHER_CONDITION_TO_ID, WEATHER_ICONS, WEATHER_TYPES } from '@/constants/weather';

export type WeatherType = (typeof WEATHER_TYPES)[number];
type WeatherConditionId = (typeof WEATHER_CONDITION_TO_ID)[keyof typeof WEATHER_CONDITION_TO_ID];
type WeatherIconCode = keyof typeof WEATHER_ICONS;

export type DayPeriod = 'day' | 'night';

/** The first entry of OpenWeather weather[] is the primary condition. */
export interface WeatherCondition {
  id: WeatherConditionId;
  main: WeatherType;
  icon: WeatherIconCode;
}

export type WeatherReadings = {
  condition: WeatherCondition;
  period: DayPeriod;
  temperature: number;
  feelsLike: number;
  windSpeed: number;
  humidity: number;
  visibility?: number;
  pressure: number;
};

export type DailyForecast = {
  date: Date;
  utcOffset: number;
  weatherData: {
    period: DayPeriod;
    condition: WeatherCondition;
    temperature: string;
  };
};

export type WeatherForecastPeriod = {
  date: Date;
  readings: WeatherReadings;
  precipitationProbability: number;
  interval?: {
    endDate: Date;
    averageTemperature: number;
    precipitationMm: number;
  };
};

/** Three-hour period: date is the first hour and endDate is the last labeled hour (for example, 00–02). */
export type HourlyForecast = {
  date: Date;
  utcOffset: number;
  endDate: Date;
  weatherData: {
    period: DayPeriod;
    condition: WeatherCondition;
    temperature: string;
    precipitationProbability: string;
  };
};

type WeatherResponse = {
  weather: [WeatherCondition, ...WeatherCondition[]];
  main: {
    temp: number;
    feels_like: number;
    pressure: number;
    humidity: number;
  };
  wind: { speed: number };
  visibility?: number;
};

type SunTimesResponse = { sunrise?: number; sunset?: number };
export type CurrentWeatherResponse = WeatherResponse & { sys?: SunTimesResponse };

export type ForecastResponse = {
  city: { timezone: number } & SunTimesResponse;
  list: (WeatherResponse & {
    dt: number;
    pop: number;
    rain?: { '3h': number };
    snow?: { '3h': number };
  })[];
};
