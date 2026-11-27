<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import DayCard from '@components/weather/DayCard.vue';
import ForecastSkeleton from '@components/weather/ForecastSkeleton.vue';

import type { DailyForecast } from '@/types/weather';

type Props = {
  days: DailyForecast[];
  modelValue: Date;
};

type Emits = {
  'update:modelValue': [date: Date];
};

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const { t } = useI18n();

function keepFocusedDayVisible(event: FocusEvent) {
  if (!(event.target instanceof HTMLElement)) return;

  event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
</script>

<template>
  <div
    class="daily-forecast-list"
    :aria-hidden="!props.days.length || undefined"
    role="group"
    :aria-label="t('weather.dailyForecast')"
    @focusin="keepFocusedDayVisible"
  >
    <ul class="daily-forecast-list__days">
      <template v-if="!props.days.length">
        <li v-for="n in 5" :key="n" class="daily-forecast-list__day daily-forecast-list__day--skeleton">
          <ForecastSkeleton variant="day" />
        </li>
      </template>
      <li v-for="day in props.days" :key="day.date.getTime()" class="daily-forecast-list__day">
        <DayCard
          :date="day.date"
          :utc-offset="day.utcOffset"
          :weather-data="day.weatherData"
          :active="day.date.getTime() === props.modelValue.getTime()"
          @select="emit('update:modelValue', day.date)"
        />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.daily-forecast-list {
  min-inline-size: 0;
  /* Поля остаются у первой и последней карточек, а прокрутка доходит до краёв экрана. */
  overflow-x: auto;
  scrollbar-width: none;
  scroll-padding-inline: var(--space-20);
  margin-block: calc(-1 * var(--space-8));
  margin-inline: calc(-1 * var(--space-20));
  padding-block: var(--space-8);
}

/* Для Safari до поддержки scrollbar-width. */
.daily-forecast-list::-webkit-scrollbar {
  display: none;
}

.daily-forecast-list__days {
  display: flex;
  gap: var(--space-12);
  inline-size: max-content;
  min-inline-size: 100%;
  margin: 0;
  padding: 0 var(--space-20);
  list-style: none;
}

.daily-forecast-list__day {
  flex: 0 0 5rem;
}

.daily-forecast-list__day--skeleton {
  container: forecast-day / inline-size;
}

@media (--mobile) {
  .daily-forecast-list__day:first-child {
    flex-basis: 7rem;
  }
}

@media (--desktop), (--tablet) {
  .daily-forecast-list {
    margin-inline: calc(-1 * var(--space-8));
    scroll-padding-inline: var(--space-8);
  }

  .daily-forecast-list__days {
    gap: var(--space-16);
    inline-size: 100%;
    padding-inline: var(--space-8);
  }

  .daily-forecast-list__day {
    flex: 1 1 0;
    min-inline-size: 0;
  }
}
</style>
