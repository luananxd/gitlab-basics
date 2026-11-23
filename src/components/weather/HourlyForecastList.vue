<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import HourCard from '@components/weather/HourCard.vue';

import type { WeatherCondition } from '@/types/weather';

type Props = {
  hours: {
    date: Date;
    weatherData: {
      condition: WeatherCondition;
      temperature: string;
      precipitationProbability: string;
    };
  }[];
};

const props = defineProps<Props>();

const { t } = useI18n();
</script>

<template>
  <div class="hourly-forecast-list" role="region" :aria-label="t('weather.hourlyForecast')" tabindex="0">
    <ul class="hourly-forecast-list__hours">
      <li v-for="hour in props.hours" :key="hour.date.getTime()" class="hourly-forecast-list__hour">
        <HourCard :date="hour.date" :weather-data="hour.weatherData" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.hourly-forecast-list {
  display: none;
  flex: none;
  min-inline-size: 0;
  overflow-x: auto;
  /* Сохраняем тени внутри скролла, не увеличивая отступы между блоками. */
  padding-block: var(--space-4);
  margin-block: calc(-1 * var(--space-4));
  border-radius: var(--rounding-base);
}

.hourly-forecast-list:focus-visible {
  outline: 2px solid var(--color-primary-100);
  outline-offset: var(--space-4);
}

.hourly-forecast-list__hours {
  display: flex;
  align-items: stretch;
  gap: var(--space-12);
  margin: 0;
  padding: 0 var(--space-12);
  list-style: none;
}

.hourly-forecast-list__hour {
  display: flex;
  flex: 1 0 4rem;
}

.hourly-forecast-list__hour > * {
  flex: 1;
}

@container hourly-forecast (width > 780px) {
  .hourly-forecast-list {
    display: block;
  }
}
</style>
