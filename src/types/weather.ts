/** OpenWeather weather[].main values: https://openweathermap.org/api/weather-conditions */
export type WeatherType =
  | 'Thunderstorm'
  | 'Drizzle'
  | 'Rain'
  | 'Snow'
  | 'Mist'
  | 'Smoke'
  | 'Haze'
  | 'Dust'
  | 'Fog'
  | 'Sand'
  | 'Ash'
  | 'Squall'
  | 'Tornado'
  | 'Clear'
  | 'Clouds';

export type WeatherConditionId =
  | 200
  | 201
  | 202
  | 210
  | 211
  | 212
  | 221
  | 230
  | 231
  | 232
  | 300
  | 301
  | 302
  | 310
  | 311
  | 312
  | 313
  | 314
  | 321
  | 500
  | 501
  | 502
  | 503
  | 504
  | 511
  | 520
  | 521
  | 522
  | 531
  | 600
  | 601
  | 602
  | 611
  | 612
  | 613
  | 615
  | 616
  | 620
  | 621
  | 622
  | 701
  | 711
  | 721
  | 731
  | 741
  | 751
  | 761
  | 762
  | 771
  | 781
  | 800
  | 801
  | 802
  | 803
  | 804;

export type WeatherIconCode = `${'01' | '02' | '03' | '04' | '09' | '10' | '11' | '13' | '50'}${'d' | 'n'}`;

/** The first entry of OpenWeather weather[] is the primary condition. */
export interface WeatherCondition {
  id: WeatherConditionId;
  main: WeatherType;
  description: string;
  icon: WeatherIconCode;
}

export type DailyForecast = {
  date: Date;
  weatherData: {
    condition: WeatherCondition;
    temperature: string;
  };
};

export type HourlyForecast = {
  date: Date;
  weatherData: {
    condition: WeatherCondition;
    temperature: string;
    precipitationProbability: string;
  };
};
