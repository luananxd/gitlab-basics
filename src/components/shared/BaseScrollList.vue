<script setup lang="ts">
import { onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';

type Props = {
  label: string;
};

const props = defineProps<Props>();

const viewport = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);
let observer: ResizeObserver | undefined;

/** Detects the physical content edges consistently in LTR and RTL layouts. */
function updateOverflow() {
  if (!viewport.value || !content.value) return;

  const outer = viewport.value.getBoundingClientRect();
  const inner = content.value.getBoundingClientRect();
  // The tolerance prevents gradient flicker caused by subpixel rounding.
  canScrollLeft.value = inner.left < outer.left - 1;
  canScrollRight.value = inner.right > outer.right + 1;
}

onMounted(() => {
  updateOverflow();
  window.addEventListener('resize', updateOverflow);
  if (typeof ResizeObserver === 'undefined' || !viewport.value || !content.value) return;

  observer = new ResizeObserver(updateOverflow);
  observer.observe(viewport.value);
  observer.observe(content.value);
});
onUpdated(updateOverflow);
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener('resize', updateOverflow);
});
</script>

<template>
  <div
    class="base-scroll-list"
    :class="{ 'base-scroll-list--left': canScrollLeft, 'base-scroll-list--right': canScrollRight }"
  >
    <div
      ref="viewport"
      class="base-scroll-list__viewport"
      role="region"
      :aria-label="props.label"
      tabindex="0"
      @scroll.passive="updateOverflow"
    >
      <div ref="content" class="base-scroll-list__content"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.base-scroll-list {
  position: relative;
  min-inline-size: 0;
}

.base-scroll-list::before,
.base-scroll-list::after {
  position: absolute;
  z-index: 1;
  inset-block: 0;
  inline-size: var(--space-32);
  opacity: 0;
  transition: opacity 180ms ease;
  pointer-events: none;
  content: '';
}

.base-scroll-list::before {
  left: 0;
  background: linear-gradient(to right, var(--color-surface-main-100), transparent);
}

.base-scroll-list::after {
  right: 0;
  background: linear-gradient(to left, var(--color-surface-main-100), transparent);
}

.base-scroll-list--left::before,
.base-scroll-list--right::after {
  opacity: 1;
}

.base-scroll-list__viewport {
  overflow-x: auto;
  padding-block: var(--space-4);
  scrollbar-width: none;
  scroll-behavior: smooth;
}

.base-scroll-list__viewport::-webkit-scrollbar {
  display: none;
}

.base-scroll-list__viewport:focus-visible {
  outline: 2px solid var(--color-primary-100);
  outline-offset: var(--space-4);
}

.base-scroll-list__content {
  inline-size: max-content;
  min-inline-size: 100%;
}

@media (prefers-reduced-motion: reduce) {
  .base-scroll-list::before,
  .base-scroll-list::after {
    transition: none;
  }

  .base-scroll-list__viewport {
    scroll-behavior: auto;
  }
}
</style>
