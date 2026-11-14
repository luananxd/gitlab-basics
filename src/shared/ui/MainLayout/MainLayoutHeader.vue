<script setup lang="ts">
import sunnyIcon from './assets/wb-sunny.svg'
</script>

<template>
  <header class="layout-header">
    <span class="layout-header__mark" aria-hidden="true">
      <img :src="sunnyIcon" alt="" width="28" height="28" />
    </span>
    <p class="layout-header__name">Weatherly</p>
  </header>
</template>

<style scoped>
.layout-header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 100px;
  padding-block: 20px;
  border-bottom: 1px solid var(--color-outline-variant);
}

.layout-header__mark {
  display: grid;
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 16px;
  background: var(--color-primary-container);
}

.layout-header__name {
  font-size: 23px;
  font-weight: 650;
  letter-spacing: -0.9px;
}
</style>
