import { configureVueProject, defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import { globalIgnores } from 'eslint/config';
import skipFormatting from 'eslint-config-prettier/flat';
import importX from 'eslint-plugin-import-x';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

import projectRules from './scripts/eslint-rules.js';

configureVueProject({ allowComponentTypeUnsafety: false, scriptLangs: ['ts', 'js'] });

export default defineConfigWithVueTs(
  globalIgnores(['dist/**', 'dist-ssr/**', 'coverage/**', 'assets/**', 'lessons/**', 'src/types/icons.ts']),
  { name: 'app/source-files', files: ['**/*.{vue,ts,js,mjs,cjs,mts,cts}'] },
  pluginVue.configs['flat/recommended-error'],
  vueTsConfigs.strictTypeChecked,
  skipFormatting,
  {
    name: 'app/conventions',
    plugins: { 'import-x': importX, project: projectRules },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-expect-error': 'allow-with-description',
          minimumDescriptionLength: 3,
        },
      ],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      '@typescript-eslint/strict-boolean-expressions': 'off',
      'arrow-body-style': 'off',
      curly: 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'IfStatement > :not(BlockStatement, ReturnStatement).consequent',
          message: 'Use braces unless the if body is a single return statement.',
        },
        {
          selector: 'IfStatement > BlockStatement.consequent[body.length=1] > ReturnStatement',
          message: 'Write a single return directly after if, without braces.',
        },
        {
          selector: 'IfStatement > :not(BlockStatement, IfStatement).alternate',
          message: 'Use braces for else bodies; else-if chains are allowed.',
        },
      ],
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'object', 'type'],
          pathGroups: [
            { pattern: '@components/**', group: 'internal', position: 'before' },
            { pattern: '@/components/**', group: 'internal', position: 'before' },
            { pattern: './**/*.vue', group: 'internal', position: 'before' },
            { pattern: '../**/*.vue', group: 'internal', position: 'before' },
            { pattern: '@/**', group: 'internal' },
          ],
          pathGroupsExcludedImportTypes: ['builtin', 'type'],
          alphabetize: { order: 'asc', caseInsensitive: true },
          named: true,
          'newlines-between': 'always',
        },
      ],
      'project/require-disable-description': 'error',
    },
  },
  {
    name: 'app/javascript-environments',
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: globals.node },
    rules: { 'no-undef': 'error' },
  },
  {
    name: 'app/browser-javascript',
    files: ['src/**/*.{js,mjs}'],
    languageOptions: { globals: globals.browser },
  },
  {
    name: 'app/vue-conventions',
    files: ['**/*.vue'],
    rules: {
      'project/local-component-types': 'error',
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/component-name-in-template-casing': ['error', 'PascalCase', { registeredComponentsOnly: false }],
      'vue/define-props-declaration': ['error', 'type-based'],
      'vue/define-emits-declaration': ['error', 'type-based'],
      'vue/html-self-closing': [
        'error',
        {
          // Prettier enforces self-closing void tags; Vue handles the other empty elements.
          html: { void: 'any', normal: 'always', component: 'always' },
          svg: 'always',
          math: 'always',
        },
      ],
      'vue/v-bind-style': ['error', 'shorthand'],
      'vue/v-on-style': ['error', 'shorthand'],
    },
  },
);
