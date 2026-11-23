<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseIcon from '@components/shared/BaseIcon.vue';

import { formatHour, formatISODateTime } from '@/libs/dates';
import { getWeatherIcon } from '@/libs/weather';

import type { WeatherCondition } from '@/types/weather';

type Props = {
  date: Date;
  weatherData: {
    condition: WeatherCondition;
    temperature: string;
    precipitationProbability: string;
  };
};

const props = defineProps<Props>();

const { locale } = useI18n();

const dateTime = computed(() => {
  return formatISODateTime(props.date);
});

const hourLabel = computed(() => {
  return formatHour(props.date, locale.value);
});

const weatherIcon = computed(() => {
  return getWeatherIcon(props.weatherData.condition);
});
</script>

<template>
  <div class="hour-card text">
    <time class="hour-card__time" :datetime="dateTime">{{ hourLabel }}</time>
    <BaseIcon class="hour-card__icon" :name="weatherIcon" :label="props.weatherData.condition.description" />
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
