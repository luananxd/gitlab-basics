import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import VitePluginSvgSpritemap from '@spiriit/vite-plugin-svg-spritemap'
import path from 'path'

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
      '@': path.resolve(__dirname, "./src"),
      '@components': path.resolve(__dirname, "./src/components"),
      '@images': path.resolve(__dirname, "./src/assets/images"),
      '@types': path.resolve(__dirname, "./src/types"),
    }
  }
})
