<script setup lang="ts">
import type { Icons } from '@/types/icons'

defineProps<{
  name: Icons
  label?: string
}>()
</script>

<template>
  <svg
    class="base-icon"
    viewBox="0 0 32 32"
    focusable="false"
    :role="label ? 'img' : undefined"
    :aria-hidden="label ? undefined : true"
    :aria-label="label"
  >
    <use :href="`/__spritemap#icon-${name}`" />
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
