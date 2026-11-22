<script lang="ts" setup>
const CURRENT_YEAR = new Date().getFullYear()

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
]
</script>

<template>
  <div class="main-layout">
    <div class="main-layout__header header__cnt">
      <header class="header">
        <div class="header__wrapper">
          <img
            class="header__logo"
            src="@images/logo.svg"
            alt="Weathever"
            width="115"
            height="28"
            loading="lazy"
          />
        </div>
      </header>
    </div>

    <div class="main-layout__content content__cnt">
      <main class="content">
        <div class="content__wrapper">
          <slot />
        </div>
      </main>
    </div>
    <div class="footer__cnt">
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
    </div>
  </div>
</template>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
  min-width: 100dvw;
  min-height: 100dvh;
}

.main-layout__header {
  position: sticky;
  inset-block-start: 0;
  inset-inline: 0;
}

.main-layout__content {
  flex-grow: 1;
}

.content__cnt {
  container-name: main;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}

.content {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  padding-block: var(--space-64);
  padding-inline: var(--space-120);
}

.content__wrapper {
  width: 100%;
  max-width: 1440px;
  margin-inline: auto;
}

@container main (width < 1280px) {
  .content {
    padding-block: var(--space-48);
    padding-inline: var(--space-80);
  }

  .content__wrapper {
    max-width: 1080px;
  }
}

@container main (width < 1024px) {
  .content {
    padding-block: var(--space-32);
    padding-inline: var(--space-20);
  }

  .content__wrapper {
    max-width: 920px;
  }
}

.header__cnt {
  container-name: header;
  container-type: inline-size;
}

.header {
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
  max-width: 1440px;
  margin-inline: auto;
}

@container header (width < 1280px) {
  .header {
    padding-inline: var(--space-80);
  }

  .header__wrapper {
    max-width: 1080px;
  }
}

@container header (width < 1024px) {
  .header {
    min-height: auto;
    padding-block: var(--space-16);
    padding-inline: var(--space-20);
  }

  .header__wrapper {
    max-width: 920px;
  }
}

.footer__cnt {
  container-name: footer;
  container-type: inline-size;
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
  max-width: 1440px;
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

@container footer (width < 1280px) {
  .footer {
    padding-inline: var(--space-80);
  }

  .footer__wrapper {
    max-width: 1080px;
  }
}

@container footer (width < 1024px) {
  .footer {
    padding-block: var(--space-16);
    padding-inline: var(--space-20);
  }

  .footer__wrapper {
    max-width: 920px;
    flex-direction: column;
    gap: var(--space-8);
  }
}
</style>
