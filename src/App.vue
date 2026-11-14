<script setup lang="ts">
import { ElConfigProvider } from 'element-plus'
import en from 'element-plus/es/locale/lang/en'
</script>

<template>
  <ElConfigProvider :locale="en">
    <main>
      <h1>Weather</h1>
      <p>Project setup is ready.</p>
    </main>
  </ElConfigProvider>
</template>
