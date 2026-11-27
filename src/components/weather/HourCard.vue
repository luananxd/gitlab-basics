<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseIcon from '@components/shared/BaseIcon.vue';

import { useLanguage } from '@/hooks/useLanguage';
import { useWeatherAssets } from '@/hooks/useWeatherAssets';
import { formatHour, formatISODateTime } from '@/libs/dates';

import type { HourlyForecast } from '@/types/weather';

type Props = HourlyForecast;

const props = defineProps<Props>();

const { t } = useI18n();
const { locale } = useLanguage();
const { weatherIcon } = useWeatherAssets(() => props.weatherData);

const dateTime = computed(() => formatISODateTime(props.date));
const hourLabel = computed(() => formatHour(props.date, locale.value, props.utcOffset));
const endDateTime = computed(() => formatISODateTime(props.endDate));
const endHourLabel = computed(() => formatHour(props.endDate, locale.value, props.utcOffset));
</script>

<template>
  <div class="hour-card text">
    <span class="hour-card__time">
      <time :datetime="dateTime">{{ hourLabel }}</time>
      <span> – </span>
      <time :datetime="endDateTime">{{ endHourLabel }}</time>
    </span>
    <BaseIcon
      class="hour-card__icon"
      :name="weatherIcon"
      :label="t(`weather.conditions.${props.weatherData.condition.main}`)"
    />
    <div class="hour-card__details">
      <p class="hour-card__precipitation text text--secondary">
        {{ props.weatherData.precipitationProbability }}
      </p>
      <p class="hour-card__temperature">{{ props.weatherData.temperature }}</p>
    </div>
  </div>
</template>

<style scoped>
.hour-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-16);
  min-inline-size: max-content;
  padding: var(--space-24) var(--space-12);
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-main-100);
  color: var(--color-text-main-100);
  box-shadow: var(--shadow-level-3);
  white-space: nowrap;
}

.hour-card__time {
  flex: none;
}

.hour-card__icon {
  color: var(--color-primary-100);
  font-size: var(--space-32);
}

.hour-card__details {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
}

.hour-card__precipitation,
.hour-card__temperature {
  margin: 0;
}

.hour-card__temperature {
  font-weight: 700;
}
</style>
