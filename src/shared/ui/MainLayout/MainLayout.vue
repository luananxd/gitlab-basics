<script setup lang="ts">
import { ElConfigProvider } from 'element-plus'
import en from 'element-plus/es/locale/lang/en'
import MainLayoutFooter from './MainLayoutFooter.vue'
import MainLayoutHeader from './MainLayoutHeader.vue'
</script>

<template>
  <ElConfigProvider :locale="en">
    <div class="main-layout">
      <a class="skip-link" href="#main-content">Skip to main content</a>
      <MainLayoutHeader />
      <main id="main-content" class="main-layout__content" tabindex="-1" aria-label="Main content">
        <slot />
      </main>
      <MainLayoutFooter />
    </div>
  </ElConfigProvider>
</template>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
  width: min(100% - 96px, 1240px);
  min-height: 100vh;
  min-height: 100dvh;
  margin-inline: auto;
}

.main-layout__content {
  flex: 1;
  min-width: 0;
  padding-block: 32px;
  outline: none;
}

.skip-link {
  position: fixed;
  z-index: 10;
  top: 12px;
  left: 16px;
  padding: 12px 20px;
  transform: translateY(-160%);
  border-radius: 16px;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.skip-link:focus {
  transform: translateY(0);
}

@media (max-width: 900px) {
  .main-layout {
    width: calc(100% - 48px);
  }
}

@media (max-width: 540px) {
  .main-layout {
    width: calc(100% - 32px);
  }
}
</style>
