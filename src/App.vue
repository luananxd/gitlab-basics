<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';

import MainLayout from '@components/layouts/MainLayout.vue';
import BaseCard from '@components/shared/BaseCard.vue';
import DailyForecastList from '@components/weather/DailyForecastList.vue';
import ForecastSkeleton from '@components/weather/ForecastSkeleton.vue';
import HourlyForecastList from '@components/weather/HourlyForecastList.vue';
import PrimaryWeatherCard from '@components/weather/PrimaryWeatherCard.vue';
import WeatherSettings from '@components/weather/WeatherSettings.vue';

import { getCurrentCity } from '@/api/cities';
import { getForecast } from '@/api/weather';
import { useLanguage } from '@/hooks/useLanguage';
import { useMeasurementSystem } from '@/hooks/useMeasurementSystem';
import { formatPercentage, formatTemperature } from '@/libs/units';

import type { City } from '@/types/cities';
import type { DailyForecast, HourlyForecast } from '@/types/weather';

const { t } = useI18n();
const { locale } = useLanguage();
const { measurementSystem, changeMeasurementSystem } = useMeasurementSystem();

const location = shallowRef<City>();
const forecast = shallowRef<Awaited<ReturnType<typeof getForecast>> | null>();
const selectedDate = ref(new Date());

const selectedForecast = computed(() =>
  forecast.value?.days.find((day) => day.date.getTime() === selectedDate.value.getTime()),
);
const utcOffset = computed(() => forecast.value?.utcOffset ?? 0);

const dailyWeather = computed<DailyForecast[]>(() =>
  (forecast.value?.days ?? []).map(({ date, summary }) => ({
    date,
    utcOffset: utcOffset.value,
    weatherData: {
      period: summary.period,
      condition: summary.condition,
      temperature: formatTemperature(summary.temperature, measurementSystem.value, locale.value),
    },
  })),
);

const hourlyWeather = computed<HourlyForecast[]>(() =>
  (selectedForecast.value?.periods ?? []).map((period) => ({
    date: period.date,
    endDate: new Date(period.date.getTime() + 2 * 3_600_000),
    utcOffset: utcOffset.value,
    weatherData: {
      period: period.readings.period,
      condition: period.readings.condition,
      temperature: formatTemperature(period.readings.temperature, measurementSystem.value, locale.value),
      precipitationProbability: formatPercentage(period.precipitationProbability, locale.value),
    },
  })),
);

onMounted(async () => {
  const city = await getCurrentCity();
  location.value ??= city;
});

watchEffect(loadForecast);

function loadForecast() {
  const city = location.value;
  if (!city) return;

  forecast.value = undefined;
  getForecast(city)
    .then((result) => {
      if (location.value !== city) return;
      forecast.value = result;
      selectedDate.value = result.days[0].date;
    })
    .catch(() => {
      if (location.value === city) {
        forecast.value = null;
      }
    });
}
</script>

<template>
  <MainLayout>
    <span class="forecast-status" role="status">
      <template v-if="forecast === undefined">{{ t('weather.loading') }}</template>
      <template v-else-if="forecast === null">{{ t('weather.loadError') }}</template>
    </span>
    <div class="forecast" :aria-busy="forecast === undefined">
      <DailyForecastList v-model="selectedDate" :days="dailyWeather" />
      <div class="weather-dashboard">
        <PrimaryWeatherCard
          v-if="selectedForecast"
          :period="selectedForecast.summary.period"
          :condition="selectedForecast.summary.condition"
          :temperature="selectedForecast.summary.temperature"
          :feels-like="selectedForecast.summary.feelsLike"
          :wind-speed="selectedForecast.summary.windSpeed"
          :humidity="selectedForecast.summary.humidity"
          :visibility="selectedForecast.summary.visibility ?? Number.NaN"
          :pressure="selectedForecast.summary.pressure"
          :measurement-system="measurementSystem"
          :date="selectedForecast.date"
          :utc-offset="utcOffset"
        />
        <ForecastSkeleton v-else variant="overview" />
        <div class="hourly-forecast-cnt">
          <BaseCard class="hourly-forecast" :title="t('weather.hourlyForecast')">
            <template #action>
              <button v-if="forecast === null" class="forecast-retry" type="button" @click="loadForecast">
                {{ t('weather.retry') }}
              </button>
            </template>
            <ForecastSkeleton v-if="!forecast" variant="chart" />
            <p v-else-if="!hourlyWeather.length" class="text">{{ t('weather.noHourlyForecast') }}</p>
            <div v-else class="hourly-forecast__chart">
              <span class="hourly-forecast__placeholder text text--secondary">
                {{ t('weather.chartPlaceholder') }}
              </span>
            </div>
            <HourlyForecastList v-if="!forecast || hourlyWeather.length" :hours="hourlyWeather" />
          </BaseCard>
        </div>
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
.forecast {
  display: flex;
  flex-direction: column;
  gap: inherit;
  min-inline-size: 0;
}

.forecast[aria-busy='true'] {
  --skeleton-play-state: running;
}

.forecast-status {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.forecast-retry {
  border: 0;
  border-radius: var(--rounding-base);
  padding: var(--space-4) var(--space-8);
  background: transparent;
  color: var(--color-primary-100);
  font: inherit;
  cursor: pointer;
}

.forecast-retry:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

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
