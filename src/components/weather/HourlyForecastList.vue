<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import BaseScrollList from '@components/shared/BaseScrollList.vue';
import ForecastSkeleton from '@components/weather/ForecastSkeleton.vue';
import HourCard from '@components/weather/HourCard.vue';

import type { HourlyForecast } from '@/types/weather';

type Props = {
  hours: HourlyForecast[];
};

const props = defineProps<Props>();

const { t } = useI18n();
</script>

<template>
  <BaseScrollList :inert="!props.hours.length" class="hourly-forecast-list" :label="t('weather.hourlyForecast')">
    <ul class="hourly-forecast-list__hours">
      <template v-if="!props.hours.length">
        <li v-for="n in 8" :key="n" class="hourly-forecast-list__hour">
          <ForecastSkeleton variant="hour" />
        </li>
      </template>
      <li v-for="hour in props.hours" :key="hour.date.getTime()" class="hourly-forecast-list__hour">
        <HourCard
          :date="hour.date"
          :utc-offset="hour.utcOffset"
          :end-date="hour.endDate"
          :weather-data="hour.weatherData"
        />
      </li>
    </ul>
  </BaseScrollList>
</template>

<style scoped>
.hourly-forecast-list {
  display: none;
  flex: none;
  min-inline-size: 0;
  /* Сохраняем тени внутри скролла, не увеличивая отступы между блоками. */
  margin-block: calc(-1 * var(--space-4));
  border-radius: var(--rounding-base);
}

.hourly-forecast-list__hours {
  display: flex;
  align-items: stretch;
  gap: var(--space-12);
  margin: 0;
  padding-inline: var(--space-4);
  list-style: none;
}

.hourly-forecast-list__hour {
  display: flex;
  flex: 1 0 4rem;
}

.hourly-forecast-list__hour > * {
  flex: 1;
}

@media (--desktop), (--tablet) {
  .hourly-forecast-list {
    display: block;
  }
}
</style>
