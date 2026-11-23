import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, it, test } from 'node:test';

import { ESLint, RuleTester } from 'eslint';
import pluginVue from 'eslint-plugin-vue';
import { format, resolveConfig } from 'prettier';
import tseslint from 'typescript-eslint';

import projectRules from './eslint-rules.js';

const projectDirectory = path.resolve(import.meta.dirname, '..');
const vueConfig = pluginVue.configs['flat/base'].find((config) => config.languageOptions?.parser);

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: vueConfig.languageOptions.parser,
    parserOptions: { parser: tseslint.parser, ecmaVersion: 'latest', sourceType: 'module' },
  },
  linterOptions: { reportUnusedDisableDirectives: 'off' },
});

const component = (script) => `<script setup lang="ts">${script}</script>`;

ruleTester.run('local-component-types', projectRules.rules['local-component-types'], {
  valid: [
    { filename: 'Example.vue', code: component('type Props = { title: string }; defineProps<Props>();') },
    {
      filename: 'Example.vue',
      code: component(
        "import type { Weather } from './weather'; type Props = { weather: Weather }; defineProps<Props>();",
      ),
    },
    {
      filename: 'Example.vue',
      code: component("type Props = { title?: string }; withDefaults(defineProps<Props>(), { title: '' });"),
    },
    { filename: 'Example.vue', code: component('type Emits = { change: [value: string] }; defineEmits<Emits>();') },
    { filename: 'Example.vue', code: component('defineModel<string>();') },
  ],
  invalid: [
    {
      filename: 'Example.vue',
      code: component('defineProps<{ title: string }>();'),
      errors: [{ messageId: 'localAlias' }],
    },
    {
      filename: 'Example.vue',
      code: component("import type { Props } from './contract'; defineProps<Props>();"),
      errors: [{ messageId: 'localAlias' }],
    },
    {
      filename: 'Example.vue',
      code: component("import type { Emits } from './contract'; defineEmits<Emits>();"),
      errors: [{ messageId: 'localAlias' }],
    },
    {
      filename: 'Example.vue',
      code: component('defineEmits<{ change: [value: string] }>();'),
      errors: [{ messageId: 'localAlias' }],
    },
    {
      filename: 'Example.vue',
      code: component('defineProps({ title: String });'),
      errors: [{ messageId: 'localAlias' }],
    },
    {
      filename: 'Example.vue',
      code: component('interface Props { title: string } defineProps<Props>();'),
      errors: [{ messageId: 'localAlias' }],
    },
  ],
});

ruleTester.run('require-disable-description', projectRules.rules['require-disable-description'], {
  valid: [
    '// A regular explanatory comment.\nconst value = 1;',
    '// eslint-disable-next-line no-console -- Startup errors must be visible.\nconsole.error("failed");',
    '/* eslint-disable no-console -- This diagnostic script writes to stdout. */\nconsole.log("ready");',
  ],
  invalid: [
    { code: '// eslint-disable-next-line no-console\nconsole.log("ready");', errors: [{ messageId: 'description' }] },
    {
      code: '// eslint-disable-next-line no-console -- \nconsole.log("ready");',
      errors: [{ messageId: 'description' }],
    },
  ],
});

test('configured guard clauses allow returns and require braces for other branches', async () => {
  const eslint = new ESLint({ cwd: projectDirectory });
  const lint = async (code) => {
    const [result] = await eslint.lintText(code, { filePath: 'scripts/guard-fixture.js' });
    return result.messages.filter((message) => message.ruleId === 'no-restricted-syntax');
  };

  assert.equal((await lint('export function check(x) { if (!x) return; return x; }')).length, 0);
  assert.equal((await lint('export function check(x) { if (x) return x; return null; }')).length, 0);
  assert.equal(
    (await lint('export function check(x) { if (x) { console.log(x); return x; } return null; }')).length,
    0,
  );
  assert.equal((await lint('export function check(x) { if (x) { return x; } return null; }')).length, 1);
  assert.equal((await lint('export function check(x) { if (x) console.log(x); }')).length, 1);
  assert.equal((await lint('export function check(x) { if (x) throw new Error(); }')).length, 1);
  assert.equal((await lint('export function check(x) { if (x) { console.log(x); } else console.log(0); }')).length, 1);
});

test('Vue conventions are enabled in the project config', async () => {
  const eslint = new ESLint({ cwd: projectDirectory });
  const filePath = path.join(projectDirectory, 'src/components/shared/BaseCard.vue');
  const [result] = await eslint.lintText(
    '<script setup lang="ts">defineProps<{ title: string }>();</script><template><div></div></template>',
    { filePath },
  );
  assert.ok(result.messages.some((message) => message.ruleId === 'project/local-component-types'));
  assert.ok(result.messages.some((message) => message.ruleId === 'vue/html-self-closing'));
});

test('ESLint fixes and Prettier converge while preserving stylesheet import order', async () => {
  const filePath = path.join(projectDirectory, 'scripts/imports-fixture.js');
  const eslint = new ESLint({ cwd: projectDirectory, fix: true });
  const options = await resolveConfig(filePath);
  const source = [
    "import { watch, computed } from 'vue';",
    "import { getLanguage } from '@/libs/i18n';",
    "import BaseIcon from './BaseIcon.vue';",
    "import 'first.css';",
    "import 'second.css';",
    'export { watch, computed, getLanguage, BaseIcon };',
  ].join('\n');
  const [fixed] = await eslint.lintText(source, { filePath });
  const formatted = await format(fixed.output ?? source, { ...options, filepath: filePath });
  const [rechecked] = await eslint.lintText(formatted, { filePath });
  assert.equal(rechecked.errorCount, 0, JSON.stringify(rechecked.messages));
  assert.equal(rechecked.output ?? formatted, formatted);
  assert.ok(formatted.indexOf('first.css') < formatted.indexOf('second.css'));
  assert.ok(formatted.indexOf('./BaseIcon.vue') < formatted.indexOf('@/libs/i18n'));
  assert.ok(formatted.includes('{ computed, watch }'));
});

test('Vue attribute and self-closing fixes remain stable after Prettier', async () => {
  const filePath = path.join(projectDirectory, 'src/components/shared/BaseCard.vue');
  const eslint = new ESLint({ cwd: projectDirectory, fix: true });
  const options = await resolveConfig(filePath);
  const source = `<script setup lang="ts">
type Props = { title: string };
defineProps<Props>();
</script>
<template>
  <div id="weather" class="forecast">
    <img alt="" src="weather.png">
    <Text></Text>
    <span></span>
    <textarea></textarea>
    <input type="text">
    <svg><path d="M0 0"></path></svg>
    <slot></slot>
  </div>
</template>`;
  const [fixed] = await eslint.lintText(source, { filePath });
  const formatted = await format(fixed.output ?? source, { ...options, filepath: filePath });
  const [rechecked] = await eslint.lintText(formatted, { filePath });
  assert.equal(rechecked.errorCount, 0, JSON.stringify(rechecked.messages));
  assert.equal(rechecked.output ?? formatted, formatted);
  assert.ok(formatted.includes('<textarea />'));
  assert.ok(formatted.includes('<Text />'));
});

test('configured TypeScript policy enforces safety without banning inference or truthiness', async (context) => {
  const directory = await mkdtemp(path.join(projectDirectory, 'src', 'lint-policy-'));
  const filePath = path.join(directory, 'fixture.ts');

  try {
    await writeFile(filePath, 'export {};');
    const eslint = new ESLint({ cwd: projectDirectory });
    const rejected = [
      ['explicit any', 'export const value: any = 1;', '@typescript-eslint/no-explicit-any'],
      ['type assertion', 'export const value = 1 as number;', '@typescript-eslint/consistent-type-assertions'],
      [
        'non-null assertion',
        "export const value = document.querySelector('main')!;",
        '@typescript-eslint/no-non-null-assertion',
      ],
      ['floating Promise', 'Promise.resolve();', '@typescript-eslint/no-floating-promises'],
      ['void Promise', 'void Promise.resolve();', '@typescript-eslint/no-floating-promises'],
      ['ts-ignore', '// @ts-ignore: Legacy escape hatch\nexport const value = 1;', '@typescript-eslint/ban-ts-comment'],
      ['unused local', 'export function run() { const _unused = 1; return 0; }', '@typescript-eslint/no-unused-vars'],
    ];

    for (const [label, code, ruleId] of rejected) {
      await context.test(label, async () => {
        const [result] = await eslint.lintText(code, { filePath });
        assert.ok(
          result.messages.some((message) => message.ruleId === ruleId),
          JSON.stringify(result.messages),
        );
      });
    }

    const allowed = [
      'export const value = { name: "weather" } as const satisfies { name: string };',
      'export const calculate = (value: number) => value + 1;',
      'export function first(value: string, items: string[]) { if (value) return items.length; if (items.length) return 1; return 0; }',
      'export const first = (value: string, _unused: number) => value;',
      'Promise.resolve().catch((error: unknown) => { console.error(error); });',
      '// @ts-expect-error: Intentional mismatch exercises this directive.\nexport const value: number = "text";',
    ];

    for (const code of allowed) {
      const [result] = await eslint.lintText(code, { filePath });
      assert.equal(result.errorCount, 0, JSON.stringify(result.messages));
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
