<script setup lang="ts">
import { ElOption, ElSelect } from 'element-plus';
import { h } from 'vue';
import 'element-plus/es/components/select/style/css';

import BaseIcon from './BaseIcon.vue';

import type { Icons } from '@/types/icons';

defineOptions({ inheritAttrs: false });

type Props = {
  options: readonly {
    value: string;
    label: string;
    disabled?: boolean;
  }[];
  variant?: 'colored' | 'monochrome';
  placeholder?: string;
  showIcon?: boolean;
  icon?: Icons;
  showTrigger?: boolean;
  popperClass?: string;
};

const props = withDefaults(defineProps<Props>(), {
  variant: 'colored',
  placeholder: 'Placeholder',
  showIcon: true,
  icon: 'global',
  showTrigger: true,
  popperClass: '',
});

const model = defineModel<string>({ required: true });

const triggerIcon = () => h(BaseIcon, { name: 'dropdown-trigger' });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="model"
    class="base-select"
    :class="`base-select--${props.variant}`"
    :placeholder="props.placeholder"
    :suffix-icon="props.showTrigger ? triggerIcon : ''"
    :popper-class="`base-select__popper ${props.popperClass}`"
    :multiple="false"
    :clearable="false"
    :show-arrow="false"
    :offset="4"
  >
    <template v-if="props.showIcon" #prefix>
      <BaseIcon :name="props.icon" class="base-select__icon" />
    </template>

    <ElOption
      v-for="option in props.options"
      :key="option.value"
      class="base-dropdown-option"
      :value="option.value"
      :label="option.label"
      :disabled="option.disabled"
    />
  </ElSelect>
</template>

<style scoped>
.base-select {
  --select-background: var(--color-surface-secondary-100);
  --select-border: var(--color-primary-100);
  --select-text: var(--color-text-main-100);
  --select-placeholder: var(--color-text-secondary-100);
  --el-color-primary: var(--color-primary-100);
  --el-font-family: inherit;

  width: 197px;
  max-width: 100%;
  font-family: inherit;
}

.base-select--monochrome {
  --select-background: var(--color-surface-main-20);
  --select-border: var(--color-surface-main-100);
  --select-text: var(--color-text-alt-100);
  --select-placeholder: var(--color-text-alt-50);
}

.base-select :deep(.el-select__wrapper) {
  min-height: 50px;
  gap: var(--space-12);
  padding: var(--space-8) var(--space-12);
  border: 0;
  border-bottom: 2px solid var(--select-border);
  border-radius: var(--rounding-base) var(--rounding-base) 0 0;
  background-color: var(--select-background);
  box-shadow: none;
  color: var(--select-text);
  font-size: var(--font-base-size);
  font-weight: 400;
  line-height: var(--font-base-line);
}

.base-select :deep(.el-select__wrapper.is-focused) {
  outline: 2px solid var(--select-border);
  outline-offset: 2px;
}

.base-select :deep(.el-select__wrapper.is-disabled) {
  cursor: not-allowed;
  opacity: 0.5;
}

.base-select :deep(.el-select__selected-item),
.base-select :deep(.el-select__input) {
  color: var(--select-text);
  font: inherit;
}

.base-select :deep(.el-select__placeholder.is-transparent) {
  color: var(--select-placeholder);
}

.base-select :deep(.el-select__prefix),
.base-select :deep(.el-select__suffix) {
  flex: none;
  gap: var(--space-12);
  color: var(--select-text);
}

.base-select :deep(.el-select__caret) {
  width: var(--space-32);
  height: var(--space-32);
  color: var(--select-text);
}

.base-select :deep(.el-select__caret .base-icon) {
  width: var(--space-32);
  height: var(--space-32);
}

.base-select__icon {
  display: block;
  width: var(--space-32);
  height: var(--space-32);
}

.base-select--colored .base-select__icon {
  color: var(--color-primary-100);
}
</style>

<style>
/* The menu is teleported to body, so its styles are global. */
.base-select__popper.el-popper.is-pure {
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

.base-select__popper .el-select-dropdown__list {
  padding: var(--space-8) 0;
}

.base-select__popper .el-select-dropdown__wrap {
  max-height: 17.5rem;
  padding: 0;
}

.base-select__popper .base-dropdown-option {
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

.base-select__popper .base-dropdown-option::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: var(--color-primary-100);
  opacity: var(--menu-state-opacity);
  pointer-events: none;
  content: '';
}

.base-select__popper .base-dropdown-option.is-selected {
  --menu-state-opacity: 0.12;

  color: var(--color-primary-100);
  font-weight: 500;
}

.base-select__popper .base-dropdown-option.is-hovering,
.base-select__popper .base-dropdown-option:hover {
  --menu-state-opacity: 0.08;

  background: transparent;
}

.base-select__popper .base-dropdown-option.is-selected.is-hovering,
.base-select__popper .base-dropdown-option.is-selected:hover {
  --menu-state-opacity: 0.16;
}

.base-select__popper .base-dropdown-option:active:not(.is-disabled) {
  --menu-state-opacity: 0.2;
}

.base-select__popper .base-dropdown-option.is-disabled {
  --menu-state-opacity: 0;

  color: var(--color-text-main-100);
  opacity: 0.38;
}

.base-select__popper .el-select-dropdown__empty,
.base-select__popper .el-select-dropdown__loading {
  padding: var(--space-16);
  color: var(--color-text-secondary-100);
  font-size: var(--font-base-size);
  line-height: var(--font-base-line);
}
</style>
