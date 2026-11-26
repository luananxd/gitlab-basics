<script setup lang="ts">
import { ElAutocomplete } from 'element-plus';
import { computed, ref, watch } from 'vue';
import 'element-plus/es/components/autocomplete/style/css';
import '@/assets/styles/dropdown.css';

import BaseIcon from './BaseIcon.vue';

import type { Icons } from '@/types/icons';

defineOptions({ inheritAttrs: false });

type Props = {
  options: readonly { value: string; label: string; search?: string }[];
  label: string;
  placeholder?: string;
  icon?: Icons;
  noResultsText: string;
};

type Suggestion = { value: string; id: string };

const props = withDefaults(defineProps<Props>(), { placeholder: '', icon: 'location' });
const model = defineModel<string>({ required: true });

const query = ref('');
const noResults = ref(false);

const selectedLabel = computed(() => props.options.find((option) => option.value === model.value)?.label ?? '');

watch(
  selectedLabel,
  (label) => {
    query.value = label;
    noResults.value = false;
  },
  { immediate: true },
);

function search(queryString: string, callback: (suggestions: Suggestion[]) => void) {
  const term = queryString.trim().toLocaleLowerCase();
  const options = props.options.filter((option) =>
    `${option.label} ${option.search ?? ''}`.toLocaleLowerCase().includes(term),
  );
  noResults.value = options.length === 0;
  callback(options.map((option) => ({ value: option.label, id: option.value })));
}

function select(item: unknown) {
  if (!item || typeof item !== 'object' || !('id' in item) || typeof item.id !== 'string') return;

  const option = props.options.find((option) => option.value === item.id);
  if (!option) return;

  model.value = option.value;
  query.value = option.label;
  noResults.value = false;
}

function restoreSelection() {
  query.value = selectedLabel.value;
  noResults.value = false;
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
      :debounce="0"
      :show-arrow="false"
      :popper-options="{ modifiers: [{ name: 'offset', options: { offset: [0, 4] } }] }"
      :select-when-unmatched="false"
      fit-input-width
      popper-class="base-dropdown-popper base-autocomplete__popper"
      @select="select"
      @blur="restoreSelection"
    >
      <template #prefix><BaseIcon :name="props.icon" class="base-autocomplete__icon" /></template>
      <template #suffix><BaseIcon name="dropdown-trigger" class="base-autocomplete__trigger" /></template>
      <template #default="{ item }">
        <span class="base-dropdown-option" :class="{ 'is-selected': item.id === model }">{{ item.value }}</span>
      </template>
    </ElAutocomplete>
    <p v-if="noResults" class="base-autocomplete__empty text text--secondary" role="status">
      {{ props.noResultsText }}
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
.base-autocomplete__popper .el-autocomplete-suggestion__list li {
  padding: 0;
}

.base-autocomplete__popper .el-autocomplete-suggestion__list li.highlighted,
.base-autocomplete__popper .el-autocomplete-suggestion__list li:hover {
  background: transparent;
}
</style>
