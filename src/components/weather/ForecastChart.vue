<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useI18n } from 'vue-i18n';

import { useLanguage } from '@/hooks/useLanguage';
import { formatHour } from '@/libs/dates';
import { formatTemperature } from '@/libs/units';

import type { MeasurementSystem } from '@/types/units';
import type { WeatherForecastPeriod } from '@/types/weather';
import type { Options } from 'highcharts';

type Props = {
  periods: WeatherForecastPeriod[];
  utcOffset: number;
  measurementSystem: MeasurementSystem;
};

const Chart = defineAsyncComponent(async () => {
  const { Chart } = await import('highcharts-vue');
  await import('highcharts/modules/accessibility');
  return Chart;
});

const props = defineProps<Props>();

const { t } = useI18n();
const { locale } = useLanguage();

const intervals = computed(() =>
  props.periods.flatMap(({ date, interval }) => {
    if (!interval) return [];
    const start = formatHour(date, locale.value, props.utcOffset);
    const end = formatHour(interval.endDate, locale.value, props.utcOffset);
    return [{ ...interval, label: `${start} – ${end}` }];
  }),
);

const options = computed<Options>(() => {
  const data = intervals.value;
  const imperial = props.measurementSystem === 'imperial';
  const precipitationFormat = new Intl.NumberFormat(locale.value, {
    style: 'unit',
    unit: imperial ? 'inch' : 'millimeter',
    maximumFractionDigits: imperial ? 3 : 2,
  });

  const maxPrecipitation = Math.max(1, ...data.map(({ precipitationMm }) => precipitationMm));
  // The design reserves the bottom 30 of 80 pixels for a label, including on dry periods.
  const labelBaseline = (-maxPrecipitation * 30) / 50;

  return {
    chart: {
      backgroundColor: 'transparent',
      height: 290,
      spacing: [0, 6, 0, 6],
      alignTicks: false,
      animation: false,
      style: { fontFamily: 'inherit' },
    },
    title: { text: undefined },
    credits: { enabled: false },
    legend: { enabled: false },
    lang: { locale: locale.value, accessibility: { defaultChartTitle: t('weather.hourlyForecast') } },
    accessibility: {
      // Native focus follows the current SVG point when changing days replaces the series data.
      keyboardNavigation: { focusBorder: { enabled: false, hideBrowserFocusOutline: false } },
      point: { descriptionFormat: '{series.name}, {category}, {custom.label}' },
    },
    xAxis: { visible: false, categories: data.map(({ label }) => label), reversed: locale.value === 'ar' },
    yAxis: [
      {
        visible: false,
        top: 210,
        height: 80,
        min: labelBaseline,
        max: maxPrecipitation,
        startOnTick: false,
        endOnTick: false,
      },
      { visible: false, top: 70, height: 116, startOnTick: false, endOnTick: false, minPadding: 0, maxPadding: 0 },
    ],
    tooltip: {
      shared: true,
      positioner(width, height, point) {
        const temperature = this.chart.hoverPoints?.find(({ series }) => series.type === 'line');
        const anchor = temperature?.pos(true, temperature.plotX, temperature.plotY);
        if (!anchor) return this.getPosition(width, height, point);

        const [x, y] = anchor;
        const gap = 8;
        const top = y >= height + gap ? y - height - gap : y + gap;
        return {
          x: Math.max(0, Math.min(x - width / 2, this.chart.chartWidth - width)),
          y: Math.max(0, Math.min(top, this.chart.chartHeight - height)),
        };
      },
      useHTML: true,
      backgroundColor: 'transparent',
      borderWidth: 0,
      padding: 0,
      shadow: false,
      format:
        '<div class="forecast-tooltip">' +
        '<strong>{category}</strong>' +
        '{#each points}<div class="forecast-tooltip__row"><span>{series.name}</span><b>{custom.label}</b></div>{/each}' +
        '</div>',
    },
    plotOptions: {
      series: { animation: false },
      column: {
        dataLabels: {
          enabled: true,
          inside: true,
          verticalAlign: 'top',
          y: 6,
          padding: 0,
          format: '{point.custom.label}',
          style: { color: 'var(--color-text-alt-100)', fontSize: '12px', fontWeight: 'normal', textOutline: 'none' },
        },
      },
    },
    series: [
      {
        type: 'column',
        name: t('weather.precipitation'),
        color: 'var(--color-primary-100)',
        threshold: labelBaseline,
        borderWidth: 0,
        borderRadius: 4,
        groupPadding: 0.075,
        pointPadding: 0,
        maxPointWidth: 100,
        data: data.map(({ precipitationMm }) => ({
          y: precipitationMm,
          custom: { label: precipitationFormat.format(imperial ? precipitationMm / 25.4 : precipitationMm) },
        })),
      },
      {
        type: 'line',
        name: t('weather.averageTemperature'),
        yAxis: 1,
        color: 'var(--color-accent-100)',
        lineWidth: 6,
        linecap: 'square',
        clip: false,
        marker: { enabled: data.length === 1 },
        data: data.map(({ averageTemperature }) => ({
          y: averageTemperature,
          custom: { label: formatTemperature(averageTemperature, props.measurementSystem, locale.value, 1) },
        })),
      },
    ],
    responsive: {
      rules: [
        {
          condition: { maxWidth: 480 },
          chartOptions: {
            chart: { height: 240, spacingLeft: 10, spacingRight: 10 },
            yAxis: [{ top: 160 }, { top: 30 }],
            plotOptions: { column: { dataLabels: { enabled: false } } },
          },
        },
      ],
    },
  };
});
</script>

<template>
  <Chart v-if="intervals.length" class="forecast-chart" :options="options" />
  <p v-else class="text">{{ t('weather.noChartIntervals') }}</p>
</template>

<style scoped>
.forecast-chart {
  min-inline-size: 0;
  inline-size: 100%;
}

.forecast-chart :deep(.highcharts-point:focus-visible) {
  /* Highcharts sets an inline outline on each focusable point. */
  outline: 2px solid var(--color-primary-dark-100) !important;
  outline-offset: 2px;
}

.forecast-chart :deep(.highcharts-tooltip foreignObject) {
  overflow: visible;
}

.forecast-chart :deep(.forecast-tooltip) {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-12);
  border-radius: var(--rounding-base);
  background: var(--color-surface-100, var(--color-surface-main-100));
  color: var(--color-text-main-100);
  box-shadow: var(--shadow-level-1);
  font-family: inherit;
  font-size: var(--font-base-size);
  line-height: var(--font-base-line);
  text-align: start;
}

.forecast-chart :deep(.forecast-tooltip__row) {
  display: flex;
  justify-content: space-between;
  gap: var(--space-12);
}

.forecast-chart :deep(.forecast-tooltip__row span) {
  color: var(--color-text-secondary-100);
}

.forecast-chart :deep(.forecast-tooltip :is(strong, b)) {
  font-weight: var(--font-weight-bold);
}
</style>
