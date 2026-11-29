// @vitest-environment jsdom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

import BaseAutocomplete from '@components/shared/BaseAutocomplete.vue';

import { i18n } from '@/hooks/useLanguage';

import type { City } from '@/types/cities';
import type { PropType } from 'vue';

vi.mock('element-plus/es/components/autocomplete/style/css', () => ({}));

type Suggestion = { value: string; id: string };
type SuggestionsCallback = (suggestions: Suggestion[]) => void;
type FetchSuggestions = (query: string, callback: SuggestionsCallback) => void;
type FetchOptions = (query: string) => Promise<City[]>;

const paris: City = { name: 'Paris', country: 'FR', lat: 48.86, lon: 2.35 };
const noResultsText = 'No cities found';
const errorText = 'City search failed';

const AutocompleteStub = defineComponent({
  inheritAttrs: false,
  props: {
    modelValue: { type: String, required: true },
    fetchSuggestions: { type: Function as PropType<FetchSuggestions>, required: true },
  },
  emits: ['update:modelValue', 'select', 'blur'],
  template: `<input :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" @blur="$emit('blur')" />`,
});

function pendingSearch() {
  let resolve!: (cities: City[]) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<City[]>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function mountAutocomplete(fetchOptions: FetchOptions, modelValue?: City) {
  const wrapper = mount(BaseAutocomplete<City>, {
    props: {
      modelValue,
      fetchOptions,
      optionKey: (city: City) => [city.lat, city.lon].join(','),
      optionLabel: (city: City) => city.name,
      label: 'City',
      noResultsText,
      errorText,
    },
    global: { plugins: [i18n], stubs: { ElAutocomplete: AutocompleteStub } },
  });
  const widget = wrapper.getComponent(AutocompleteStub);
  const input = wrapper.get('input');

  function search() {
    const callback = vi.fn<SuggestionsCallback>();
    widget.props('fetchSuggestions')(input.element.value, callback);
    return callback;
  }

  return { wrapper, widget, input, search };
}

enableAutoUnmount(afterEach);

describe('BaseAutocomplete', () => {
  it.each(['succeeds', 'fails'])(
    'keeps only the latest suggestions when an earlier search %s late',
    async (outcome) => {
      const earlier = pendingSearch();
      const latest = pendingSearch();
      const fetchOptions = vi
        .fn<FetchOptions>()
        .mockReturnValueOnce(earlier.promise)
        .mockReturnValueOnce(latest.promise);
      const { wrapper, input, search } = mountAutocomplete(fetchOptions);

      await input.setValue('Par');
      const first = search();
      await input.setValue('Paris');
      const second = search();
      expect(fetchOptions.mock.calls).toEqual([['Par'], ['Paris']]);

      latest.resolve([paris]);
      await flushPromises();
      if (outcome === 'succeeds') {
        earlier.resolve([{ name: 'Parma', country: 'IT', lat: 44.8, lon: 10.33 }]);
      } else {
        earlier.reject(new Error('Search failed'));
      }
      await flushPromises();

      expect(second).toHaveBeenCalledExactlyOnceWith([{ value: 'Paris', id: '48.86,2.35' }]);
      expect(first).not.toHaveBeenCalled();
      expect(wrapper.find('[role="status"]').exists()).toBe(false);
    },
  );

  it.each([
    {
      behavior: 'shows the no-results message for an unmatched city',
      query: 'Rome',
      fails: false,
      status: noResultsText,
    },
    { behavior: 'hides the status for whitespace-only input', query: '   ', fails: false, status: undefined },
    { behavior: 'shows the error message when the search fails', query: 'Rome', fails: true, status: errorText },
  ])('$behavior', async ({ query, fails, status }) => {
    const fetchOptions = vi.fn<FetchOptions>();
    if (fails) {
      fetchOptions.mockRejectedValue(new Error('Search failed'));
    } else {
      fetchOptions.mockResolvedValue([]);
    }
    const { wrapper, input, search } = mountAutocomplete(fetchOptions);

    await input.setValue(query);
    const callback = search();
    await flushPromises();

    expect(fetchOptions).toHaveBeenCalledExactlyOnceWith(query.trim());
    expect(callback).toHaveBeenCalledExactlyOnceWith([]);
    if (status === undefined) {
      expect(wrapper.find('[role="status"]').exists()).toBe(false);
    } else {
      expect(wrapper.get('[role="status"]').text()).toBe(status);
    }
  });

  it('selects the second city with the same name by coordinates and reuses it when searching its label', async () => {
    const illinois: City = { name: 'Springfield', country: 'US', lat: 39.8, lon: -89.65 };
    const missouri: City = { name: 'Springfield', country: 'US', lat: 37.21, lon: -93.29 };
    const fetchOptions = vi.fn<FetchOptions>().mockResolvedValue([illinois, missouri]);
    const { wrapper, widget, input, search } = mountAutocomplete(fetchOptions);

    await input.setValue('Spring');
    const first = search();
    await flushPromises();
    const [suggestions] = first.mock.calls[0];
    expect(suggestions).toEqual([
      { value: 'Springfield', id: '39.8,-89.65' },
      { value: 'Springfield', id: '37.21,-93.29' },
    ]);

    widget.vm.$emit('select', suggestions[1]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[missouri]]);
    await wrapper.setProps({ modelValue: missouri });
    expect(input.element.value).toBe('Springfield');

    const selected = search();
    await flushPromises();
    expect(selected).toHaveBeenCalledExactlyOnceWith([suggestions[1]]);
    expect(fetchOptions).toHaveBeenCalledExactlyOnceWith('Spring');
  });

  it('restores the selected city on blur and ignores a later search error', async () => {
    const pending = pendingSearch();
    const fetchOptions = vi.fn<FetchOptions>().mockReturnValue(pending.promise);
    const { wrapper, input, search } = mountAutocomplete(fetchOptions, paris);
    expect(input.element.value).toBe('Paris');

    await input.setValue('Rome');
    const callback = search();
    expect(fetchOptions).toHaveBeenCalledExactlyOnceWith('Rome');
    await input.trigger('blur');
    expect(input.element.value).toBe('Paris');

    pending.reject(new Error('Search failed'));
    await flushPromises();
    expect(input.element.value).toBe('Paris');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(callback).not.toHaveBeenCalled();
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });
});
