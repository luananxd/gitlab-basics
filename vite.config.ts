import path from 'path';

import VitePluginSvgSpritemap from '@spiriit/vite-plugin-svg-spritemap';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    VitePluginSvgSpritemap('src/assets/icons/*.svg', {
      prefix: 'icon-',
      output: { view: false },
      types: 'src/types/icons.ts',
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@images': path.resolve(__dirname, './src/assets/images'),
      '@types': path.resolve(__dirname, './src/types'),
    },
  },
});
