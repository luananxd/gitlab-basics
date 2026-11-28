<script setup lang="ts">
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseImage from '@components/shared/BaseImage.vue';
import IconText from '@components/shared/IconText.vue';

import { useLanguage } from '@/hooks/useLanguage';
import { useWeatherAssets } from '@/hooks/useWeatherAssets';
import { formatDayOfMonthAndMonth, formatHour, formatISODateTime, formatRelativeDayOrWeekday } from '@/libs/dates';
import {
  formatNumber,
  formatPercentage,
  formatTemperature,
  formatVisibility,
  formatWindSpeed,
  splitTemperature,
} from '@/libs/units';

import type { Icons } from '@/types/icons';
import type { MeasurementSystem } from '@/types/units';
import type { DayPeriod, WeatherCondition } from '@/types/weather';

interface IStatsItem {
  label: string;
  value: string;
  icon: Icons;
}

type Props = {
  period: DayPeriod;
  condition: WeatherCondition;
  temperature: number;
  feelsLike: number;
  windSpeed: number;
  sunrise?: Date;
  sunset?: Date;
  humidity: number;
  visibility: number;
  pressure: number;
  measurementSystem: MeasurementSystem;
  date: Date;
  utcOffset: number;
};

const props = defineProps<Props>();

const { t } = useI18n();
const { locale } = useLanguage();
const headingId = useId();

const { illustration, weatherIcon } = useWeatherAssets(() => ({
  condition: props.condition,
  period: props.period,
}));

const dateTime = computed(() => formatISODateTime(props.date));
const displayTemperature = computed(() =>
  splitTemperature(formatTemperature(props.temperature, props.measurementSystem, locale.value)),
);
const displayFeelsLike = computed(() => formatTemperature(props.feelsLike, props.measurementSystem, locale.value));
const dateLabel = computed(() => formatDayOfMonthAndMonth(props.date, locale.value, props.utcOffset));
const dayLabel = computed(() =>
  formatRelativeDayOrWeekday({
    date: props.date,
    referenceDate: new Date(),
    language: locale.value,
    utcOffset: props.utcOffset,
  }),
);

const stats = computed<IStatsItem[]>(() => [
  {
    label: t('weather.wind'),
    value: formatWindSpeed(props.windSpeed, props.measurementSystem, locale.value),
    icon: 'wind',
  },
  {
    label: t('weather.humidity'),
    value: formatPercentage(props.humidity, locale.value),
    icon: 'drop',
  },
  {
    label: t('weather.visibility'),
    value: formatVisibility(props.visibility, props.measurementSystem, locale.value),
    icon: 'eye',
  },
  {
    label: t('weather.pressure'),
    value: `${formatNumber({ value: props.pressure, language: locale.value, fractionDigits: 0 })} ${t('units.hectopascal')}`,
    icon: 'pressure',
  },
  {
    label: t('weather.sunrise'),
    value: props.sunrise ? formatHour(props.sunrise, locale.value, props.utcOffset) : '—',
    icon: 'weather-clear-sky',
  },
  {
    label: t('weather.sunset'),
    value: props.sunset ? formatHour(props.sunset, locale.value, props.utcOffset) : '—',
    icon: 'weather-clear-sky',
  },
]);
</script>

<template>
  <div class="primary-weather-card-cnt">
    <article class="primary-weather-card__content text text--secondary" :aria-labelledby="headingId">
      <header class="primary-weather-card__header">
        <BaseImage
          v-if="illustration"
          class="primary-weather-card__illustration"
          :image="illustration"
          alt=""
          sizes="(min-width: 1280px) 480px, (min-width: 1024px) calc((100vw - 160px) / 2), (min-width: 960px) 460px, (min-width: 840px) calc((100vw - 40px) / 2), calc(100vw - 40px)"
          loading="eager"
        />
        <h2 :id="headingId" class="primary-weather-card__heading text">
          <IconText :icon="weatherIcon" class="primary-weather-card__date">
            <span class="primary-weather-card__period">{{ dayLabel }}</span>
            <span aria-hidden="true">&nbsp;•&nbsp;</span>
            <time :datetime="dateTime">{{ dateLabel }}</time>
          </IconText>
        </h2>
      </header>

      <div class="primary-weather-card__body">
        <div class="primary-weather-card__overview">
          <p class="primary-weather-card__temperature">
            {{ displayTemperature.value }}
            <span v-if="displayTemperature.unit" class="primary-weather-card__unit">{{ displayTemperature.unit }}</span>
          </p>
          <div class="primary-weather-card__summary">
            <p class="primary-weather-card__description text text--big">
              {{ t(`weather.conditions.${props.condition.main}`) }}
            </p>
            <p class="primary-weather-card__feels-like text text--secondary">
              {{ t('weather.feelsLike', { temperature: displayFeelsLike }) }}
            </p>
          </div>
        </div>

        <dl class="primary-weather-card__stats">
          <div v-for="stat in stats" :key="stat.icon + stat.label" class="primary-weather-card__stat">
            <dt class="primary-weather-card__stat-label">
              <IconText :icon="stat.icon" class="primary-weather-card__stat-title">{{ stat.label }}</IconText>
            </dt>
            <dd class="primary-weather-card__stat-value">{{ stat.value }}</dd>
          </div>
        </dl>
      </div>
    </article>
  </div>
</template>

<style scoped>
.primary-weather-card-cnt {
  container-name: primary-weather-card;
  container-type: inline-size;
}

.primary-weather-card__content {
  display: grid;
  min-inline-size: 0;
  overflow: hidden;
  border-radius: var(--rounding-base);
  background: var(--color-surface-main-100);
  box-shadow: var(--shadow-level-2);
  --font-secondary-size: var(--font-base-size);
  --font-secondary-line: var(--font-base-line);
  overflow-wrap: anywhere;
}

.primary-weather-card__header {
  position: relative;
  min-inline-size: 0;
  block-size: 140px;
  min-block-size: calc(var(--space-16) * 2 + var(--font-base-line));
  background-color: var(--color-primary-100);
}

.primary-weather-card__illustration {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

.primary-weather-card__heading {
  position: absolute;
  inset-block-start: var(--space-16);
  inset-inline: var(--space-16);
  display: flex;
  align-items: center;
  gap: var(--space-12);
  margin: 0;
  color: var(--color-text-alt-100);
  text-shadow: var(--shadow-text);
}

.primary-weather-card__date {
  --icon-text-gap: var(--space-12);
  --icon-text-size: clamp(1.25rem, 5cqi, 1.5rem);
  --icon-text-shadow: drop-shadow(var(--shadow-text));
}

.primary-weather-card__period {
  text-transform: capitalize;
}

.primary-weather-card__body {
  container: weather-readings / inline-size;
  min-inline-size: 0;
}

.primary-weather-card__overview {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-16);
  padding: var(--space-16);
}

.primary-weather-card__temperature {
  display: flex;
  align-items: flex-start;
  margin: 0;
  font-size: 4.5rem;
  font-weight: 700;
  line-height: 1;
}

.primary-weather-card__unit {
  font-size: 0.5em;
}

.primary-weather-card__summary {
  display: grid;
  flex: 1 1 8rem;
  min-inline-size: 0;
  gap: var(--space-4);
}

.primary-weather-card__description {
  margin: 0;
}

.primary-weather-card__feels-like {
  margin: 0;
  color: var(--color-text-secondary-100);
}

.primary-weather-card__stats {
  display: grid;
  gap: var(--space-12);
  margin: 0;
  padding: var(--space-16);
  border-block-start: 2px solid var(--color-surface-secondary-100);
}

.primary-weather-card__stat {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  min-inline-size: 0;
}

.primary-weather-card__stat-label {
  display: flex;
  min-inline-size: 0;
}

.primary-weather-card__stat-title {
  --icon-text-color: var(--color-primary-100);
  --icon-text-size: var(--space-24);
}

.primary-weather-card__stat-value {
  margin: 0;
  white-space: nowrap;
  color: var(--color-text-secondary-100);
}

@container primary-weather-card (width >= 438px) {
  .primary-weather-card__header {
    block-size: 280px;
  }

  .primary-weather-card__overview {
    gap: var(--space-16);
    padding: var(--space-24);
  }

  .primary-weather-card__temperature {
    flex: 1 1 0;
  }

  .primary-weather-card__summary {
    flex: 1 1 0;
    gap: var(--space-8);
  }
}

@container weather-readings (width >= 26.5rem) {
  .primary-weather-card__stats {
    grid-template-columns: auto auto;
    --icon-text-gap: var(--space-4);
  }
}

@container weather-readings (width >= 30rem) {
  .primary-weather-card__stats {
    gap: var(--space-16);
    padding: var(--space-24);
    --icon-text-gap: var(--space-8);
  }

  .primary-weather-card__stat-title {
    --icon-text-size: var(--space-32);
  }
}

@container primary-weather-card (width >= 800px) {
  .primary-weather-card__content {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .primary-weather-card__header {
    block-size: auto;
  }

  .primary-weather-card__illustration {
    position: absolute;
    inset: 0;
  }
}
</style>
