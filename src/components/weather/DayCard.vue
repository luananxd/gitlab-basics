<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseIcon from '@components/shared/BaseIcon.vue';

import { useLanguage } from '@/hooks/useLanguage';
import { useWeatherAssets } from '@/hooks/useWeatherAssets';
import { formatDayOfMonthAndMonth, formatISODateTime, formatShortWeekday, getCityDayStart } from '@/libs/dates';

import type { DailyForecast } from '@/types/weather';

type Props = DailyForecast & {
  active?: boolean;
};

type Emits = {
  select: [];
};

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const { t } = useI18n();
const { locale } = useLanguage();
const { weatherIcon } = useWeatherAssets(() => props.weatherData);

const isToday = computed(() => props.date.getTime() === getCityDayStart(new Date(), props.utcOffset));
const dayLabel = computed(() =>
  isToday.value ? t('weather.today') : formatShortWeekday(props.date, locale.value, props.utcOffset),
);
const dateTime = computed(() => formatISODateTime(props.date));
const accessibleLabel = computed(
  () =>
    `${dayLabel.value}, ${formatDayOfMonthAndMonth(props.date, locale.value, props.utcOffset)}, ${t(`weather.conditions.${props.weatherData.condition.main}`)}, ${props.weatherData.temperature}`,
);
</script>

<template>
  <div class="day-card-cnt">
    <button
      type="button"
      class="day-card"
      :class="{ 'day-card--active': props.active, 'day-card--today': isToday }"
      :aria-pressed="!!props.active"
      :aria-label="accessibleLabel"
      @click="emit('select')"
    >
      <BaseIcon class="day-card__icon" :name="weatherIcon" />
      <time class="day-card__day" :datetime="dateTime">{{ dayLabel }}</time>
      <span class="day-card__temperature">{{ props.weatherData.temperature }}</span>
    </button>
  </div>
</template>

<style scoped>
.day-card-cnt {
  container-name: day-card;
  container-type: inline-size;
  inline-size: 100%;
  min-inline-size: 0;
}

.day-card {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-12);
  inline-size: 100%;
  min-inline-size: 0;
  padding: var(--space-16);
  border: 0;
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-main-100);
  color: var(--color-text-main-100);
  box-shadow: var(--shadow-level-2);
  font: inherit;
  font-size: var(--font-base-size);
  line-height: var(--font-base-line);
  white-space: nowrap;
  cursor: pointer;
}

.day-card--active {
  background-color: var(--color-primary-100);
  color: var(--color-text-alt-100);
}

.day-card:focus-visible {
  outline: 2px solid var(--color-primary-dark-100);
  outline-offset: var(--space-4);
}

.day-card__icon {
  color: var(--color-primary-100);
  font-size: var(--space-32);
}

.day-card--active .day-card__icon {
  color: inherit;
}

.day-card__temperature {
  font-weight: 700;
}

@container day-card (width < 12rem) {
  .day-card--today .day-card__temperature {
    display: none;
  }
}

@container day-card (width < 150px) {
  .day-card__temperature {
    display: none;
  }
}

@container day-card (width < 120px) {
  .day-card {
    padding-block: var(--space-12);
  }

  .day-card__icon {
    display: none;
  }
}
</style>
