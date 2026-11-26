<script setup lang="ts">
import { ElConfigProvider } from 'element-plus';
import ar from 'element-plus/es/locale/lang/ar';
import de from 'element-plus/es/locale/lang/de';
import en from 'element-plus/es/locale/lang/en';
import fr from 'element-plus/es/locale/lang/fr';
import ru from 'element-plus/es/locale/lang/ru';
import zh from 'element-plus/es/locale/lang/zh-cn';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseAutocomplete from '@components/shared/BaseAutocomplete.vue';
import BaseSelect from '@components/shared/BaseSelect.vue';

import { useLanguage } from '@/hooks/useLanguage';
import { getDemoLocationOptions } from '@/libs/locations';

import type { MeasurementSystem } from '@/libs/units';

const measurementSystem = defineModel<MeasurementSystem>('measurementSystem', { required: true });
const location = defineModel<string>('location', { required: true });

const { t } = useI18n();
const { locale, setLanguage } = useLanguage();

const elementLocales = { en, fr, de, ar, zh, ru };

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'ru', label: 'Русский' },
  { value: 'ar', label: 'العربية' },
  { value: 'zh', label: '中文' },
];

const elementLocale = computed(() => elementLocales[locale.value]);
const locationOptions = computed(() => getDemoLocationOptions(locale.value));
const unitOptions = computed(() => [
  { value: 'international', label: t('settings.international') },
  { value: 'imperial', label: t('settings.imperial') },
]);

function changeMeasurementSystem(value: string | number | undefined) {
  if (value !== 'international' && value !== 'imperial') return;

  measurementSystem.value = value;
}
</script>

<template>
  <ElConfigProvider :locale="elementLocale">
    <div class="weather-settings-cnt">
      <section class="weather-settings" :aria-label="t('settings.title')">
        <BaseAutocomplete
          v-model="location"
          class="weather-settings__location"
          :options="locationOptions"
          :label="t('settings.location')"
          :placeholder="t('settings.searchLocation')"
          :no-results-text="t('settings.noLocations')"
        />
        <BaseSelect
          class="weather-settings__units"
          :model-value="measurementSystem"
          :options="unitOptions"
          :aria-label="t('settings.units')"
          icon="temperature"
          @update:model-value="changeMeasurementSystem"
        />
        <BaseSelect
          :model-value="locale"
          class="weather-settings__language"
          :options="languageOptions"
          :aria-label="t('settings.language')"
          @update:model-value="setLanguage"
        />
      </section>
    </div>
  </ElConfigProvider>
</template>

<style scoped>
.weather-settings-cnt {
  container-name: weather-settings;
  container-type: inline-size;
  min-inline-size: 0;
}

.weather-settings {
  display: flex;
  flex-wrap: wrap;
  align-items: start;
  gap: 0.625rem;
}

.weather-settings__location {
  inline-size: 275px;
}

.weather-settings__units {
  inline-size: 220px;
}

.weather-settings__language {
  inline-size: 175px;
}

@container weather-settings (width < 770px) {
  .weather-settings__location,
  .weather-settings__units,
  .weather-settings__language {
    flex: 1 0 250px;
    inline-size: auto;
    min-inline-size: 0;
    max-inline-size: 380px;
  }
}
</style>
