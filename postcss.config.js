import postcssGlobalData from '@csstools/postcss-global-data';
import autoprefixer from 'autoprefixer';
import postcssCustomMedia from 'postcss-custom-media';
import postcssImport from 'postcss-import';

export default {
  plugins: [
    postcssImport(),
    postcssGlobalData({
      files: ['./src/assets/styles/breakpoints.css'],
    }),
    postcssCustomMedia(),
    autoprefixer(),
  ],
};
