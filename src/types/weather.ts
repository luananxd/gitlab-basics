/** OpenWeather weather[].main values: https://openweathermap.org/api/weather-conditions */
export const WEATHER_TYPES = [
  'Thunderstorm',
  'Drizzle',
  'Rain',
  'Snow',
  'Mist',
  'Smoke',
  'Haze',
  'Dust',
  'Fog',
  'Sand',
  'Ash',
  'Squall',
  'Tornado',
  'Clear',
  'Clouds',
] as const;

export type WeatherType = (typeof WEATHER_TYPES)[number];

/** OpenWeather condition codes: https://openweathermap.org/api/weather-conditions */
export const WeatherConditionId = {
  ThunderstormWithLightRain: 200,
  ThunderstormWithRain: 201,
  ThunderstormWithHeavyRain: 202,
  LightThunderstorm: 210,
  Thunderstorm: 211,
  HeavyThunderstorm: 212,
  RaggedThunderstorm: 221,
  ThunderstormWithLightDrizzle: 230,
  ThunderstormWithDrizzle: 231,
  ThunderstormWithHeavyDrizzle: 232,
  LightIntensityDrizzle: 300,
  Drizzle: 301,
  HeavyIntensityDrizzle: 302,
  LightIntensityDrizzleRain: 310,
  DrizzleRain: 311,
  HeavyIntensityDrizzleRain: 312,
  ShowerRainAndDrizzle: 313,
  HeavyShowerRainAndDrizzle: 314,
  ShowerDrizzle: 321,
  LightRain: 500,
  ModerateRain: 501,
  HeavyIntensityRain: 502,
  VeryHeavyRain: 503,
  ExtremeRain: 504,
  FreezingRain: 511,
  LightIntensityShowerRain: 520,
  ShowerRain: 521,
  HeavyIntensityShowerRain: 522,
  RaggedShowerRain: 531,
  LightSnow: 600,
  Snow: 601,
  HeavySnow: 602,
  Sleet: 611,
  LightShowerSleet: 612,
  ShowerSleet: 613,
  LightRainAndSnow: 615,
  RainAndSnow: 616,
  LightShowerSnow: 620,
  ShowerSnow: 621,
  HeavyShowerSnow: 622,
  Mist: 701,
  Smoke: 711,
  Haze: 721,
  SandDustWhirls: 731,
  Fog: 741,
  Sand: 751,
  Dust: 761,
  VolcanicAsh: 762,
  Squalls: 771,
  Tornado: 781,
  ClearSky: 800,
  FewClouds: 801,
  ScatteredClouds: 802,
  BrokenClouds: 803,
  OvercastClouds: 804,
} as const;

export type WeatherConditionId = (typeof WeatherConditionId)[keyof typeof WeatherConditionId];

/** OpenWeather icon codes: https://openweathermap.org/api/weather-conditions */
export const WeatherIconCode = {
  ClearSkyDay: '01d',
  ClearSkyNight: '01n',
  FewCloudsDay: '02d',
  FewCloudsNight: '02n',
  ScatteredCloudsDay: '03d',
  ScatteredCloudsNight: '03n',
  BrokenCloudsDay: '04d',
  BrokenCloudsNight: '04n',
  ShowerRainDay: '09d',
  ShowerRainNight: '09n',
  RainDay: '10d',
  RainNight: '10n',
  ThunderstormDay: '11d',
  ThunderstormNight: '11n',
  SnowDay: '13d',
  SnowNight: '13n',
  MistDay: '50d',
  MistNight: '50n',
} as const;

export type WeatherIconCode = (typeof WeatherIconCode)[keyof typeof WeatherIconCode];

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
