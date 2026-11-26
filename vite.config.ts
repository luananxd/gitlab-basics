import path from 'path';

import VitePluginSvgSpritemap from '@spiriit/vite-plugin-svg-spritemap';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { imagetools } from 'vite-imagetools';
import { watch } from 'vite-plugin-watch';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    imagetools({
      defaultDirectives: (url) =>
        new URLSearchParams(
          url.searchParams.has('responsive')
            ? {
                w: '320;480;640;960;1280;1536',
                format: 'avif;webp;jpeg',
                quality: '70',
                as: 'picture',
              }
            : {},
        ),
    }),
    VitePluginSvgSpritemap('src/assets/icons/*.svg', {
      prefix: 'icon-',
      output: { view: false },
      types: 'src/types/icons.ts',
    }),
    watch({
      pattern: 'src/types/icons.ts',
      command: 'npm run icons:format',
      timeout: 0,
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
