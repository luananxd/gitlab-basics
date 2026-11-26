<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import BaseDialog from '@components/shared/BaseDialog.vue';

const open = defineModel<boolean>({ required: true });

const { t } = useI18n();

const CURRENT_YEAR = new Date().getFullYear();
const licensesUrl = `${import.meta.env.BASE_URL}licenses/`;
</script>

<template>
  <BaseDialog v-model="open" :title="t('information.title')" :close-label="t('information.close')">
    <div class="project-information">
      <p>{{ t('information.description') }}</p>

      <section class="project-information__section">
        <h3>{{ t('information.projectLicense') }}</h3>
        <p>
          <a href="https://opensource.org/license/mit" target="_blank" rel="noopener noreferrer">MIT License</a>
          · © {{ CURRENT_YEAR }} Andrey Luzan
        </p>
        <p>{{ t('information.licenseNotice') }}</p>
      </section>

      <section class="project-information__section">
        <h3>{{ t('information.credits') }}</h3>
        <dl class="project-information__credits">
          <div>
            <dt>{{ t('information.font') }}</dt>
            <dd>
              <a href="https://fonts.google.com/specimen/Roboto" target="_blank" rel="noopener noreferrer">
                Roboto · Google Fonts
              </a>
              <a :href="`${licensesUrl}Roboto-OFL.txt`" target="_blank" rel="noopener noreferrer">
                SIL Open Font License 1.1
              </a>
            </dd>
          </div>
          <div>
            <dt>{{ t('information.icons') }}</dt>
            <dd>
              <a href="https://fonts.google.com/icons" target="_blank" rel="noopener noreferrer">
                Material Symbols · Google Fonts
              </a>
              <a :href="`${licensesUrl}Material-Symbols-Apache-2.0.txt`" target="_blank" rel="noopener noreferrer">
                Apache License 2.0
              </a>
            </dd>
          </div>
          <div>
            <dt>{{ t('information.weather') }}</dt>
            <dd>
              <a href="https://openweathermap.org/" target="_blank" rel="noopener noreferrer">OpenWeather API</a>
              <a href="https://openweathermap.org/guide" target="_blank" rel="noopener noreferrer">
                {{ t('information.apiTerms') }}
              </a>
            </dd>
          </div>
        </dl>
        <p>{{ t('information.weatherNotice') }}</p>
      </section>
    </div>
  </BaseDialog>
</template>

<style scoped>
.project-information,
.project-information__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.project-information {
  gap: var(--space-24);
}

.project-information p,
.project-information h3,
.project-information dl,
.project-information dd {
  margin: 0;
}

.project-information h3 {
  font-size: inherit;
  font-weight: var(--font-weight-bold);
  line-height: inherit;
}

.project-information a {
  color: var(--color-primary-100);
}

.project-information__credits {
  display: flex;
  flex-direction: column;
  gap: var(--space-16);
}

.project-information__credits dt {
  margin-block-end: var(--space-4);
  color: var(--color-text-secondary-100);
}

.project-information__credits dd {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
