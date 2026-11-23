<script setup lang="ts">
import type { Icons } from '@/types/icons';

type Props = {
  name: Icons;
  label?: string;
};

const props = defineProps<Props>();
</script>

<template>
  <svg
    class="base-icon"
    viewBox="0 0 32 32"
    focusable="false"
    :role="props.label ? 'img' : undefined"
    :aria-hidden="props.label ? undefined : true"
    :aria-label="props.label"
  >
    <use :href="`/__spritemap#icon-${props.name}`" />
  </svg>
</template>

<style scoped>
.base-icon {
  display: inline-block;
  flex: none;
  width: 1em;
  height: 1em;
  fill: currentColor;
  vertical-align: middle;
}
</style>
