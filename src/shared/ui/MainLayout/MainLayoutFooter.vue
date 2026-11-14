<template>
  <footer class="layout-footer">
    <span>Weatherly</span>
    <nav aria-label="Social profiles">
      <ul class="layout-footer__links">
        <li v-for="profile in ['GitLab', 'GitHub', 'LinkedIn']" :key="profile">
          <a
            href="#"
            aria-disabled="true"
            :aria-label="`${profile} profile (placeholder)`"
            @click.prevent
            >{{ profile }}</a
          >
        </li>
      </ul>
    </nav>
  </footer>
</template>

<style scoped>
.layout-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px 24px;
  padding-block: 20px;
  border-top: 1px solid var(--color-outline-variant);
  color: var(--color-on-surface-variant);
  font-size: 13px;
  line-height: 1.7;
}

.layout-footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.layout-footer__links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  text-decoration: none;
}

.layout-footer__links a:hover {
  text-decoration: underline;
}
</style>
