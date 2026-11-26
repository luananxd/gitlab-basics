<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import MainLayout from '@components/layouts/MainLayout.vue';
import BaseCard from '@components/shared/BaseCard.vue';
import DailyForecastList from '@components/weather/DailyForecastList.vue';
import HourlyForecastList from '@components/weather/HourlyForecastList.vue';
import PrimaryWeatherCard from '@components/weather/PrimaryWeatherCard.vue';
import WeatherSettings from '@components/weather/WeatherSettings.vue';

import { MEASUREMENT_SYSTEMS } from '@/constants/units';
import { useMeasurementSystem } from '@/hooks/useMeasurementSystem';
import {
  fahrenheitToKelvin,
  formatNumber,
  formatPercentage,
  formatUnit,
  kelvinToCelsius,
  kelvinToFahrenheit,
  metersPerSecondToMilesPerHour,
  metersToKilometers,
  metersToMiles,
} from '@/libs/units';
import { WeatherConditionId, WeatherIconCode } from '@/types/weather';

import type { DailyForecast, DayPeriod, HourlyForecast, WeatherCondition } from '@/types/weather';

const { t, locale } = useI18n();
const { measurementSystem, changeMeasurementSystem } = useMeasurementSystem();

const date = new Date();
const selectedDate = ref(date);
const location = ref('new-york');

// Demonstration values use OpenWeather's standard units (K, m/s, m, hPa).
const baseWeather = {
  temperature: 306.48333333333335,
  feelsLike: 309.2611111111111,
  windSpeed: 1.385824,
  humidity: 91,
  visibility: 10_000,
  pressure: 996,
  uvIndex: 0,
  dewPoint: 309.2611111111111,
};

// Five demo days, each with eight three-hour forecast periods.
const forecastDays = [92, 97, 112, 87, 103].map((temperature, index) => {
  const day = new Date(date);
  day.setDate(day.getDate() + index);
  const kelvin = fahrenheitToKelvin(temperature);

  return {
    date: day,
    weather: {
      ...baseWeather,
      temperature: kelvin,
      feelsLike: kelvin + (baseWeather.feelsLike - baseWeather.temperature),
      dewPoint: Math.min(kelvin, baseWeather.dewPoint),
    },
    hourlyTemperatures: Array.from(
      { length: 8 },
      (_, index) => kelvin + 3 * Math.sin(((index * 3 - 8) * Math.PI) / 12),
    ),
  };
});

const units = computed(() => MEASUREMENT_SYSTEMS[measurementSystem.value]);
const convertKelvinTemperature = computed(() =>
  measurementSystem.value === 'imperial' ? kelvinToFahrenheit : kelvinToCelsius,
);
const selectedForecast = computed(
  () => forecastDays.find((day) => day.date.getTime() === selectedDate.value.getTime()) ?? forecastDays[0],
);

const dailyWeather = computed<DailyForecast[]>(() =>
  forecastDays.map((day) => ({
    date: day.date,
    weatherData: {
      period: 'day',
      condition: {
        id: WeatherConditionId.HeavyIntensityRain,
        main: 'Rain',
        description: t('weather.conditions.Rain'),
        icon: WeatherIconCode.RainDay,
      },
      temperature: formatUnit({
        value: convertKelvinTemperature.value(day.weather.temperature),
        unit: units.value.temperature,
        language: locale.value,
        fractionDigits: 0,
      }),
    },
  })),
);

const weatherData = computed(() => {
  const weather = selectedForecast.value.weather;
  const language = locale.value;
  const temperatureUnit = units.value.temperature;
  const speedUnit = units.value.windSpeed;
  const distanceUnit = units.value.distance;
  const period: DayPeriod = 'night';

  return {
    period,
    condition: {
      id: WeatherConditionId.HeavyIntensityRain,
      main: 'Rain',
      description: t('weather.conditions.Rain'),
      icon: WeatherIconCode.RainNight,
    } satisfies WeatherCondition,
    temperature: formatUnit({
      value: convertKelvinTemperature.value(weather.temperature),
      unit: temperatureUnit,
      language,
      fractionDigits: 0,
    }),
    feelsLike: formatUnit({
      value: convertKelvinTemperature.value(weather.feelsLike),
      unit: temperatureUnit,
      language,
      fractionDigits: 0,
    }),
    windSpeed: formatUnit({
      value:
        measurementSystem.value === 'imperial' ? metersPerSecondToMilesPerHour(weather.windSpeed) : weather.windSpeed,
      unit: speedUnit,
      language,
      fractionDigits: 1,
    }),
    humidity: formatPercentage(weather.humidity, language),
    visibility: formatUnit({
      value:
        measurementSystem.value === 'imperial'
          ? metersToMiles(weather.visibility)
          : metersToKilometers(weather.visibility),
      unit: distanceUnit,
      language,
      fractionDigits: 0,
    }),
    pressure: `${formatNumber({ value: weather.pressure, language, fractionDigits: 0 })} ${t('units.hectopascal')}`,
    uvIndex: `${formatNumber({ value: weather.uvIndex, language, fractionDigits: 0 })} ${t('units.uv')}`,
    dewPoint: formatUnit({
      value: convertKelvinTemperature.value(weather.dewPoint),
      unit: temperatureUnit,
      language,
      fractionDigits: 0,
    }),
  };
});

const hourlyWeather = computed<HourlyForecast[]>(() => {
  return selectedForecast.value.hourlyTemperatures.map((temperature, index) => {
    const hour = new Date(selectedForecast.value.date);
    const startHour = index * 3;
    hour.setHours(startHour, 0, 0, 0);
    const endDate = new Date(hour);
    endDate.setHours(startHour + 2);
    const isDay = startHour >= 6 && startHour < 18;

    const condition: WeatherCondition =
      startHour < 8
        ? {
            id: WeatherConditionId.HeavyIntensityRain,
            main: 'Rain',
            description: t('weather.conditions.Rain'),
            icon: isDay ? WeatherIconCode.RainDay : WeatherIconCode.RainNight,
          }
        : startHour < 16
          ? {
              id: WeatherConditionId.BrokenClouds,
              main: 'Clouds',
              description: t('weather.conditions.Clouds'),
              icon: isDay ? WeatherIconCode.BrokenCloudsDay : WeatherIconCode.BrokenCloudsNight,
            }
          : {
              id: WeatherConditionId.ClearSky,
              main: 'Clear',
              description: t('weather.conditions.Clear'),
              icon: isDay ? WeatherIconCode.ClearSkyDay : WeatherIconCode.ClearSkyNight,
            };

    return {
      date: hour,
      endDate,
      weatherData: {
        period: isDay ? 'day' : 'night',
        condition,
        temperature: formatUnit({
          value: convertKelvinTemperature.value(temperature),
          unit: units.value.temperature,
          language: locale.value,
          fractionDigits: 0,
        }),
        precipitationProbability: formatPercentage(100, locale.value),
      },
    };
  });
});
</script>

<template>
  <MainLayout>
    <DailyForecastList v-model="selectedDate" :days="dailyWeather" />
    <div class="weather-dashboard">
      <PrimaryWeatherCard :weather-data="weatherData" :date="selectedForecast.date" />
      <div class="hourly-forecast-cnt">
        <BaseCard class="hourly-forecast" :title="t('weather.hourlyForecast')">
          <div class="hourly-forecast__chart">
            <span class="hourly-forecast__placeholder text text--secondary">
              {{ t('weather.chartPlaceholder') }}
            </span>
          </div>
          <HourlyForecastList :hours="hourlyWeather" />
        </BaseCard>
      </div>
    </div>
    <WeatherSettings
      v-model:location="location"
      :measurement-system="measurementSystem"
      @update:measurement-system="changeMeasurementSystem"
    />
  </MainLayout>
</template>

<style scoped>
.weather-dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-32);
}

.hourly-forecast-cnt {
  container-name: hourly-forecast;
  container-type: inline-size;
  align-self: stretch;
  min-inline-size: 0;
}

.hourly-forecast {
  block-size: 100%;
  min-block-size: 36.125rem;
}

.hourly-forecast__chart {
  display: grid;
  flex: 1 1 0;
  place-items: center;
  min-inline-size: 0;
  min-block-size: 15rem;
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-secondary-100);
  background-image:
    linear-gradient(var(--color-surface-main-100) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-surface-main-100) 1px, transparent 1px);
  background-size: var(--space-32) var(--space-32);
}

.hourly-forecast__placeholder {
  padding: var(--space-8) var(--space-12);
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-main-100);
  color: var(--color-text-secondary-100);
  text-align: center;
}

@media (--desktop) {
  .weather-dashboard {
    grid-template-columns: 30rem minmax(0, 1fr);
  }
}

@media (--mobile) {
  .weather-dashboard {
    gap: var(--space-20);
  }

  .hourly-forecast {
    min-block-size: 19.5rem;
  }
}
</style>
