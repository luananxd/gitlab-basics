import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/units/**/*.test.ts'],
    reporters: ['default', ['junit', { outputFile: 'test-reports/unit.xml' }]],
  },
});
