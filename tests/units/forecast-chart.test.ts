// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, assert, describe, expect, it, vi } from 'vitest';
import { defineComponent, nextTick } from 'vue';

import ForecastChart from '@components/weather/ForecastChart.vue';

import { i18n } from '@/hooks/useLanguage';

import type { WeatherForecastPeriod } from '@/types/weather';
import type { Options } from 'highcharts';
import type { PropType } from 'vue';

const ChartStub = defineComponent({
  props: { options: { type: Object as PropType<Options>, required: true } },
  template: '<div />',
});

const morning: WeatherForecastPeriod = {
  date: new Date('2025-01-01T09:00Z'),
  readings: {
    condition: { id: 800, main: 'Clear', icon: '01d' },
    period: 'day',
    temperature: 275,
    feelsLike: 273,
    windSpeed: 3,
    humidity: 60,
    pressure: 1015,
  },
  precipitationProbability: 80,
  interval: { endDate: new Date('2025-01-01T12:00Z'), averageTemperature: 273.15, precipitationMm: 25.4 },
};
const noon: WeatherForecastPeriod = {
  ...morning,
  date: new Date('2025-01-01T12:00Z'),
  interval: { endDate: new Date('2025-01-01T15:00Z'), averageTemperature: 280, precipitationMm: 3 },
};

function mountChart(periods = [morning], utcOffset = 0) {
  const wrapper = mount(ForecastChart, {
    props: { periods, utcOffset, measurementSystem: 'international' },
    global: { plugins: [i18n], stubs: { Chart: ChartStub } },
  });
  const options = () => wrapper.getComponent(ChartStub).props('options');
  return { wrapper, options };
}

enableAutoUnmount(afterEach);

describe('ForecastChart', () => {
  it('plots only complete intervals in city time, marks a lone temperature point and shows a message when none remain', async () => {
    const incomplete = { ...noon, interval: undefined };
    const { wrapper, options } = mountChart([morning, incomplete], 3 * 3600);

    expect(options().xAxis).toMatchObject({ categories: ['12PM – 3PM'] });
    expect(options().series).toMatchObject([
      { type: 'column', data: [{ y: 25.4 }] },
      { type: 'line', data: [{ y: 273.15 }], marker: { enabled: true } },
    ]);

    await wrapper.setProps({ periods: [incomplete] });
    expect(wrapper.findComponent(ChartStub).exists()).toBe(false);
    expect(wrapper.text()).toBe(i18n.global.t('weather.noChartIntervals'));
  });

  it('converts precipitation and temperature labels to imperial units while preserving the plotted values', async () => {
    const { wrapper, options } = mountChart();

    expect(options().series).toMatchObject([
      { type: 'column', data: [{ y: 25.4, custom: { label: '25.4 mm' } }] },
      { type: 'line', data: [{ y: 273.15, custom: { label: '0°C' } }] },
    ]);

    await wrapper.setProps({ measurementSystem: 'imperial' });
    expect(options().series).toMatchObject([
      { type: 'column', data: [{ y: 25.4, custom: { label: '1 in' } }] },
      { type: 'line', data: [{ y: 273.15, custom: { label: '32°F' } }] },
    ]);
  });

  it('reverses the time axis for Arabic and restores it for English while keeping both series in chronological order', async ({
    onTestFinished,
  }) => {
    const locale = i18n.global.locale;
    const originalLocale = locale.value;
    onTestFinished(() => {
      locale.value = originalLocale;
    });
    const { options } = mountChart([morning, noon]);

    function expectTimeAxis(reversed: boolean) {
      expect(options().xAxis).toMatchObject({ reversed });
      expect(options().series).toMatchObject([
        { type: 'column', data: [{ y: 25.4 }, { y: 3 }] },
        { type: 'line', data: [{ y: 273.15 }, { y: 280 }] },
      ]);
    }

    expectTimeAxis(false);
    locale.value = 'ar';
    await nextTick();
    expectTimeAxis(true);
    locale.value = 'en';
    await nextTick();
    expectTimeAxis(false);
  });

  it('keeps the tooltip below the upper-right temperature point and uses the default position without hovered points', () => {
    const { options } = mountChart();
    const positioner = options().tooltip?.positioner;
    assert(positioner);
    const temperature = { series: { type: 'line' }, plotX: 196, plotY: 20, pos: () => [196, 20] };
    const chart = { chartWidth: 200, chartHeight: 100, hoverPoints: [temperature] };
    const getPosition = vi.fn(() => ({ x: 7, y: 9 }));
    const point = { plotX: 196, plotY: 20 };

    expect(Reflect.apply(positioner, { chart, getPosition }, [80, 30, point])).toEqual({ x: 120, y: 28 });

    chart.hoverPoints = [];
    expect(Reflect.apply(positioner, { chart, getPosition }, [80, 30, point])).toEqual({ x: 7, y: 9 });
    expect(getPosition).toHaveBeenCalledExactlyOnceWith(80, 30, point);
  });
});
