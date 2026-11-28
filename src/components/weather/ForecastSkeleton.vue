<script setup lang="ts">
type Props = {
  variant: 'day' | 'overview' | 'hour' | 'chart';
};

const props = defineProps<Props>();
</script>

<template>
  <div v-if="props.variant === 'day'" class="skeleton-day" aria-hidden="true">
    <span class="skeleton-mark skeleton-icon" />
    <span class="skeleton-mark skeleton-line" />
    <span class="skeleton-mark skeleton-line skeleton-day__temperature" />
  </div>

  <div v-else-if="props.variant === 'overview'" class="skeleton-overview" aria-hidden="true">
    <div class="skeleton-overview__card">
      <div class="skeleton-mark skeleton-overview__image" />
      <div class="skeleton-overview__body">
        <div class="skeleton-overview__summary">
          <span class="skeleton-mark skeleton-overview__temperature" />
          <div class="skeleton-overview__description">
            <span class="skeleton-mark skeleton-line" />
            <span class="skeleton-mark skeleton-line" />
          </div>
        </div>
        <div class="skeleton-overview__stats">
          <div v-for="n in 6" :key="n" class="skeleton-overview__stat">
            <span class="skeleton-mark skeleton-icon" />
            <span class="skeleton-mark skeleton-line" />
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="props.variant === 'hour'" class="skeleton-hour" aria-hidden="true">
    <span class="skeleton-mark skeleton-line" />
    <span class="skeleton-mark skeleton-icon" />
    <div class="skeleton-hour__details">
      <span class="skeleton-mark skeleton-line" />
      <span class="skeleton-mark skeleton-line" />
    </div>
  </div>

  <div v-else class="skeleton-chart" aria-hidden="true">
    <span v-for="n in 8" :key="n" class="skeleton-mark skeleton-chart__bar" />
  </div>
</template>

<style scoped>
.skeleton-mark {
  display: block;
  border-radius: var(--rounding-base);
  background-color: var(--color-surface-secondary-100);
}

@media (prefers-reduced-motion: no-preference) {
  .skeleton-mark {
    animation: pulse 1.6s ease-in-out infinite alternate;
    animation-play-state: var(--skeleton-play-state, paused);
  }
}

@keyframes pulse {
  to {
    opacity: 0.5;
  }
}

.skeleton-line {
  inline-size: var(--space-32);
  max-inline-size: 100%;
  block-size: var(--space-12);
}

.skeleton-icon {
  flex: none;
  inline-size: var(--space-32);
  block-size: var(--space-32);
  border-radius: 50%;
}

.skeleton-day,
.skeleton-hour,
.skeleton-overview__card {
  border-radius: var(--rounding-base);
  background: var(--color-surface-main-100);
  box-shadow: var(--shadow-level-2);
}

.skeleton-day {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-12);
  padding: var(--space-16);
}

@container forecast-day (width < 150px) {
  .skeleton-day__temperature {
    display: none;
  }
}

@container forecast-day (width < 120px) {
  .skeleton-day {
    min-block-size: calc(var(--space-24) + var(--font-base-line));
    padding-block: var(--space-12);
  }

  .skeleton-day .skeleton-icon {
    display: none;
  }
}

.skeleton-overview {
  container: overview / inline-size;
}

.skeleton-overview__card {
  display: grid;
  overflow: hidden;
}

.skeleton-overview__body {
  container: skeleton-readings / inline-size;
}

.skeleton-overview__image {
  min-block-size: 140px;
  border-radius: 0;
}

.skeleton-overview__summary,
.skeleton-overview__stats {
  display: grid;
  align-items: center;
  gap: var(--space-16);
  padding: var(--space-16);
}

.skeleton-overview__summary {
  grid-template-columns: auto 1fr;
  min-block-size: calc(4.5rem + 2 * var(--space-16));
}

.skeleton-overview__temperature {
  inline-size: 5.5rem;
  block-size: var(--space-48);
}

.skeleton-overview__description,
.skeleton-hour__details {
  display: grid;
  gap: var(--space-8);
}

.skeleton-overview__description .skeleton-line {
  inline-size: 9rem;
}

.skeleton-overview__description .skeleton-line:last-child {
  inline-size: 6rem;
}

.skeleton-overview__stats {
  gap: var(--space-12);
  border-block-start: 2px solid var(--color-surface-secondary-100);
}

.skeleton-overview__stat {
  display: flex;
  align-items: center;
  gap: var(--space-12);
}

.skeleton-overview__stat .skeleton-icon {
  inline-size: var(--stat-icon-size, var(--space-24));
  block-size: var(--stat-icon-size, var(--space-24));
}

.skeleton-overview__stat .skeleton-line {
  inline-size: 55%;
}

@container overview (width >= 438px) {
  .skeleton-overview__image {
    min-block-size: 280px;
  }

  .skeleton-overview__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: var(--space-24);
    gap: var(--space-16);
    min-block-size: calc(4.5rem + 2 * var(--space-24));
  }
}

@container skeleton-readings (width >= 26.5rem) {
  .skeleton-overview__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container skeleton-readings (width >= 30rem) {
  .skeleton-overview__stats {
    padding: var(--space-24);
    gap: var(--space-16);
    --stat-icon-size: var(--space-32);
  }
}

@container overview (width >= 800px) {
  .skeleton-overview__card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.skeleton-hour {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-16);
  min-inline-size: 7rem;
  min-block-size: 10.75rem;
  padding: var(--space-24) var(--space-12);
  box-shadow: var(--shadow-level-3);
}

.skeleton-hour > .skeleton-line {
  inline-size: var(--space-64);
}

.skeleton-chart {
  display: flex;
  flex: 1 1 0;
  align-items: end;
  gap: var(--space-12);
  min-block-size: 15rem;
  background: repeating-linear-gradient(to top, var(--color-surface-secondary-100) 0 1px, transparent 1px 25%);
}

.skeleton-chart__bar {
  flex: 1;
  block-size: 24%;
  border-radius: var(--rounding-base) var(--rounding-base) 0 0;
}

.skeleton-chart__bar:nth-child(3n + 1) {
  block-size: 16%;
}

.skeleton-chart__bar:nth-child(4n) {
  block-size: 34%;
}
</style>
