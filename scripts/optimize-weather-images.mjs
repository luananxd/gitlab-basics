import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// macOS asset preparation; runtime and production builds use the committed JPEGs.
const directory = fileURLToPath(new URL('../src/assets/images/weather/', import.meta.url));
for (const file of readdirSync(directory).filter((name) => name.endsWith('.png'))) {
  for (const width of [480, 960, 1200]) {
    execFileSync('sips', [
      '--resampleWidth',
      String(width),
      '--setProperty',
      'format',
      'jpeg',
      '--setProperty',
      'formatOptions',
      '75',
      `${directory}/${file}`,
      '--out',
      `${directory}/${file.replace('.png', `-${String(width)}.jpg`)}`,
    ]);
  }
}
