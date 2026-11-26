<script lang="ts" setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import BaseIcon from '@components/shared/BaseIcon.vue';

import ProjectInformationDialog from './ProjectInformationDialog.vue';

const { t } = useI18n();

const informationOpen = ref(false);

const CURRENT_YEAR = new Date().getFullYear();

const CONTACT_LINKS = [
  {
    title: 'Github',
    href: 'https://github.com/luananxd',
  },
  {
    title: 'Gitlab',
    href: 'https://gitlab.com/luananxd',
  },
  {
    title: 'LinkedIn',
    href: 'https://www.linkedin.com/in/luananxd',
  },
];
</script>

<template>
  <div class="main-layout">
    <header class="header">
      <div class="header__wrapper">
        <img class="header__logo" src="@images/logo.svg" alt="Weathever" width="115" height="28" loading="lazy" />
        <button
          class="header__help"
          type="button"
          :aria-label="t('information.help')"
          :title="t('information.help')"
          aria-haspopup="dialog"
          @click="informationOpen = true"
        >
          <BaseIcon name="help" />
        </button>
      </div>
    </header>

    <main class="content">
      <div class="content__wrapper">
        <slot />
      </div>
    </main>

    <footer class="footer">
      <div class="footer__wrapper">
        <p class="footer__author">© Andrey Luzan. {{ CURRENT_YEAR }}.</p>

        <ul class="footer__links">
          <li v-for="link in CONTACT_LINKS" :key="link.href">
            <a :href="link.href" target="_blank" class="footer__link">{{ link.title }}</a>
          </li>
        </ul>
      </div>
    </footer>

    <ProjectInformationDialog v-model="informationOpen" />
  </div>
</template>

<style scoped>
.main-layout {
  --container-max-width: 1440px;

  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.content {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  padding-block: var(--space-64);
  padding-inline: var(--space-120);
}

.content__wrapper {
  display: flex;
  flex-direction: column;
  gap: var(--space-32);
  width: 100%;
  max-width: var(--container-max-width);
  margin-inline: auto;
}

@media (--tablet) {
  .main-layout {
    --container-max-width: 1080px;
  }

  .content {
    padding-block: var(--space-48);
    padding-inline: var(--space-80);
  }
}

@media (--mobile) {
  .main-layout {
    --container-max-width: 920px;
  }

  .content {
    padding-block: var(--space-32);
    padding-inline: var(--space-20);
  }

  .content__wrapper {
    gap: var(--space-20);
  }
}

.header {
  position: sticky;
  z-index: 1;
  inset-block-start: 0;
  inset-inline: 0;
  min-height: 5rem;
  padding-block: var(--space-24);
  padding-inline: var(--space-120);
  background-color: var(--color-primary-100);
  box-shadow: var(--shadow-level-1);
}

.header__wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-32);
  width: 100%;
  max-width: var(--container-max-width);
  margin-inline: auto;
}

.header__help {
  display: grid;
  flex: none;
  place-items: center;
  inline-size: var(--space-32);
  block-size: var(--space-32);
  border: 0;
  border-radius: var(--rounding-round);
  padding: 0;
  background: transparent;
  color: var(--color-text-alt-100);
  font-size: var(--space-32);
  cursor: pointer;
}

.header__help:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: var(--space-4);
}

@media (--tablet) {
  .header {
    padding-inline: var(--space-80);
  }
}

@media (--mobile) {
  .header {
    min-height: auto;
    padding-block: var(--space-16);
    padding-inline: var(--space-20);
  }
}

.footer {
  padding-block: var(--space-24);
  padding-inline: var(--space-120);
  background-color: var(--color-surface-secondary-100);
}

.footer__wrapper {
  display: flex;
  justify-content: space-between;
  gap: var(--space-32);
  width: 100%;
  max-width: var(--container-max-width);
  margin-inline: auto;
}

.footer__author {
  margin: 0;
}

.footer__links {
  display: flex;
  align-items: center;
  gap: var(--space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.footer__link {
  color: var(--color-primary-100);
}

@media (--tablet) {
  .footer {
    padding-inline: var(--space-80);
  }
}

@media (--mobile) {
  .footer {
    padding-block: var(--space-16);
    padding-inline: var(--space-20);
  }

  .footer__wrapper {
    flex-direction: column;
    gap: var(--space-8);
  }
}
</style>
