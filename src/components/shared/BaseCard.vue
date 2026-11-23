<script setup lang="ts">
import { useId } from 'vue';

type Props = {
  title: string;
};

const props = defineProps<Props>();

const headingId = useId();
</script>

<template>
  <section class="base-card" :aria-labelledby="headingId">
    <h2 :id="headingId" class="base-card__title">{{ props.title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.base-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
  min-inline-size: 0;
  padding: var(--space-24);
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-main-100);
  color: var(--color-text-main-100);
  box-shadow: var(--shadow-level-2);
  overflow-wrap: anywhere;
}

.base-card__title {
  margin: 0;
  font-size: var(--font-h3-size);
  font-weight: 700;
  line-height: var(--font-h3-line);
}

@media (--mobile) {
  .base-card {
    padding: var(--space-16);
  }
}
</style>
