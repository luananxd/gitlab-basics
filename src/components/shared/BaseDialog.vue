<script setup lang="ts">
import { ElDialog } from 'element-plus';
import 'element-plus/es/components/dialog/style/css';

type Props = {
  title: string;
  closeLabel: string;
};

const props = defineProps<Props>();
const open = defineModel<boolean>({ required: true });
</script>

<template>
  <ElDialog
    v-model="open"
    class="base-dialog"
    :modal-class="['base-dialog-overlay', { 'base-dialog-overlay--open': open }]"
    :show-close="false"
    align-center
    append-to-body
  >
    <template #header="{ titleId }">
      <h2 :id="titleId" class="base-dialog__title">{{ props.title }}</h2>
    </template>

    <slot />

    <template #footer>
      <button class="base-dialog__close" type="button" @click="open = false">{{ props.closeLabel }}</button>
    </template>
  </ElDialog>
</template>

<style>
.base-dialog-overlay {
  background-color: var(--color-surface-backdrop-30);
}

.base-dialog.el-dialog {
  --el-dialog-width: 40.625rem;
  --el-dialog-padding-primary: var(--space-24);
  --el-dialog-bg-color: var(--color-surface-main-100);
  --el-dialog-box-shadow: var(--shadow-level-1);
  --el-dialog-border-radius: var(--rounding-base);

  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  max-inline-size: calc(100% - var(--space-32));
  max-block-size: calc(100dvh - var(--space-32));
  color: var(--color-text-main-100);
  text-align: start;
}

.base-dialog .el-dialog__header,
.base-dialog .el-dialog__footer {
  flex: none;
  padding: 0;
}

.base-dialog__title {
  margin: 0;
  font-size: var(--font-h2-size);
  font-weight: var(--font-weight-bold);
  line-height: var(--font-h2-line);
}

.base-dialog .el-dialog__body {
  min-block-size: 0;
  overflow: auto;
  padding: var(--space-10);
  color: inherit;
  font-size: var(--font-base-size);
  line-height: var(--font-base-line);
  overflow-wrap: anywhere;
}

.base-dialog .el-dialog__footer {
  display: flex;
  justify-content: flex-end;
}

.base-dialog__close {
  border: 0;
  padding: var(--space-8) 0;
  background: transparent;
  color: var(--color-primary-100);
  font: inherit;
  font-weight: var(--font-weight-bold);
  text-transform: uppercase;
  cursor: pointer;
}

.base-dialog__close:focus-visible,
.base-dialog a:focus-visible {
  outline: 2px solid var(--color-primary-100);
  outline-offset: 2px;
}

@media (--desktop) {
  .base-dialog.el-dialog {
    min-inline-size: 40.625rem;
  }
}

@media (--mobile) {
  .base-dialog.el-dialog {
    --el-dialog-padding-primary: var(--space-16);
  }

  .base-dialog .el-dialog__body {
    padding: 0;
    scrollbar-width: none;
  }

  /* Element Plus reserves desktop scrollbar space through an inline body width. */
  body.el-popup-parent--hidden:has(> .base-dialog-overlay--open) {
    width: 100% !important;
  }
}
</style>
