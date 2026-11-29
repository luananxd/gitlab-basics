// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DailyForecastList from '@components/weather/DailyForecastList.vue';
import DayCard from '@components/weather/DayCard.vue';
import ForecastSkeleton from '@components/weather/ForecastSkeleton.vue';

import { i18n } from '@/hooks/useLanguage';

import type { DailyForecast } from '@/types/weather';

const today: DailyForecast = {
  date: new Date('2025-01-01T00:00Z'),
  utcOffset: 0,
  weatherData: { period: 'day', condition: { id: 800, main: 'Clear', icon: '01d' }, temperature: '10°C' },
};
const tomorrow: DailyForecast = { ...today, date: new Date('2025-01-02T00:00Z') };

function mountList(days: DailyForecast[]) {
  return mount(DailyForecastList, {
    props: { days, modelValue: new Date(today.date.getTime()) },
    global: { plugins: [i18n] },
  });
}

enableAutoUnmount(afterEach);

describe('DailyForecastList', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2025-01-01T08:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches the active day by timestamp and moves selection to the day chosen by the user', async () => {
    const list = mountList([today, tomorrow]);
    const [first, second] = list.findAllComponents(DayCard);
    expect(first.props('active')).toBe(true);
    expect(second.props('active')).toBe(false);

    await second.get('button').trigger('click');
    const updates = list.emitted<[Date]>('update:modelValue') ?? [];
    expect(updates).toEqual([[tomorrow.date]]);

    await list.setProps({ modelValue: updates[0][0] });
    expect(first.props('active')).toBe(false);
    expect(second.props('active')).toBe(true);
    expect(list.emitted('update:modelValue')).toHaveLength(1);
  });

  it('hides the group with five placeholders until a forecast day is available', async () => {
    const list = mountList([]);
    const group = list.get('[role="group"]');
    expect(group.attributes('aria-hidden')).toBe('true');
    expect(group.findAllComponents(ForecastSkeleton)).toHaveLength(5);
    expect(group.findAllComponents(DayCard)).toHaveLength(0);

    await list.setProps({ days: [today] });
    expect(group.attributes('aria-hidden')).toBeUndefined();
    expect(group.findAllComponents(ForecastSkeleton)).toHaveLength(0);
    expect(group.findAllComponents(DayCard)).toHaveLength(1);
  });

  it('scrolls the focused day button into view using the nearest edges', async () => {
    const list = mountList([today, tomorrow]);
    const button = list.findAllComponents(DayCard)[1].get('button');
    const scrollIntoView = vi.fn();
    button.element.scrollIntoView = scrollIntoView;

    await button.trigger('focusin');

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', inline: 'nearest' });
  });
});
