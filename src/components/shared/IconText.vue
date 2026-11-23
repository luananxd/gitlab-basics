<script setup lang="ts">
import BaseIcon from './BaseIcon.vue';

import type { Icons } from '@/types/icons';

type Props = {
  icon: Icons;
};

const props = defineProps<Props>();
</script>

<template>
  <span class="icon-text">
    <BaseIcon :name="props.icon" class="icon-text__icon" />
    <span class="icon-text__text"><slot /></span>
  </span>
</template>

<style scoped>
.icon-text {
  display: inline-flex;
  align-items: center;
  gap: var(--icon-text-gap, var(--space-8));
  min-inline-size: 0;
}

.icon-text__icon {
  color: var(--icon-text-color, currentColor);
  font-size: var(--icon-text-size, 1em);
  filter: var(--icon-text-shadow, none);
}

.icon-text__text {
  min-inline-size: 0;
}
</style>
