<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import MainLayout from '@components/layouts/MainLayout.vue';
import BaseCard from '@components/shared/BaseCard.vue';
import DailyForecastList from '@components/weather/DailyForecastList.vue';
import HourlyForecastList from '@components/weather/HourlyForecastList.vue';
import PrimaryWeatherCard from '@components/weather/PrimaryWeatherCard.vue';
import WeatherSettings from '@components/weather/WeatherSettings.vue';

import {
  convertDistance,
  convertSpeed,
  convertTemperature,
  formatNumber,
  formatPercentage,
  formatUnit,
  MEASUREMENT_SYSTEMS,
} from '@/libs/units';

import type { MeasurementSystem } from '@/libs/units';
import type { DailyForecast, WeatherCondition } from '@/types/weather';

const { t, locale } = useI18n();
const date = new Date();
const selectedDate = ref(date);
const measurementSystem = ref<MeasurementSystem>('imperial');
const location = ref('new-york');
const units = computed(() => MEASUREMENT_SYSTEMS[measurementSystem.value]);

// Demonstration values use OpenWeather's standard units (K, m/s, m, hPa).
const weather = {
  temperature: 306.48333333333335,
  feelsLike: 309.2611111111111,
  windSpeed: 1.385824,
  humidity: 91,
  visibility: 10_000,
  pressure: 996,
  uvIndex: 0,
  dewPoint: 309.2611111111111,
};

const dailyWeather = computed<DailyForecast[]>(() => {
  const temperatures = [92, 97, 112, 87, 103, 97, 98];

  return temperatures.map((temperature, index) => {
    const day = new Date(date);
    day.setDate(day.getDate() + index);

    return {
      date: day,
      weatherData: {
        condition: {
          id: 502,
          main: 'Rain',
          description: t('weather.conditions.heavyRain'),
          icon: '10d',
        },
        temperature: formatUnit(
          convertTemperature(temperature, 'fahrenheit', units.value.temperature),
          units.value.temperature,
          locale.value,
          0,
        ),
      },
    };
  });
});

const weatherData = computed(() => {
  const language = locale.value;
  const temperatureUnit = units.value.temperature;
  const speedUnit = units.value.windSpeed;
  const distanceUnit = units.value.distance;

  return {
    condition: {
      id: 502,
      main: 'Rain',
      description: t('weather.conditions.heavyRain'),
      icon: '10n',
    } satisfies WeatherCondition,
    temperature: formatUnit(
      convertTemperature(weather.temperature, 'kelvin', temperatureUnit),
      temperatureUnit,
      language,
      0,
    ),
    feelsLike: formatUnit(
      convertTemperature(weather.feelsLike, 'kelvin', temperatureUnit),
      temperatureUnit,
      language,
      0,
    ),
    windSpeed: formatUnit(convertSpeed(weather.windSpeed, 'meter-per-second', speedUnit), speedUnit, language, 1),
    humidity: formatPercentage(weather.humidity, language),
    visibility: formatUnit(convertDistance(weather.visibility, 'meter', distanceUnit), distanceUnit, language, 0),
    pressure: `${formatNumber(weather.pressure, language, 0)} ${t('units.hectopascal')}`,
    uvIndex: `${formatNumber(weather.uvIndex, language, 0)} ${t('units.uv')}`,
    dewPoint: formatUnit(convertTemperature(weather.dewPoint, 'kelvin', temperatureUnit), temperatureUnit, language, 0),
  };
});

const hourlyWeather = computed(() => {
  const temperatures = [92, 92, 112, 97, 92, 98, 92, 92];

  return temperatures.map((temperature, index) => {
    const hour = new Date(date);
    hour.setHours(11 + index, 0, 0, 0);

    const condition: WeatherCondition =
      index < 2
        ? { id: 502, main: 'Rain', description: t('weather.conditions.heavyRain'), icon: '10d' }
        : index < 4
          ? { id: 803, main: 'Clouds', description: t('weather.conditions.cloudy'), icon: '04d' }
          : { id: 800, main: 'Clear', description: t('weather.conditions.clear'), icon: '01d' };

    return {
      date: hour,
      weatherData: {
        condition,
        temperature: formatUnit(
          convertTemperature(temperature, 'fahrenheit', units.value.temperature),
          units.value.temperature,
          locale.value,
          0,
        ),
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
      <PrimaryWeatherCard :weather-data="weatherData" :date="date" />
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
    <WeatherSettings v-model:measurement-system="measurementSystem" v-model:location="location" />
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
