<script setup lang="ts" generic="T">
import { ElAutocomplete } from 'element-plus';
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import 'element-plus/es/components/autocomplete/style/css';

import BaseIcon from './BaseIcon.vue';

import type { Icons } from '@/types/icons';

defineOptions({ inheritAttrs: false });

type Props = {
  fetchOptions: (query: string, signal: AbortSignal) => Promise<T[]>;
  optionKey: (option: T) => string;
  optionLabel: (option: T) => string;
  errorText: string;
  label: string;
  placeholder?: string;
  icon?: Icons;
  noResultsText: string;
};

type Suggestion = { value: string; id: string };

const props = withDefaults(defineProps<Props>(), { placeholder: '', icon: 'location' });
const model = defineModel<T>({ required: true });

const query = ref('');
const options = shallowRef<T[]>([]);
const status = ref<'empty' | 'error'>();
let request: AbortController | undefined;
let focused = false;

const selectedLabel = computed(() => props.optionLabel(model.value));

watch(selectedLabel, restoreSelection, { immediate: true });
watch(query, cancelSearch, { flush: 'sync' });
onBeforeUnmount(cancelSearch);

function cancelSearch() {
  request?.abort();
  status.value = undefined;
}

async function search(text: string, callback: (suggestions: Suggestion[]) => void) {
  if (!focused || text !== query.value) return;
  cancelSearch();
  const controller = new AbortController();
  request = controller;
  const term = text.trim();
  try {
    const results = text === selectedLabel.value ? [model.value] : await props.fetchOptions(term, controller.signal);
    if (controller.signal.aborted) return;
    options.value = results;
    status.value = term && !results.length ? 'empty' : undefined;
    callback(results.map((option) => ({ value: props.optionLabel(option), id: props.optionKey(option) })));
  } catch {
    if (controller.signal.aborted) return;
    options.value = [];
    status.value = 'error';
    callback([]);
  }
}

function select(item: unknown) {
  if (!item || typeof item !== 'object' || !('id' in item)) return;
  const option = options.value.find((entry) => props.optionKey(entry) === item.id);
  if (option === undefined) return;
  model.value = option;
  restoreSelection();
}

function restoreSelection() {
  cancelSearch();
  query.value = selectedLabel.value;
}

function blur() {
  focused = false;
  restoreSelection();
}
</script>

<template>
  <div class="base-autocomplete" v-bind="$attrs">
    <ElAutocomplete
      v-model="query"
      class="base-autocomplete__input"
      :aria-label="props.label"
      :placeholder="props.placeholder"
      :fetch-suggestions="search"
      :debounce="300"
      :show-arrow="false"
      :popper-options="{ modifiers: [{ name: 'offset', options: { offset: [0, 4] } }] }"
      :select-when-unmatched="false"
      fit-input-width
      popper-class="base-autocomplete__popper"
      @select="select"
      @focus="focused = true"
      @blur="blur"
    >
      <template #prefix><BaseIcon :name="props.icon" class="base-autocomplete__icon" /></template>
      <template #suffix><BaseIcon name="dropdown-trigger" class="base-autocomplete__trigger" /></template>
      <template #default="{ item }">
        <span class="base-dropdown-option" :class="{ 'is-selected': item.id === props.optionKey(model) }">{{
          item.value
        }}</span>
      </template>
    </ElAutocomplete>
    <p v-if="status" class="base-autocomplete__empty text text--secondary" role="status">
      {{ status === 'error' ? props.errorText : props.noResultsText }}
    </p>
  </div>
</template>

<style scoped>
.base-autocomplete {
  position: relative;
  min-inline-size: 0;
}

.base-autocomplete__input {
  display: block;
  inline-size: 100%;
  --el-color-primary: var(--color-primary-100);
}

.base-autocomplete :deep(.el-input__wrapper) {
  min-block-size: 50px;
  gap: var(--space-12);
  padding: var(--space-8) var(--space-12);
  border-block-end: 2px solid var(--color-primary-100);
  border-radius: var(--rounding-base) var(--rounding-base) 0 0;
  background: var(--color-surface-secondary-100);
  box-shadow: none;
}

.base-autocomplete :deep(.el-input__wrapper.is-focus) {
  outline: 2px solid var(--color-primary-100);
  outline-offset: 2px;
}

.base-autocomplete :deep(.el-input__inner) {
  min-inline-size: 0;
  block-size: auto;
  color: var(--color-text-main-100);
  font-family: inherit;
  font-size: var(--font-base-size);
  line-height: var(--font-base-line);
}

.base-autocomplete :deep(.el-input__prefix-inner > :last-child),
.base-autocomplete :deep(.el-input__suffix-inner > :first-child) {
  margin: 0;
}

.base-autocomplete__icon,
.base-autocomplete__trigger {
  font-size: var(--space-32);
}

.base-autocomplete__icon {
  color: var(--color-primary-100);
}

.base-autocomplete__trigger {
  color: var(--color-text-main-100);
}

.base-autocomplete__empty {
  margin: var(--space-4) 0 0;
  color: var(--color-text-secondary-100);
}
</style>

<style>
/* The menu is teleported to body, so its styles are global. */
.base-autocomplete__popper.el-popper.is-pure {
  --el-color-primary: var(--color-primary-100);
  --el-text-color-regular: var(--color-text-main-100);

  padding: 0;
  border: 0;
  border-radius: var(--rounding-base);
  background: var(--color-surface-main-100);
  box-shadow:
    0 3px 6px -2px var(--color-shadow-35),
    0 2px 4px var(--color-shadow-35);
  font-family: 'Roboto', 'Helvetica', sans-serif;
}

.base-autocomplete__popper .el-autocomplete-suggestion__list {
  padding: var(--space-8) 0;
}

.base-autocomplete__popper .el-autocomplete-suggestion__wrap {
  max-height: 17.5rem;
  padding: 0;
}

.base-autocomplete__popper .base-dropdown-option {
  --menu-state-opacity: 0;

  position: relative;
  display: flex;
  align-items: center;
  isolation: isolate;
  inline-size: 100%;
  min-height: var(--space-48);
  height: auto;
  padding: var(--space-12) var(--space-16);
  background: transparent;
  color: var(--color-text-main-100);
  font-size: var(--font-base-size);
  font-weight: 400;
  line-height: var(--font-base-line);
  text-align: start;
}

.base-autocomplete__popper .base-dropdown-option::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: var(--color-primary-100);
  opacity: var(--menu-state-opacity);
  pointer-events: none;
  content: '';
}

.base-autocomplete__popper .base-dropdown-option.is-selected {
  --menu-state-opacity: 0.12;

  color: var(--color-primary-100);
  font-weight: 500;
}

.base-autocomplete__popper .base-dropdown-option.is-hovering,
.base-autocomplete__popper .base-dropdown-option:hover,
.base-autocomplete__popper .highlighted > .base-dropdown-option {
  --menu-state-opacity: 0.08;

  background: transparent;
}

.base-autocomplete__popper .base-dropdown-option.is-selected.is-hovering,
.base-autocomplete__popper .base-dropdown-option.is-selected:hover,
.base-autocomplete__popper .highlighted > .base-dropdown-option.is-selected {
  --menu-state-opacity: 0.16;
}

.base-autocomplete__popper .base-dropdown-option:active:not(.is-disabled) {
  --menu-state-opacity: 0.2;
}

.base-autocomplete__popper .base-dropdown-option.is-disabled {
  --menu-state-opacity: 0;

  color: var(--color-text-main-100);
  opacity: 0.38;
}

.base-autocomplete__popper .el-autocomplete-suggestion__list li {
  padding: 0;
}

.base-autocomplete__popper .el-autocomplete-suggestion__list li.highlighted,
.base-autocomplete__popper .el-autocomplete-suggestion__list li:hover {
  background: transparent;
}
</style>
